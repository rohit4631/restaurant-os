"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  ShoppingBag,
  ArrowLeft,
  UtensilsCrossed,
  Phone,
  RefreshCw,
  Sparkles,
  Printer,
  ShieldCheck,
  Check,
  CreditCard,
  QrCode,
  Loader2,
} from "lucide-react";

export default function OrderTrackingPage({
  params,
}: {
  params: { slug: string; orderId: string };
}) {
  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [payingOnline, setPayingOnline] = useState(false);

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders?orderId=${params.orderId}`);
      if (res.ok) {
        const json = await res.json();
        setOrder(json.order);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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

  const handlePayNow = async (mode: "UPI" | "CARD") => {
    setPayingOnline(true);
    try {
      const rzpRes = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: order.grandTotal,
          orderId: order.id,
          customerName: order.customerName || "Guest",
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
            name: order.restaurant?.name || "RestaurantOS",
            description: `Settle Bill #${order.orderNumber}`,
            order_id: rzpData.order.id,
            prefill: {
              name: order.customerName,
              contact: order.customerPhone,
            },
            theme: {
              color: order.restaurant?.primaryColor || "#167C5A",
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
                  orderId: order.id,
                  gateway: "RAZORPAY",
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                  amount: order.grandTotal,
                }),
              });
              await fetchOrder();
            },
          });
          rzp.open();
          setPayingOnline(false);
          return;
        }
      }

      // Fallback direct verify
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          gateway: mode === "UPI" ? "UPI_INSTANT" : "CARD_ONLINE",
          gatewayTxnId: `${mode}-${Date.now().toString().slice(-6)}`,
          amount: order.grandTotal,
        }),
      });
      if (res.ok) {
        await fetchOrder();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPayingOnline(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // Live polling every 4 seconds
    const interval = setInterval(fetchOrder, 4000);
    return () => clearInterval(interval);
  }, [params.orderId]);

  if (loading && !order) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <Clock className="w-10 h-10 text-[#167C5A] animate-spin mb-3" />
        <h3 className="font-extrabold text-base text-[#17231E]">
          Connecting to Restaurant Kitchen...
        </h3>
        <p className="text-xs text-[#7A8580] mt-1">Fetching live order status</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center">
        <UtensilsCrossed className="w-12 h-12 text-[#7A8580] mb-3 opacity-40" />
        <h2 className="text-lg font-extrabold text-[#17231E]">Order Not Found</h2>
        <p className="text-xs text-[#7A8580] mt-1 mb-6">We could not locate this order ticket.</p>
        <Link
          href={`/r/${params.slug}/menu`}
          className="px-6 py-3 rounded-2xl bg-[#167C5A] text-white font-bold text-xs shadow-md"
        >
          Return to Menu
        </Link>
      </div>
    );
  }

  const statusSteps = [
    { key: "NEW", title: "Order Placed", desc: "Transmitted to restaurant terminal" },
    { key: "CONFIRMED", title: "Accepted & Queued", desc: "Order confirmed by restaurant staff" },
    { key: "PREPARING", title: "Cooking in Kitchen", desc: "Chefs are actively preparing your dishes" },
    { key: "READY", title: "Freshly Plated & Ready", desc: "Ready for table service or counter pickup" },
    { key: "COMPLETED", title: "Completed & Settled", desc: "Served & Enjoyed" },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case "NEW":
        return 0;
      case "CONFIRMED":
        return 1;
      case "PREPARING":
        return 2;
      case "READY":
        return 3;
      case "COMPLETED":
        return 4;
      default:
        return 0;
    }
  };

  const currentStep = getStepIndex(order.status);
  const primaryColor = order.restaurant?.primaryColor || "#167C5A";

  return (
    <div className="min-h-screen bg-[#FAFCFB] text-[#17231E] flex flex-col font-sans pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8EEEA] h-20 px-4 sm:px-8 flex items-center justify-between">
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between">
          <Link
            href={`/r/${params.slug}/menu`}
            className="p-2.5 rounded-2xl bg-[#F8FAF9] hover:bg-slate-100 text-[#17231E] border border-[#E8EEEA] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="text-center">
            <span className="font-extrabold text-sm text-[#17231E]">Live Order Tracker</span>
            <div className="text-xs font-mono font-bold text-[#167C5A]">
              Ticket: {order.orderNumber}
            </div>
          </div>

          <button
            onClick={fetchOrder}
            className="p-2.5 rounded-2xl bg-[#F8FAF9] hover:bg-slate-100 text-[#17231E] border border-[#E8EEEA] transition-colors"
            title="Refresh Status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Tracker Container */}
      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 pt-8 space-y-6">
        {/* Real-Time Status Hero Banner */}
        <div
          className="p-8 rounded-3xl text-white shadow-xl relative overflow-hidden space-y-3"
          style={{ backgroundColor: primaryColor }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full backdrop-blur-sm">
              {order.orderType} • {order.table ? `Table ${order.table.tableNumber}` : "Direct Pickup"}
            </span>

            <span className="text-xs font-mono font-bold bg-black/20 px-3 py-1 rounded-full">
              {order.paymentStatus === "PAID" ? "PAID" : "PAYMENT PENDING"}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight pt-2">
            {order.status === "NEW" && "Order Received & Queued"}
            {order.status === "CONFIRMED" && "Kitchen Accepted Your Order"}
            {order.status === "PREPARING" && "Chefs are Cooking Your Dishes"}
            {order.status === "READY" && "Your Order is Fresh & Ready!"}
            {order.status === "COMPLETED" && "Order Completed • Bon Appétit"}
          </h2>

          <p className="text-xs text-white/90 leading-relaxed max-w-lg">
            {order.status === "PREPARING"
              ? `Estimated preparation time: ${order.estimatedPrepTime || 15} minutes. Live updates sync automatically.`
              : "Status automatically synchronizes in real-time with the restaurant's kitchen display."}
          </p>
        </div>

        {/* Live Visual Stepper */}
        <div className="bg-white p-8 rounded-3xl border border-[#E8EEEA] shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A8580] mb-6">
            Live Kitchen Order Status
          </h3>

          <div className="relative pl-8 space-y-8 border-l-2 border-slate-100">
            {statusSteps.map((step, idx) => {
              const isPast = idx < currentStep;
              const isCurrent = idx === currentStep;

              return (
                <div key={step.key} className="relative">
                  {/* Bullet Indicator */}
                  <span
                    className={`absolute -left-[41px] top-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      isPast
                        ? "bg-[#167C5A] border-[#167C5A] text-white"
                        : isCurrent
                        ? "bg-white border-[#167C5A] ring-4 ring-[#167C5A]/15 scale-125"
                        : "bg-white border-slate-300"
                    }`}
                  >
                    {isPast && <Check className="w-3 h-3 text-white" />}
                    {isCurrent && <span className="w-2 h-2 rounded-full bg-[#167C5A]"></span>}
                  </span>

                  <div>
                    <h4
                      className={`text-sm font-extrabold ${
                        isCurrent
                          ? "text-[#167C5A] text-base"
                          : isPast
                          ? "text-[#17231E]"
                          : "text-[#7A8580]"
                      }`}
                    >
                      {step.title}
                    </h4>
                    <p className="text-xs text-[#7A8580] mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Instant Online Payment Card (If Payment is Pending) */}
        {order.paymentStatus !== "PAID" && (
          <div className="p-6 rounded-3xl bg-amber-50 border border-amber-200 shadow-xs space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
                <CreditCard className="w-5 h-5 text-amber-700" />
                <span>Settle Bill Online (₹{Number(order.grandTotal).toFixed(2)})</span>
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider bg-amber-200/80 text-amber-900 px-3 py-0.5 rounded-full">
                Payment Pending
              </span>
            </div>
            <p className="text-xs text-amber-800">
              Pay now directly from your phone using UPI (Google Pay, PhonePe, Paytm) or Credit/Debit Card. Your cashier terminal will update instantly.
            </p>
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => handlePayNow("UPI")}
                disabled={payingOnline}
                className="flex-1 py-3 rounded-2xl bg-[#167C5A] hover:bg-[#13684B] text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-[#167C5A]/20 transition-all active:scale-98 disabled:opacity-50"
              >
                {payingOnline ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
                <span>Pay via UPI (GPay/PhonePe)</span>
              </button>
              <button
                onClick={() => handlePayNow("CARD")}
                disabled={payingOnline}
                className="flex-1 py-3 rounded-2xl bg-[#17231E] hover:bg-black text-white font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-slate-900/20 transition-all active:scale-98 disabled:opacity-50"
              >
                {payingOnline ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                <span>Pay via Card / Netbanking</span>
              </button>
            </div>
          </div>
        )}

        {/* Itemized Order Ticket Details */}
        <div className="bg-white p-6 rounded-3xl border border-[#E8EEEA] shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8EEEA]">
            <h3 className="font-extrabold text-sm text-[#17231E]">Itemized Ticket Details</h3>
            <button
              onClick={() => window.print()}
              className="text-xs font-bold text-[#167C5A] hover:underline flex items-center gap-1"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Bill</span>
            </button>
          </div>

          <div className="divide-y divide-[#E8EEEA] space-y-2.5">
            {order.items?.map((item: any) => (
              <div key={item.id} className="pt-2.5 first:pt-0 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-extrabold text-[#17231E]">
                      {item.quantity}x {item.itemName}
                    </div>
                    {item.addons?.length > 0 && (
                      <div className="text-[11px] text-[#167C5A] font-semibold">
                        + {item.addons.map((a: any) => a.name).join(", ")}
                      </div>
                    )}
                    {item.specialInstructions && (
                      <div className="text-[10px] text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 italic mt-1">
                        Chef Instruction: "{item.specialInstructions}"
                      </div>
                    )}
                  </div>
                  <div className="font-black text-[#17231E]">
                    ₹{Number(item.subtotal).toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#E8EEEA] space-y-2 text-[#7A8580] text-xs">
            <div className="flex justify-between">
              <span>Items Subtotal:</span>
              <span className="font-bold text-[#17231E]">₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Discount Applied:</span>
                <span>-₹{Number(order.discountAmount).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>GST & Fiscal Taxes:</span>
              <span className="font-bold text-[#17231E]">₹{Number(order.taxAmount).toFixed(2)}</span>
            </div>
            {Number(order.deliveryCharge) > 0 && (
              <div className="flex justify-between">
                <span>Delivery Charge:</span>
                <span className="font-bold text-[#17231E]">₹{Number(order.deliveryCharge).toFixed(2)}</span>
              </div>
            )}

            <div className="pt-3 border-t border-[#E8EEEA] flex justify-between text-base font-black text-[#17231E]">
              <span>Grand Total:</span>
              <span className="text-[#167C5A]">₹{Number(order.grandTotal).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Restaurant Contact & Need Help Card */}
        {order.restaurant?.phone && (
          <div className="p-5 rounded-3xl bg-white border border-[#E8EEEA] text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2.5 text-[#17231E] font-bold">
              <Phone className="w-4 h-4 text-[#167C5A]" />
              <span>Have a question about your order?</span>
            </div>
            <a
              href={`tel:${order.restaurant.phone}`}
              className="px-4 py-2 rounded-xl bg-[#F8FAF9] hover:bg-slate-100 text-[#167C5A] font-extrabold border border-[#E8EEEA]"
            >
              Call {order.restaurant.phone}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
