"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Printer,
  CreditCard,
  Banknote,
  QrCode,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  User,
  Phone,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
  Check,
  Settings,
  ChevronRight,
  X,
  LayoutDashboard,
  Edit3,
} from "lucide-react";
import ThermalReceiptModal, { ReceiptPayload } from "@/components/ThermalReceiptModal";
import PrinterHardwareModal from "@/components/PrinterHardwareModal";

export default function PosBillingTerminal() {
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Tab: TERMINAL (counter sale) vs ORDERS (customer & table bills)
  const [activeTab, setActiveTab] = useState<"TERMINAL" | "ORDERS">("TERMINAL");
  const [incomingOrders, setIncomingOrders] = useState<any[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<"ALL" | "PENDING" | "PAID">("ALL");

  // Cart & Order State
  const [cart, setCart] = useState<any[]>([]);
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">("DINE_IN");
  const [selectedTableId, setSelectedTableId] = useState("");
  const [customerName, setCustomerName] = useState("Counter Guest");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI" | "CARD">("CASH");
  const [tenderedAmount, setTenderedAmount] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Responsive Mobile/Split-Screen Drawer Controls
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    };
    updateTime();
    const timer = setInterval(updateTime, 10000);
    return () => clearInterval(timer);
  }, []);

  // Receipt & Printer Hardware Modal State
  const [receiptData, setReceiptData] = useState<string | null>(null);
  const [receiptPayload, setReceiptPayload] = useState<ReceiptPayload | null>(null);
  const [isPrinterModalOpen, setIsPrinterModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Customization Modal
  const [customizingItem, setCustomizingItem] = useState<any | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  // Custom / Off-Menu Item Modal
  const [isCustomItemModalOpen, setIsCustomItemModalOpen] = useState(false);
  const [customItemName, setCustomItemName] = useState("");
  const [customItemPrice, setCustomItemPrice] = useState("");
  const [customItemNote, setCustomItemNote] = useState("");
  const [customItemQty, setCustomItemQty] = useState(1);

  // Edit Existing Cart Item (Customization + Extra Items + Manual Price)
  const [editingCartIdx, setEditingCartIdx] = useState<number | null>(null);
  const [editCartNote, setEditCartNote] = useState("");
  const [editCartPrice, setEditCartPrice] = useState("");
  const [editCartExtras, setEditCartExtras] = useState<Array<{ name: string; price: number }>>([]);
  const [newExtraName, setNewExtraName] = useState("");
  const [newExtraPrice, setNewExtraPrice] = useState("");
  const [itemSpecialNote, setItemSpecialNote] = useState("");
  const [operatingHours, setOperatingHours] = useState({ open: "11:00", close: "23:30" });

  const formatTime12 = (timeStr?: string) => {
    if (!timeStr) return "";
    const [h, m] = timeStr.split(":").map(Number);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m || 0).padStart(2, "0")} ${ampm}`;
  };

  // Settle Payment for Customer Order
  const [settleMethod, setSettleMethod] = useState<"CASH" | "UPI" | "CARD">("CASH");

  const fetchPosData = async () => {
    try {
      setLoading(true);
      const [itemsRes, catsRes, tablesRes, settingsRes] = await Promise.all([
        fetch("/api/admin/menu/items"),
        fetch("/api/admin/menu/categories"),
        fetch("/api/admin/tables"),
        fetch("/api/admin/settings"),
      ]);

      if (itemsRes.ok) {
        const j = await itemsRes.json();
        setItems(j.items || []);
      }
      if (catsRes.ok) {
        const j = await catsRes.json();
        setCategories(j.categories || []);
      }
      if (tablesRes.ok) {
        const j = await tablesRes.json();
        setTables(j.tables || []);
        if (j.tables?.length) setSelectedTableId(j.tables[0].id);
      }
      if (settingsRes.ok) {
        const s = await settingsRes.json();
        if (s.openingTime && s.closingTime) {
          setOperatingHours({ open: s.openingTime, close: s.closingTime });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchIncomingOrders = async () => {
    try {
      const res = await fetch("/api/pos/orders");
      if (res.ok) {
        const j = await res.json();
        const ordersList = j.orders || [];
        setIncomingOrders(ordersList);
        if (ordersList.length && !selectedOrderId) {
          setSelectedOrderId(ordersList[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPosData();
    fetchIncomingOrders();

    // Poll for customer & table orders every 6 seconds
    const interval = setInterval(fetchIncomingOrders, 6000);
    return () => clearInterval(interval);
  }, []);

  // Filter Items by Category & Search
  const filteredItems = items.filter((i) => {
    const matchCat = selectedCat === "ALL" || i.categoryId === selectedCat;
    const matchSearch =
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      (i.sku && i.sku.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch && i.isAvailable;
  });

  // Filter Incoming Orders
  const filteredOrders = incomingOrders.filter((o) => {
    if (orderFilter === "PENDING") return o.paymentStatus !== "PAID";
    if (orderFilter === "PAID") return o.paymentStatus === "PAID";
    return true;
  });

  const pendingOrdersCount = incomingOrders.filter((o) => o.paymentStatus !== "PAID").length;
  const activeSelectedOrder = incomingOrders.find((o) => o.id === selectedOrderId);

  // Cart Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.basePrice * item.quantity, 0);
  const cgst = subtotal * 0.025;
  const sgst = subtotal * 0.025;
  const grandTotal = Math.max(0, subtotal + cgst + sgst - discountAmount);
  const changeDue = Math.max(0, tenderedAmount - grandTotal);
  const totalCartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Add Item to Cart
  const handleAddToCart = (item: any) => {
    if (item.addonGroups && item.addonGroups.length > 0) {
      setCustomizingItem(item);
      setSelectedAddons([]);
      setItemSpecialNote("");
      return;
    }

    const price = Number(item.discountedPrice || item.basePrice);
    setCart((prev) => {
      const existing = prev.find(
        (p) =>
          p.itemId === item.id &&
          (!p.addons || p.addons.length === 0) &&
          (!p.customExtras || p.customExtras.length === 0) &&
          !p.specialInstructions &&
          !p.hasManualPrice
      );
      if (existing) {
        return prev.map((p) =>
          p === existing ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          unitBasePrice: price,
          addonPrice: 0,
          basePrice: price,
          quantity: 1,
          addons: [],
          addonNames: [],
          customExtras: [],
          specialInstructions: "",
        },
      ];
    });
  };

  const handleConfirmCustomization = () => {
    if (!customizingItem) return;
    let extraPrice = 0;
    const addonNames: string[] = [];

    customizingItem.addonGroups?.forEach((ag: any) => {
      ag.addonGroup?.options?.forEach((opt: any) => {
        if (selectedAddons.includes(opt.id)) {
          extraPrice += Number(opt.price || 0);
          addonNames.push(opt.name);
        }
      });
    });

    const unitBasePrice = Number(customizingItem.discountedPrice || customizingItem.basePrice);
    const price = unitBasePrice + extraPrice;

    setCart((prev) => [
      ...prev,
      {
        itemId: customizingItem.id,
        name: customizingItem.name,
        unitBasePrice,
        addonPrice: extraPrice,
        basePrice: price,
        quantity: 1,
        addons: selectedAddons,
        addonNames,
        customExtras: [],
        specialInstructions: itemSpecialNote.trim(),
      },
    ]);

    setCustomizingItem(null);
  };

  const updateQuantity = (idx: number, delta: number) => {
    setCart((prev) => {
      const next = [...prev];
      next[idx].quantity += delta;
      if (next[idx].quantity <= 0) {
        next.splice(idx, 1);
      }
      return next;
    });
  };

  // Complete Counter Sale
  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    try {
      setProcessing(true);
      const payload = {
        orderType,
        tableId: orderType === "DINE_IN" ? selectedTableId : null,
        customerName: customerName.trim() || "Counter Guest",
        customerPhone: customerPhone.trim() || null,
        paymentMethod,
        paymentStatus: "PAID",
        discountAmount,
        tenderedAmount: paymentMethod === "CASH" ? tenderedAmount : grandTotal,
        items: cart.map((c) => ({
          menuItemId: c.isCustom ? null : c.itemId,
          isCustom: !!c.isCustom,
          name: c.name,
          quantity: c.quantity,
          basePrice: c.basePrice,
          manualPrice: c.hasManualPrice ? (c.unitBasePrice ?? c.basePrice) : undefined,
          subtotal: c.basePrice * c.quantity,
          addons: c.addons || [],
          customExtras: c.customExtras || [],
          specialInstructions: c.specialInstructions || "",
        })),
      };

      const res = await fetch("/api/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Failed to complete billing: ${err.error || "Server error"}`);
        return;
      }

      const json = await res.json();
      setCart([]);
      setTenderedAmount(0);
      setDiscountAmount(0);
      setMobileCartOpen(false);

      if (json.receiptPayload) {
        setReceiptPayload(json.receiptPayload);
      }
      const rawReceipt = json.receiptText || json.receiptRawText;
      if (rawReceipt) {
        setReceiptData(rawReceipt);
      }

      fetchIncomingOrders();
    } catch (e) {
      console.error(e);
      alert("Error processing bill. Check connection.");
    } finally {
      setProcessing(false);
    }
  };

  // Settle Existing Customer Order
  const handleSettleExistingOrder = async (order: any, method: string) => {
    try {
      setProcessing(true);
      const res = await fetch(`/api/pos/orders`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethod: method,
          paymentStatus: "PAID",
          tenderedAmount: Number(order.grandTotal),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Failed to settle payment: ${err.error || "Server error"}`);
        return;
      }

      const json = await res.json();

      if (json.receiptPayload) {
        setReceiptPayload(json.receiptPayload);
      }
      const rawReceipt = json.receiptText || json.receiptRawText;
      if (rawReceipt) {
        setReceiptData(rawReceipt);
      }

      fetchIncomingOrders();
    } catch (e) {
      console.error(e);
      alert("Error settling order.");
    } finally {
      setProcessing(false);
    }
  };

  // Kitchen / Service Status Progression
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: string) => {
    try {
      setProcessing(true);
      const res = await fetch("/api/kitchen/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          action:
            nextStatus === "PREPARING"
              ? "ORDER_START"
              : nextStatus === "READY"
              ? "ORDER_READY"
              : "ORDER_COMPLETE",
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(`Status update failed: ${err.error || "Server error"}`);
        return;
      }

      await fetchIncomingOrders();
    } catch (e) {
      console.error(e);
      alert("Error updating order status.");
    } finally {
      setProcessing(false);
    }
  };

  // Void & Delete Order
  const handleDeletePosOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Void and delete order ticket ${orderNumber}? This will remove it from the kitchen and accounting.`)) {
      return;
    }
    setProcessing(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSelectedOrderId(null);
        setMobileDetailOpen(false);
        await fetchIncomingOrders();
      } else {
        const err = await res.json();
        alert(`Failed to delete order: ${err.error || "Server error"}`);
      }
    } catch (e) {
      console.error(e);
      alert("Network error while deleting order.");
    } finally {
      setProcessing(false);
    }
  };

  // Print Existing Order Receipt
  const handlePrintExistingOrder = (order: any) => {
    const cleanPhone =
      order.customerPhone && order.customerPhone !== "Walk-in" && order.customerPhone !== "9999999999"
        ? order.customerPhone
        : undefined;
    const payload: ReceiptPayload = {
      restaurantName: "BELLA ITALIA PIZZERIA & TRATTORIA",
      address: "14 Lavelle Road, Richmond Town, Bengaluru",
      phone: "+91 98765 43210",
      gstin: "29AABCU9603R1ZM",
      invoiceNumber: order.invoiceNumber || `INV-${order.orderNumber}`,
      orderNumber: order.orderNumber,
      date: new Date(order.createdAt).toLocaleString(),
      orderType: order.orderType,
      tableNumber: order.table ? `T-${order.table.tableNumber}` : undefined,
      customerName: order.customerName || "Counter Guest",
      customerPhone: cleanPhone,
      items: (order.items || []).map((it: any) => ({
        name: it.itemName,
        quantity: it.quantity,
        basePrice: Number(it.basePrice),
        subtotal: Number(it.subtotal),
        addons: it.addons ? it.addons.map((a: any) => a.name) : [],
        specialInstructions: it.specialInstructions || undefined,
      })),
      subtotal: Number(order.subtotal),
      cgst: Number(order.taxAmount) / 2,
      sgst: Number(order.taxAmount) / 2,
      discount: Number(order.discountAmount || 0),
      deliveryFee: Number(order.deliveryCharge || 0),
      grandTotal: Number(order.grandTotal),
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      footerNote: "Thank you for dining with us! Powered by RestaurantOS",
      width: "80mm",
    };
    setReceiptPayload(payload);
    setReceiptData(`RESTAURANT RECEIPT\nOrder: ${order.orderNumber}\nTotal: ₹${order.grandTotal}`);
  };

  return (
    <div className="bg-slate-50 text-slate-800 h-dvh overflow-hidden flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      {/* Top Header Bar (Professional White Theme) */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between shrink-0 shadow-xs z-20">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/admin"
            className="px-2.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            title="Switch to Restaurant Admin Portal"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-brand-600" />
            <span className="hidden xs:inline">Admin Portal</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-brand-600 text-white font-extrabold text-[10px] tracking-wider px-1.5 shadow-2xs">
              POS
            </span>
            <span className="font-extrabold text-xs sm:text-sm tracking-tight text-slate-900 hidden sm:inline">
              Restaurant<span className="text-brand-600">OS</span> Cloud Terminal
            </span>
            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Connected
            </span>
            <span className="hidden md:flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>{formatTime12(operatingHours.open)} – {formatTime12(operatingHours.close)}</span>
            </span>
          </div>
        </div>

        {/* Center Mode Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => {
              setActiveTab("TERMINAL");
              setMobileCartOpen(false);
            }}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === "TERMINAL"
                ? "bg-brand-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Counter Register</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("ORDERS");
              setMobileDetailOpen(false);
            }}
            className={`px-2.5 sm:px-3 py-1 rounded-lg transition-colors flex items-center gap-1.5 relative ${
              activeTab === "ORDERS"
                ? "bg-brand-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Customer & Table Bills</span>
            <span className="xs:hidden">Bills</span>
            {pendingOrdersCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-amber-500 text-slate-950 shadow-xs">
                {pendingOrdersCount}
              </span>
            )}
          </button>
        </div>

        {/* Right Tools: Printer & Refresh */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setIsPrinterModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 border border-slate-200 transition-colors shadow-2xs"
            title="Configure Printer Machines (USB, Wi-Fi, Bluetooth, ESC/POS)"
          >
            <Settings className="w-3.5 h-3.5 text-brand-600" />
            <span className="hidden sm:inline">Printer Setup</span>
          </button>

          <button
            onClick={() => {
              fetchPosData();
              fetchIncomingOrders();
            }}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200 shadow-2xs"
            title="Refresh Orders"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <div
            className="text-xs text-slate-500 font-mono font-medium hidden md:block pl-1"
            suppressHydrationWarning
          >
            {currentTime || "--:--"}
          </div>
        </div>
      </header>

      {/* VIEW 1: REGULAR POS COUNTER REGISTER */}
      {activeTab === "TERMINAL" && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
          {/* Left: Category Pills, Search, Item Grid */}
          <div
            className={`flex-1 flex flex-col p-3 sm:p-4 overflow-hidden border-r border-slate-200 bg-surface/40 ${
              mobileCartOpen ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Search, Order Type & Category Pills */}
            <div className="space-y-2.5 mb-3 shrink-0">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Scan barcode or type dish name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 shadow-2xs"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCustomItemName("");
                    setCustomItemPrice("");
                    setCustomItemNote("");
                    setCustomItemQty(1);
                    setIsCustomItemModalOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Custom Item</span>
                </button>

                {/* Order Type Toggle */}
                <div className="flex items-center justify-center bg-white p-1 rounded-xl border border-slate-200 text-xs font-semibold shadow-2xs">
                  <button
                    onClick={() => setOrderType("DINE_IN")}
                    className={`px-3 py-1 rounded-lg transition-colors ${
                      orderType === "DINE_IN"
                        ? "bg-brand-600 text-white shadow-2xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Dine-In
                  </button>
                  <button
                    onClick={() => setOrderType("TAKEAWAY")}
                    className={`px-3 py-1 rounded-lg transition-colors ${
                      orderType === "TAKEAWAY"
                        ? "bg-brand-600 text-white shadow-2xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Takeaway
                  </button>
                  <button
                    onClick={() => setOrderType("DELIVERY")}
                    className={`px-3 py-1 rounded-lg transition-colors ${
                      orderType === "DELIVERY"
                        ? "bg-brand-600 text-white shadow-2xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Delivery
                  </button>
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none">
                <button
                  onClick={() => setSelectedCat("ALL")}
                  className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                    selectedCat === "ALL"
                      ? "bg-slate-900 text-white shadow-sm font-bold"
                      : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs"
                  }`}
                >
                  All Menu ({items.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCat(c.id)}
                    className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                      selectedCat === c.id
                        ? "bg-slate-900 text-white shadow-sm font-bold"
                        : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Items Grid (Professional White Cards) */}
            <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3 pr-1">
              {filteredItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleAddToCart(item)}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-600 hover:shadow-md transition-all text-left flex flex-col justify-between group active:scale-98 shadow-xs relative"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full border ${
                          item.foodType === "NON_VEG"
                            ? "bg-red-500 border-red-600"
                            : "bg-emerald-500 border-emerald-600"
                        }`}
                        title={item.foodType}
                      ></span>
                      {item.addonGroups?.length > 0 && (
                        <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                          Add-ons
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 group-hover:text-brand-700 line-clamp-2 leading-snug">
                      {item.name}
                    </h4>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="font-black text-xs text-brand-700 font-mono">
                      ₹{Number(item.discountedPrice || item.basePrice).toFixed(2)}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 group-hover:bg-brand-50 group-hover:text-brand-700 px-2 py-0.5 rounded-lg transition-colors">
                      + Add
                    </span>
                  </div>
                </button>
              ))}

              {filteredItems.length === 0 && (
                <div className="col-span-full h-64 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <UtensilsCrossed className="w-8 h-8 mb-2 opacity-40 text-slate-400" />
                  <p className="font-bold text-slate-600">No dishes found</p>
                  <p className="text-[11px] text-slate-400">Try selecting another category or clear search</p>
                </div>
              )}
            </div>

            {/* Mobile / Split-Screen Floating Cart Summary Bar */}
            <div className="lg:hidden mt-2 p-2.5 bg-white border border-slate-200 rounded-2xl shadow-md flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center font-bold text-xs">
                  {totalCartItemCount}
                </span>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Ticket Total</div>
                  <div className="text-xs font-black text-brand-700 font-mono">₹{grandTotal.toFixed(2)}</div>
                </div>
              </div>
              <button
                onClick={() => setMobileCartOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
              >
                <span>View Cart & Charge</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Right: Cart, Table Selector, Payment Tender (Responsive) */}
          <div
            className={`w-full lg:w-[360px] xl:w-96 bg-white flex flex-col shrink-0 min-h-0 overflow-hidden border-l border-slate-200 shadow-sm ${
              mobileCartOpen ? "flex fixed inset-0 z-30 lg:static" : "hidden lg:flex"
            }`}
          >
            {/* Mobile Close Cart Header */}
            <div className="lg:hidden p-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 font-bold text-xs">
                <ShoppingBag className="w-4 h-4 text-brand-400" />
                <span>Current Order Ticket</span>
              </div>
              <button
                onClick={() => setMobileCartOpen(false)}
                className="p-1 rounded-lg bg-slate-800 text-white text-xs font-bold px-2 py-0.5 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Back to Menu</span>
              </button>
            </div>

            {/* Order Details Top */}
            <div className="p-3 border-b border-slate-200 space-y-2 bg-slate-50/70 shrink-0">
              {orderType === "DINE_IN" && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 font-semibold">Select Table:</span>
                  <select
                    value={selectedTableId}
                    onChange={(e) => setSelectedTableId(e.target.value)}
                    className="bg-white border border-slate-300 px-2.5 py-1 rounded-xl text-slate-900 font-bold text-xs shadow-2xs focus:ring-2 focus:ring-brand-500"
                  >
                    {tables.map((t) => (
                      <option key={t.id} value={t.id}>
                        Table {t.tableNumber} ({t.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Guest Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="flex-1 bg-white border border-slate-300 px-2.5 py-1.5 rounded-xl text-xs text-slate-900 font-medium placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <input
                  type="text"
                  placeholder="Phone (optional)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-32 bg-white border border-slate-300 px-2.5 py-1.5 rounded-xl text-xs text-slate-900 font-medium placeholder-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2 divide-y divide-slate-100">
              {cart.map((c, idx) => (
                <div key={idx} className="pt-2 first:pt-0 flex items-start justify-between gap-2 text-xs">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-900 truncate">{c.name}</div>
                    {c.addonNames?.length > 0 && (
                      <div className="text-[10px] text-purple-700 font-medium truncate">
                        + {c.addonNames.join(", ")}
                      </div>
                    )}
                    {c.customExtras?.length > 0 && (
                      <div className="text-[10px] text-purple-700 font-medium space-y-0.5">
                        {c.customExtras.map((ex: { name: string; price: number }, eIdx: number) => (
                          <div key={eIdx} className="truncate">
                            + {ex.name} (₹{Number(ex.price).toFixed(2)})
                          </div>
                        ))}
                      </div>
                    )}
                    {c.specialInstructions && (
                      <div className="text-[10px] text-amber-700 italic">
                        "{c.specialInstructions}"
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      ₹{c.basePrice.toFixed(2)} × {c.quantity} = <strong className="text-slate-800">₹{(c.basePrice * c.quantity).toFixed(2)}</strong>
                    </div>
                  </div>

                  {/* Qty & Customize Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      title="Customize / Add Extra Item with Price"
                      onClick={() => {
                        setEditingCartIdx(idx);
                        setEditCartNote(c.specialInstructions || "");
                        setEditCartPrice(String(c.unitBasePrice ?? c.basePrice));
                        setEditCartExtras(c.customExtras ? [...c.customExtras] : []);
                        setNewExtraName("");
                        setNewExtraPrice("");
                      }}
                      className="w-6 h-6 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 flex items-center justify-center transition-colors shadow-2xs"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateQuantity(idx, -1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors shadow-2xs"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-bold text-xs text-slate-900 px-1 font-mono">{c.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(idx, 1)}
                      className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors shadow-2xs"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              {cart.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <Receipt className="w-10 h-10 mb-2 opacity-40 text-slate-400" />
                  <p className="text-xs font-bold text-slate-600">Cart is empty</p>
                  <p className="text-[11px] text-slate-400">Select dishes from the menu to build the bill</p>
                </div>
              )}
            </div>

            {/* Cart Totals & Tender Box */}
            <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2.5 shrink-0">
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>Subtotal:</span>
                  <span className="font-mono text-slate-900 font-semibold">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600 font-medium">
                  <span>CGST (2.5%) + SGST (2.5%):</span>
                  <span className="font-mono text-slate-900 font-semibold">₹{(cgst + sgst).toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount:</span>
                    <span className="font-mono font-bold">-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-brand-700 font-mono font-extrabold text-base">
                    ₹{grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="grid grid-cols-3 gap-1.5 text-xs font-bold pt-1">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === "CASH"
                      ? "bg-brand-600 text-white shadow-xs font-bold"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs"
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>Cash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === "UPI"
                      ? "bg-brand-600 text-white shadow-xs font-bold"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs"
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>UPI QR</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                    paymentMethod === "CARD"
                      ? "bg-brand-600 text-white shadow-xs font-bold"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs"
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card</span>
                </button>
              </div>

              {paymentMethod === "CASH" && (
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="number"
                    placeholder="Cash Received (₹)"
                    value={tenderedAmount || ""}
                    onChange={(e) => setTenderedAmount(Number(e.target.value))}
                    className="flex-1 bg-white border border-slate-300 px-3 py-1.5 rounded-xl text-slate-900 font-mono shadow-2xs focus:ring-2 focus:ring-brand-500"
                  />
                  <div className="text-right text-[11px] font-semibold text-slate-600">
                    Change: <span className="text-brand-700 font-black font-mono">₹{changeDue.toFixed(2)}</span>
                  </div>
                </div>
              )}

              {/* Bill & Print Action */}
              <button
                onClick={handleCompleteSale}
                disabled={cart.length === 0 || processing}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-black text-sm shadow-md shadow-brand-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-40"
              >
                {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{processing ? "Generating Invoice..." : `Charge ₹${grandTotal.toFixed(2)} & Print Receipt`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: LIVE CUSTOMER BILLS & TABLE ORDERS (INCOMING FROM WEB / QR) */}
      {activeTab === "ORDERS" && (
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative">
          {/* Left: Orders List with Search & Payment Filters */}
          <div
            className={`w-full md:w-96 border-r border-slate-200 bg-white flex flex-col shrink-0 ${
              mobileDetailOpen ? "hidden md:flex" : "flex"
            }`}
          >
            <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-slate-50/60">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-xs text-slate-900">Live Customer Bills</span>
                <span className="text-[11px] font-semibold text-slate-500">{incomingOrders.length} Orders</span>
              </div>

              {/* Status Filter Tabs */}
              <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-slate-200 text-[11px] font-bold shadow-2xs">
                <button
                  onClick={() => setOrderFilter("ALL")}
                  className={`py-1 rounded-lg text-center transition-colors ${
                    orderFilter === "ALL"
                      ? "bg-brand-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  All ({incomingOrders.length})
                </button>
                <button
                  onClick={() => setOrderFilter("PENDING")}
                  className={`py-1 rounded-lg text-center transition-colors ${
                    orderFilter === "PENDING"
                      ? "bg-amber-500 text-white shadow-2xs"
                      : "text-amber-700 hover:text-amber-900"
                  }`}
                >
                  Unpaid ({pendingOrdersCount})
                </button>
                <button
                  onClick={() => setOrderFilter("PAID")}
                  className={`py-1 rounded-lg text-center transition-colors ${
                    orderFilter === "PAID"
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Paid ({incomingOrders.length - pendingOrdersCount})
                </button>
              </div>
            </div>

            {/* List of Orders */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredOrders.map((order) => {
                const isSelected = order.id === selectedOrderId;
                const isPaid = order.paymentStatus === "PAID";
                return (
                  <button
                    key={order.id}
                    onClick={() => {
                      setSelectedOrderId(order.id);
                      setMobileDetailOpen(true);
                    }}
                    className={`w-full p-3.5 text-left transition-colors flex flex-col gap-1.5 ${
                      isSelected
                        ? "bg-brand-50/70 border-l-4 border-brand-600 shadow-2xs"
                        : "hover:bg-slate-50/80 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-xs text-slate-900 font-mono">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {isPaid ? "PAID" : "UNPAID"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {order.customerName}
                      </span>
                      <span className="font-extrabold text-brand-700 font-mono">
                        ₹{Number(order.grandTotal).toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {order.table ? `Table ${order.table.tableNumber}` : order.orderType}
                      </span>
                      <span>{order.items?.length || 0} items</span>
                    </div>
                  </button>
                );
              })}

              {filteredOrders.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No orders match this filter.
                </div>
              )}
            </div>
          </div>

          {/* Right: Detailed Bill Breakdown & Action Toolbar */}
          <div
            className={`flex-1 bg-slate-50/80 flex flex-col overflow-hidden ${
              mobileDetailOpen ? "flex fixed inset-0 z-30 md:static" : "hidden md:flex"
            }`}
          >
            {activeSelectedOrder ? (
              <div className="flex-1 flex flex-col min-h-0 bg-white">
                {/* Mobile Back to List Bar */}
                <div className="md:hidden p-2.5 bg-slate-900 text-white flex items-center justify-between">
                  <button
                    onClick={() => setMobileDetailOpen(false)}
                    className="flex items-center gap-1.5 text-xs font-bold text-white"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Bills List</span>
                  </button>
                  <span className="font-mono text-xs text-brand-300 font-bold">
                    {activeSelectedOrder.orderNumber}
                  </span>
                </div>

                {/* Order Top Summary Bar */}
                <div className="p-4 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-extrabold text-base text-slate-900 font-mono">
                        {activeSelectedOrder.orderNumber}
                      </h2>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                          activeSelectedOrder.paymentStatus === "PAID"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        Payment: {activeSelectedOrder.paymentStatus}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {activeSelectedOrder.paymentMethod}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1" suppressHydrationWarning>
                      Guest: <strong className="text-slate-900">{activeSelectedOrder.customerName}</strong> ({activeSelectedOrder.customerPhone || "No Phone"}) • Placed: {new Date(activeSelectedOrder.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  {/* Channel Tag & Void Order */}
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold inline-block shadow-2xs">
                      {activeSelectedOrder.table
                        ? `Dine-In Table ${activeSelectedOrder.table.tableNumber}`
                        : `Customer Web ${activeSelectedOrder.orderType}`}
                    </span>
                    <button
                      onClick={() => handleDeletePosOrder(activeSelectedOrder.id, activeSelectedOrder.orderNumber)}
                      disabled={processing}
                      className="p-1.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-colors shadow-2xs"
                      title="Void & Delete Order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Kitchen / Service Status Progression Bar */}
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-semibold">Service Status:</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                        activeSelectedOrder.status === "NEW"
                          ? "bg-blue-50 text-blue-700 border border-blue-200 animate-pulse"
                          : activeSelectedOrder.status === "PREPARING"
                          ? "bg-orange-50 text-orange-700 border border-orange-200"
                          : activeSelectedOrder.status === "READY"
                          ? "bg-purple-50 text-purple-700 border border-purple-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}
                    >
                      {activeSelectedOrder.status}
                    </span>
                  </div>

                  {/* 1-Tap Progression Buttons */}
                  <div className="flex items-center gap-1.5">
                    {activeSelectedOrder.status !== "PREPARING" && activeSelectedOrder.status !== "READY" && activeSelectedOrder.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleUpdateOrderStatus(activeSelectedOrder.id, "PREPARING")}
                        disabled={processing}
                        className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 transition-colors"
                      >
                        <span>🍳 Start Prep</span>
                      </button>
                    )}
                    {activeSelectedOrder.status !== "READY" && activeSelectedOrder.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleUpdateOrderStatus(activeSelectedOrder.id, "READY")}
                        disabled={processing}
                        className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 transition-colors"
                      >
                        <span>🍽️ Mark Ready</span>
                      </button>
                    )}
                    {activeSelectedOrder.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleUpdateOrderStatus(activeSelectedOrder.id, "COMPLETED")}
                        disabled={processing}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs flex items-center gap-1 transition-colors"
                      >
                        <span>✓ Mark Served / Complete</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Items & Financial Table */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-surface/30">
                  {/* Itemized Bill Table */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Ordered Dishes & Modifiers
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/80 text-slate-500 font-semibold text-[11px] border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-4">Item & Customizations</th>
                          <th className="py-2.5 px-4 text-center">Qty</th>
                          <th className="py-2.5 px-4 text-right">Unit Price</th>
                          <th className="py-2.5 px-4 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeSelectedOrder.items?.map((it: any) => (
                          <tr key={it.id} className="text-slate-800 hover:bg-slate-50/50">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900 text-xs">{it.itemName}</div>
                              {it.addons && it.addons.length > 0 && (
                                <div className="text-[11px] text-purple-700 font-medium mt-0.5">
                                  + {it.addons.map((a: any) => a.name).join(", ")}
                                </div>
                              )}
                              {it.specialInstructions && (
                                <div className="text-[11px] text-amber-700 italic mt-0.5">
                                  Note: "{it.specialInstructions}"
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-bold font-mono">{it.quantity}</td>
                            <td className="py-3 px-4 text-right font-mono text-slate-500">
                              ₹{Number(it.basePrice).toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                              ₹{Number(it.subtotal).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Financial Breakdown Card */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Delivery / Notes */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 text-xs shadow-xs">
                      <div className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">
                        Order Metadata
                      </div>
                      <div className="text-slate-700">
                        <span className="text-slate-400 font-medium">Order Channel:</span> {activeSelectedOrder.orderType}
                      </div>
                      {activeSelectedOrder.deliveryAddress && (
                        <div className="text-slate-700">
                          <span className="text-slate-400 font-medium">Delivery Address:</span> {activeSelectedOrder.deliveryAddress}
                        </div>
                      )}
                      {activeSelectedOrder.orderNotes && (
                        <div className="text-slate-700">
                          <span className="text-slate-400 font-medium">Kitchen Note:</span> "{activeSelectedOrder.orderNotes}"
                        </div>
                      )}
                    </div>

                    {/* Tax & Grand Total */}
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2 text-xs shadow-xs">
                      <div className="font-bold text-slate-500 uppercase text-[10px] tracking-wider mb-2">
                        Fiscal / Tax Breakdown
                      </div>
                      <div className="flex justify-between text-slate-600 font-medium">
                        <span>Items Subtotal:</span>
                        <span className="font-mono text-slate-900 font-bold">₹{Number(activeSelectedOrder.subtotal).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600 font-medium">
                        <span>CGST (2.5%) + SGST (2.5%):</span>
                        <span className="font-mono text-slate-900 font-bold">₹{Number(activeSelectedOrder.taxAmount).toFixed(2)}</span>
                      </div>
                      {Number(activeSelectedOrder.discountAmount) > 0 && (
                        <div className="flex justify-between text-emerald-600 font-medium">
                          <span>Coupon Discount:</span>
                          <span className="font-mono font-bold">-₹{Number(activeSelectedOrder.discountAmount).toFixed(2)}</span>
                        </div>
                      )}
                      {Number(activeSelectedOrder.deliveryCharge) > 0 && (
                        <div className="flex justify-between text-slate-600 font-medium">
                          <span>Delivery Fee:</span>
                          <span className="font-mono text-slate-900 font-bold">₹{Number(activeSelectedOrder.deliveryCharge).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                        <span>Grand Total:</span>
                        <span className="text-brand-700 font-mono font-extrabold text-lg">
                          ₹{Number(activeSelectedOrder.grandTotal).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                  {activeSelectedOrder.paymentStatus !== "PAID" ? (
                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                      <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl font-bold shrink-0">
                        <AlertCircle className="w-4 h-4" />
                        <span>Payment Uncollected (₹{Number(activeSelectedOrder.grandTotal).toFixed(2)})</span>
                      </div>

                      {/* Settle Buttons */}
                      <div className="flex items-center gap-2 flex-1 justify-end">
                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold shadow-2xs">
                          <button
                            onClick={() => setSettleMethod("CASH")}
                            className={`px-3 py-1 rounded-lg transition-colors ${
                              settleMethod === "CASH" ? "bg-brand-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Cash
                          </button>
                          <button
                            onClick={() => setSettleMethod("UPI")}
                            className={`px-3 py-1 rounded-lg transition-colors ${
                              settleMethod === "UPI" ? "bg-brand-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            UPI
                          </button>
                          <button
                            onClick={() => setSettleMethod("CARD")}
                            className={`px-3 py-1 rounded-lg transition-colors ${
                              settleMethod === "CARD" ? "bg-brand-600 text-white shadow-2xs" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Card
                          </button>
                        </div>

                        <button
                          onClick={() => handleSettleExistingOrder(activeSelectedOrder, settleMethod)}
                          disabled={processing}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
                        >
                          {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                          <span>Collect {settleMethod} & Print Receipt</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Payment Settled ({activeSelectedOrder.paymentMethod} • ₹{Number(activeSelectedOrder.grandTotal).toFixed(2)})</span>
                      </div>

                      <button
                        onClick={() => handlePrintExistingOrder(activeSelectedOrder)}
                        disabled={processing}
                        className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-md shadow-brand-600/20 transition-all"
                      >
                        {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                        <span>🖨️ Re-Print 80mm ESC/POS Thermal Receipt</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-400">
                <Receipt className="w-12 h-12 mb-3 opacity-40 text-slate-400" />
                <p className="text-sm font-bold text-slate-600">Select an order from the list on the left</p>
                <p className="text-xs text-slate-400 mt-1">Review items, track kitchen status and collect payment</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Addon Customizer (Counter Mode) */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Customize {customizingItem.name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">Select crust, modifiers & chef requests</p>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {customizingItem.addonGroups?.map((ag: any) => (
                <div key={ag.addonGroup.id} className="space-y-2">
                  <div className="text-xs font-bold text-slate-700">
                    {ag.addonGroup.name}
                  </div>
                  <div className="space-y-1">
                    {ag.addonGroup.options?.map((opt: any) => {
                      const isSelected = selectedAddons.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setSelectedAddons(selectedAddons.filter((id) => id !== opt.id));
                            } else {
                              setSelectedAddons([...selectedAddons, opt.id]);
                            }
                          }}
                          className={`w-full p-2.5 rounded-xl border text-left text-xs flex items-center justify-between transition-colors ${
                            isSelected
                              ? "border-brand-600 bg-brand-50 text-brand-900 font-bold shadow-2xs"
                              : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                          }`}
                        >
                          <span>{opt.name}</span>
                          <span className="font-extrabold text-brand-700 font-mono">
                            {opt.price > 0 ? `+₹${opt.price}` : "Free"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Item Chef Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g. Less spicy, extra crisp, no onions"
                  value={itemSpecialNote}
                  onChange={(e) => setItemSpecialNote(e.target.value)}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-2xs"
                />
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomizingItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCustomization}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-xs transition-colors"
              >
                Add to Ticket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Custom / Off-Menu Item (Manual Price & Customization) */}
      {isCustomItemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              Add Custom / Off-Menu Item
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              For custom dishes, special requests, or items not listed in the menu
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Custom Jain Pasta / Special Pack"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Manual Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 250"
                    value={customItemPrice}
                    onChange={(e) => setCustomItemPrice(e.target.value)}
                    className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={customItemQty}
                    onChange={(e) => setCustomItemQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customization / Chef Instructions
                </label>
                <input
                  type="text"
                  placeholder="e.g. No onion/garlic, extra cheese, less spicy"
                  value={customItemNote}
                  onChange={(e) => setCustomItemNote(e.target.value)}
                  className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCustomItemModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!customItemName.trim() || customItemPrice === "" || Number(customItemPrice) < 0}
                onClick={() => {
                  const price = Math.max(0, Number(customItemPrice) || 0);
                  setCart((prev) => [
                    ...prev,
                    {
                      isCustom: true,
                      itemId: `custom-${Date.now()}`,
                      name: customItemName.trim(),
                      unitBasePrice: price,
                      addonPrice: 0,
                      basePrice: price,
                      hasManualPrice: true,
                      quantity: customItemQty,
                      addons: [],
                      addonNames: [],
                      customExtras: [],
                      specialInstructions: customItemNote.trim(),
                    },
                  ]);
                  setIsCustomItemModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs disabled:opacity-50"
              >
                Add to Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Cart Item Customization, Extra Items & Manual Price */}
      {editingCartIdx !== null && cart[editingCartIdx] && (() => {
        const editingItem = cart[editingCartIdx];
        const parsedBase = Math.max(0, Number(editCartPrice) || 0);
        const addonSum = Number(editingItem.addonPrice || 0);
        const extrasSum = editCartExtras.reduce((sum, ex) => sum + Math.max(0, Number(ex.price) || 0), 0);
        const computedUnitTotal = parsedBase + addonSum + extrasSum;

        const handleAddExtraRow = () => {
          const trimmedName = newExtraName.trim();
          const parsedPrice = Math.max(0, Number(newExtraPrice) || 0);
          if (!trimmedName) return;
          setEditCartExtras((prev) => [...prev, { name: trimmedName, price: parsedPrice }]);
          setNewExtraName("");
          setNewExtraPrice("");
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl max-h-[90vh] overflow-y-auto">
              <h3 className="text-base font-extrabold text-slate-900 mb-1">
                Customize: {editingItem.name}
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Add extra items with price, chef instructions, or update unit price
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Item Unit Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editCartPrice}
                    onChange={(e) => setEditCartPrice(e.target.value)}
                    className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Extra Items / Add-ons Section with Price */}
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800">
                      Extra Items / Add-ons (with Price)
                    </label>
                    {extrasSum > 0 && (
                      <span className="text-[11px] font-bold font-mono text-purple-700">
                        +₹{extrasSum.toFixed(2)}
                      </span>
                    )}
                  </div>

                  {editingItem.addonNames?.length > 0 && (
                    <div className="text-[11px] text-purple-700 bg-purple-50 border border-purple-200 rounded-lg px-2.5 py-1.5 font-medium">
                      Menu Add-ons: {editingItem.addonNames.join(", ")} (+₹{addonSum.toFixed(2)})
                    </div>
                  )}

                  {editCartExtras.length > 0 && (
                    <div className="space-y-1.5">
                      {editCartExtras.map((ex, eIdx) => (
                        <div
                          key={eIdx}
                          className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-semibold text-slate-800 truncate">{ex.name}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-purple-700">
                              +₹{Number(ex.price).toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditCartExtras((prev) => prev.filter((_, i) => i !== eIdx))
                              }
                              className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Remove extra"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="e.g. Extra Cheese, Double Egg"
                      value={newExtraName}
                      onChange={(e) => setNewExtraName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddExtraRow();
                        }
                      }}
                      className="flex-1 min-w-0 bg-white border border-slate-300 px-2.5 py-1.5 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="₹ Price"
                      value={newExtraPrice}
                      onChange={(e) => setNewExtraPrice(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddExtraRow();
                        }
                      }}
                      className="w-20 bg-white border border-slate-300 px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddExtraRow}
                      disabled={!newExtraName.trim()}
                      className="px-2.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shrink-0 disabled:opacity-40 transition-colors"
                    >
                      + Add
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Customization / Chef Instructions
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Extra toppings, less spicy, half-half"
                    value={editCartNote}
                    onChange={(e) => setEditCartNote(e.target.value)}
                    className="w-full bg-white border border-slate-300 px-3 py-2 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-brand-50 border border-brand-200 text-xs">
                  <span className="font-bold text-slate-700">Updated Unit Total:</span>
                  <span className="font-mono font-extrabold text-brand-700 text-sm">
                    ₹{computedUnitTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCartIdx(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const finalExtras = [...editCartExtras];
                    if (newExtraName.trim()) {
                      finalExtras.push({
                        name: newExtraName.trim(),
                        price: Math.max(0, Number(newExtraPrice) || 0),
                      });
                    }
                    const finalExtrasSum = finalExtras.reduce(
                      (sum, ex) => sum + Math.max(0, Number(ex.price) || 0),
                      0
                    );
                    const newUnitTotal = parsedBase + addonSum + finalExtrasSum;

                    setCart((prev) =>
                      prev.map((item, i) =>
                        i === editingCartIdx
                          ? {
                              ...item,
                              unitBasePrice: parsedBase,
                              customExtras: finalExtras,
                              basePrice: newUnitTotal,
                              hasManualPrice: true,
                              specialInstructions: editCartNote.trim(),
                            }
                          : item
                      )
                    );
                    setEditingCartIdx(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Professional Thermal Receipt Modal (Universal Print + WebUSB + ESC/POS) */}
      <ThermalReceiptModal
        isOpen={!!receiptData}
        onClose={() => {
          setReceiptData(null);
          setReceiptPayload(null);
        }}
        receiptPayload={receiptPayload}
        rawText={receiptData}
        onOpenPrinterSettings={() => setIsPrinterModalOpen(true)}
      />

      {/* Printer Hardware & Connectivity Connector Modal */}
      <PrinterHardwareModal
        isOpen={isPrinterModalOpen}
        onClose={() => setIsPrinterModalOpen(false)}
      />
    </div>
  );
}
