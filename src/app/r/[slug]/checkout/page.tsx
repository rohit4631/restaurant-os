"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
  Tag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Clock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Utensils,
  ChevronRight,
} from "lucide-react";

function CheckoutContent({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableSlug = searchParams.get("table");

  const [restaurant, setRestaurant] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">(
    tableSlug ? "DINE_IN" : "DINE_IN"
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CASH" | "CARD">("UPI");

  // Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(`cart_${params.slug}`);
    if (saved) {
      try {
        setCart(JSON.parse(saved));
      } catch (e) {}
    }

    fetch(`/api/menu/public?slug=${params.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.restaurant) setRestaurant(data.restaurant);
      });
  }, [params.slug]);

  const subtotal = cart.reduce((acc, curr) => acc + curr.basePrice * curr.quantity, 0);
  const taxable = Math.max(0, subtotal - discountAmount);
  const cgst = (taxable * 2.5) / 100;
  const sgst = (taxable * 2.5) / 100;
  const deliveryCharge = orderType === "DELIVERY" ? 40 : 0;
  const grandTotal = Math.round(taxable + cgst + sgst + deliveryCharge);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponMessage("");

    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode,
          tenantSlug: params.slug,
          subtotal,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Invalid coupon code");

      setDiscountAmount(data.discountAmount);
      setCouponMessage(data.message);
    } catch (err: any) {
      setCouponMessage(err.message);
      setDiscountAmount(0);
    } finally {
      setCouponLoading(false);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantSlug: params.slug,
          tableQrSlug: tableSlug,
          customerName: customerName || "Guest",
          customerPhone: customerPhone || "9999999999",
          orderType,
          items: cart,
          paymentMethod,
          deliveryAddress,
          orderNotes,
          couponCode: discountAmount > 0 ? couponCode : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place order");

      // Handle Online Payment via Razorpay
      if (paymentMethod === "UPI" || paymentMethod === "CARD") {
        try {
          const rzpRes = await fetch("/api/payments/razorpay/order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              amount: grandTotal,
              orderId: data.orderId,
              customerName: customerName || "Guest",
            }),
          });

          if (rzpRes.ok) {
            const rzpData = await rzpRes.json();
            const isLoaded = await loadRazorpayScript();

            if (isLoaded && (window as any).Razorpay) {
              const rzp = new (window as any).Razorpay({
                key: rzpData.keyId,
                amount: rzpData.order.amount,
                currency: "INR",
                name: restaurant?.name || "RestaurantOS",
                description: `Payment for Order #${data.orderNumber}`,
                order_id: rzpData.order.id,
                prefill: {
                  name: customerName,
                  contact: customerPhone,
                },
                theme: {
                  color: primaryColor || "#167C5A",
                },
                config: {
                  display: {
                    blocks: {
                      upi: {
                        name: "Pay via UPI (GPay, PhonePe, Paytm, QR)",
                        instruments: [{ method: "upi" }],
                      },
                      cards: {
                        name: "Cards & Netbanking",
                        instruments: [
                          { method: "card" },
                          { method: "netbanking" },
                          { method: "wallet" },
                        ],
                      },
                    },
                    sequence: ["block.upi", "block.cards"],
                    preferences: {
                      show_default_blocks: true,
                    },
                  },
                },
                handler: async function (response: any) {
                  await fetch("/api/payments/verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      orderId: data.orderId,
                      gateway: "RAZORPAY",
                      razorpayOrderId: response.razorpay_order_id,
                      razorpayPaymentId: response.razorpay_payment_id,
                      razorpaySignature: response.razorpay_signature,
                      amount: grandTotal,
                    }),
                  });
                  localStorage.removeItem(`cart_${params.slug}`);
                  router.push(`/r/${params.slug}/track/${data.orderId}`);
                },
                modal: {
                  ondismiss: function () {
                    localStorage.removeItem(`cart_${params.slug}`);
                    router.push(`/r/${params.slug}/track/${data.orderId}`);
                  },
                },
              });
              rzp.open();
              return;
            }
          }
        } catch (gatewayErr) {
          console.error("Razorpay error, fallback:", gatewayErr);
        }

        // Fallback simulation
        await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: data.orderId,
            gateway: paymentMethod === "UPI" ? "UPI_INTENT" : "RAZORPAY_GATEWAY",
            gatewayTxnId: `TXN-${Date.now().toString().slice(-8)}`,
            amount: grandTotal,
          }),
        });
      }

      // Clear local cart
      localStorage.removeItem(`cart_${params.slug}`);

      // Route directly to live tracking page
      router.push(`/r/${params.slug}/track/${data.orderId}`);
    } catch (err: any) {
      setErrorMsg(err.message);
      setSubmitting(false);
    }
  };

  const primaryColor = restaurant?.primaryColor || "#167C5A";

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#F8FAF9] border border-[#E8EEEA] flex items-center justify-center text-[#7A8580] mb-4">
          <ShoppingBag className="w-8 h-8 opacity-40" />
        </div>
        <h2 className="text-xl font-extrabold text-[#17231E]">Your Order Cart is Empty</h2>
        <p className="text-xs text-[#7A8580] mt-1.5 mb-6 max-w-xs">
          Explore our culinary selections and add authentic dishes to checkout.
        </p>
        <Link
          href={`/r/${params.slug}/menu`}
          className="px-6 py-3 rounded-2xl text-white font-bold text-xs shadow-md"
          style={{ backgroundColor: primaryColor }}
        >
          Browse Restaurant Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFCFB] text-[#17231E] flex flex-col font-sans pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8EEEA] h-20 px-4 sm:px-8 flex items-center justify-between">
        <div className="max-w-4xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <Link
              href={`/r/${params.slug}/menu${tableSlug ? `?table=${tableSlug}` : ""}`}
              className="p-2.5 rounded-2xl bg-[#F8FAF9] hover:bg-slate-100 text-[#17231E] border border-[#E8EEEA] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="font-extrabold text-base sm:text-lg text-[#17231E]">
                Order Checkout
              </h1>
              <p className="text-xs text-[#7A8580]">{restaurant?.name || "Restaurant"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-[#167C5A]">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">100% Encrypted & Safe</span>
          </div>
        </div>
      </header>

      {/* Main Checkout Container */}
      <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 pt-8 space-y-6">
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Dining Mode & Customer Info (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Service Type Selection */}
            <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-[#17231E]">Dining Service Mode</h3>
                <span className="text-[11px] text-[#7A8580]">Select fulfillment</span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setOrderType("DINE_IN")}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${
                    orderType === "DINE_IN"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <Utensils className="w-4 h-4 mx-auto mb-1.5" />
                  <span>Dine-In Table</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType("TAKEAWAY")}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${
                    orderType === "TAKEAWAY"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <ShoppingBag className="w-4 h-4 mx-auto mb-1.5" />
                  <span>Self Pickup</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOrderType("DELIVERY")}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${
                    orderType === "DELIVERY"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <MapPin className="w-4 h-4 mx-auto mb-1.5" />
                  <span>Home Delivery</span>
                </button>
              </div>

              {tableSlug && orderType === "DINE_IN" && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Table QR ({tableSlug}) verified for contactless table service</span>
                </div>
              )}
            </div>

            {/* Guest Contact Information */}
            <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-xs space-y-4 text-xs">
              <h3 className="font-extrabold text-sm text-[#17231E]">Guest Information</h3>
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="font-bold block mb-1 text-[#17231E]">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikram Seth"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-[#17231E]">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20"
                  />
                </div>
              </div>

              {orderType === "DELIVERY" && (
                <div>
                  <label className="font-bold block mb-1 text-[#17231E]">Delivery Address</label>
                  <textarea
                    rows={2}
                    required
                    placeholder="House/Apartment #, Street, Landmark..."
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20"
                  />
                </div>
              )}

              <div>
                <label className="font-bold block mb-1 text-[#17231E]">
                  Special Handling Notes for Restaurant (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Please bring extra napkins and drinking glasses"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20"
                />
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-xs space-y-4 text-xs">
              <h3 className="font-extrabold text-sm text-[#17231E]">Select Payment Mode</h3>

              <div className="grid grid-cols-3 gap-3 font-bold">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === "UPI"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <QrCode className="w-5 h-5 text-[#167C5A]" />
                  <span>UPI QR / Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === "CASH"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <Banknote className="w-5 h-5 text-[#D6A85F]" />
                  <span>Cash on Service</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                    paymentMethod === "CARD"
                      ? "border-[#167C5A] bg-[#167C5A]/10 text-[#167C5A] shadow-xs"
                      : "border-[#E8EEEA] bg-[#F8FAF9] text-[#7A8580] hover:text-[#17231E]"
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  <span>Card POS</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary, Coupon & Bill (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Itemized Order Ticket */}
            <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-xs space-y-4 text-xs">
              <h3 className="font-extrabold text-sm text-[#17231E]">Order Ticket Summary</h3>

              <div className="divide-y divide-[#E8EEEA] max-h-[280px] overflow-y-auto pr-1 space-y-2.5">
                {cart.map((it, idx) => (
                  <div key={idx} className="pt-2.5 first:pt-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#17231E]">
                          {it.quantity}x {it.name}
                        </div>
                        {it.addonNames?.length > 0 && (
                          <div className="text-[11px] text-[#167C5A] font-semibold">
                            + {it.addonNames.join(", ")}
                          </div>
                        )}
                        {it.specialInstructions && (
                          <div className="text-[10px] text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 italic mt-0.5">
                            "{it.specialInstructions}"
                          </div>
                        )}
                      </div>
                      <div className="font-black text-[#17231E]">
                        ₹{(it.basePrice * it.quantity).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form */}
              <div className="pt-3 border-t border-[#E8EEEA] space-y-2">
                <span className="font-bold text-[#17231E] block">Apply Promo Coupon</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. BELLA15"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3.5 py-2 bg-[#F8FAF9] border border-[#E8EEEA] rounded-xl uppercase font-mono font-bold text-xs text-[#17231E]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !couponCode}
                    className="px-4 py-2 rounded-xl bg-[#17231E] hover:bg-black text-white font-bold text-xs transition-colors disabled:opacity-50"
                  >
                    {couponLoading ? "Checking..." : "Apply"}
                  </button>
                </div>
                {couponMessage && (
                  <p
                    className={`text-[11px] font-bold ${
                      discountAmount > 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {couponMessage}
                  </p>
                )}
              </div>

              {/* Financial Calculation */}
              <div className="pt-4 border-t border-[#E8EEEA] space-y-2 text-xs">
                <div className="flex justify-between text-[#7A8580]">
                  <span>Items Subtotal:</span>
                  <span className="font-bold text-[#17231E]">₹{subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Coupon Discount:</span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#7A8580]">
                  <span>GST (CGST 2.5% + SGST 2.5%):</span>
                  <span className="font-bold text-[#17231E]">₹{(cgst + sgst).toFixed(2)}</span>
                </div>
                {deliveryCharge > 0 && (
                  <div className="flex justify-between text-[#7A8580]">
                    <span>Home Delivery Fee:</span>
                    <span className="font-bold text-[#17231E]">₹{deliveryCharge.toFixed(2)}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-[#E8EEEA] flex justify-between text-base font-black text-[#17231E]">
                  <span>Grand Total to Pay:</span>
                  <span className="text-[#167C5A]">₹{grandTotal}</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-4 py-4 rounded-2xl text-white font-black text-sm shadow-xl shadow-[#167C5A]/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] disabled:opacity-50"
                  style={{ backgroundColor: primaryColor }}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? "Transmitting Ticket..." : `Place Order (₹${grandTotal})`}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerCheckoutPage({
  params,
}: {
  params: { slug: string };
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#167C5A] animate-spin" />
        </div>
      }
    >
      <CheckoutContent params={params} />
    </Suspense>
  );
}
