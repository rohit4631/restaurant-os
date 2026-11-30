"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  UtensilsCrossed,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Clock,
  Sparkles,
  QrCode,
  Flame,
  Check,
  ChevronRight,
  Loader2,
  X,
  Star,
  Info,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";

function formatTime12(time24?: string | null) {
  if (!time24) return "";
  const [hStr, mStr] = time24.split(":");
  let h = parseInt(hStr, 10);
  const m = mStr || "00";
  if (isNaN(h)) return time24;
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

function isBranchOpen(open?: string | null, close?: string | null) {
  if (!open || !close) return true;
  const now = new Date();
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const [oH, oM] = open.split(":").map(Number);
  const [cH, cM] = close.split(":").map(Number);
  const openMin = oH * 60 + (oM || 0);
  const closeMin = cH * 60 + (cM || 0);
  if (closeMin >= openMin) {
    return currentMin >= openMin && currentMin <= closeMin;
  }
  return currentMin >= openMin || currentMin <= closeMin;
}

function MenuContent({ params }: { params: { slug: string } }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableSlug = searchParams.get("table");

  const [restaurant, setRestaurant] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState("ALL");
  const [dietaryFilter, setDietaryFilter] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Cart & Drawer State
  const [cart, setCart] = useState<any[]>([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  // Customization Modal State
  const [customizingItem, setCustomizingItem] = useState<any | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState("");

  useEffect(() => {
    // Load existing cart from localStorage if present
    const savedCart = localStorage.getItem(`cart_${params.slug}`);
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {}
    }

    // Fetch restaurant public menu & branding data
    fetch(`/api/menu/public?slug=${params.slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setRestaurant(data.restaurant);
          setCategories(data.categories || []);
          setItems(data.items || []);
        }
      })
      .catch((err) => console.error("Menu fetch error:", err))
      .finally(() => setLoading(false));
  }, [params.slug]);

  // Persist cart
  const saveCart = (newCart: any[]) => {
    setCart(newCart);
    localStorage.setItem(`cart_${params.slug}`, JSON.stringify(newCart));
  };

  const handleOpenCustomize = (item: any) => {
    setCustomizingItem(item);
    setSelectedAddons([]);
    setSpecialInstructions("");
  };

  const handleQuickAdd = (item: any) => {
    if (item.addonGroups && item.addonGroups.length > 0) {
      handleOpenCustomize(item);
      return;
    }

    const existingIdx = cart.findIndex(
      (c) => c.menuItemId === item.id && (!c.addons || c.addons.length === 0)
    );

    let updatedCart;
    if (existingIdx > -1) {
      updatedCart = [...cart];
      updatedCart[existingIdx].quantity += 1;
    } else {
      updatedCart = [
        ...cart,
        {
          menuItemId: item.id,
          name: item.name,
          basePrice: Number(item.discountedPrice || item.basePrice),
          quantity: 1,
          addons: [],
          specialInstructions: "",
        },
      ];
    }
    saveCart(updatedCart);
  };

  const updateQuantity = (idx: number, delta: number) => {
    const updated = [...cart];
    updated[idx].quantity += delta;
    if (updated[idx].quantity <= 0) {
      updated.splice(idx, 1);
    }
    saveCart(updated);
  };

  const handleConfirmCustomization = () => {
    if (!customizingItem) return;

    let extraSum = 0;
    const addonNames: string[] = [];

    customizingItem.addonGroups?.forEach((ag: any) => {
      ag.addonGroup.options?.forEach((opt: any) => {
        if (selectedAddons.includes(opt.id)) {
          extraSum += Number(opt.price);
          addonNames.push(opt.name);
        }
      });
    });

    const unitPrice =
      Number(customizingItem.discountedPrice || customizingItem.basePrice) + extraSum;

    const newCartItem = {
      menuItemId: customizingItem.id,
      name: customizingItem.name,
      basePrice: unitPrice,
      quantity: 1,
      addons: selectedAddons,
      addonNames,
      specialInstructions,
    };

    saveCart([...cart, newCartItem]);
    setCustomizingItem(null);
  };

  // Cart Totals
  const totalCartCount = cart.reduce((acc, curr) => acc + curr.quantity, 0);
  const cartSubtotal = cart.reduce((acc, curr) => acc + curr.basePrice * curr.quantity, 0);

  const filteredItems = items.filter((it) => {
    const matchesSearch = it.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCat === "ALL" || it.categoryId === selectedCat;
    const matchesDiet =
      dietaryFilter === "ALL" ||
      (dietaryFilter === "VEG" && (it.foodType === "VEG" || it.foodType === "VEGAN")) ||
      (dietaryFilter === "NON_VEG" && it.foodType === "NON_VEG");

    return matchesSearch && matchesCat && matchesDiet;
  });

  const primaryColor = restaurant?.primaryColor || "#167C5A";

  // Calculate modal dynamic total
  const modalAddonsExtra =
    customizingItem?.addonGroups?.reduce((sum: number, ag: any) => {
      return (
        sum +
        (ag.addonGroup.options?.reduce((optSum: number, opt: any) => {
          return optSum + (selectedAddons.includes(opt.id) ? Number(opt.price) : 0);
        }, 0) || 0)
      );
    }, 0) || 0;

  const modalCurrentPrice =
    customizingItem
      ? Number(customizingItem.discountedPrice || customizingItem.basePrice) + modalAddonsExtra
      : 0;

  return (
    <div className="min-h-screen bg-white text-[#17231E] flex flex-col font-sans pb-28">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E8EEEA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link href={`/r/${params.slug}`} className="flex items-center gap-3 group">
            {restaurant?.logoUrl ? (
              <img
                src={restaurant.logoUrl}
                alt={restaurant.name || "Restaurant"}
                className="w-11 h-11 rounded-2xl object-cover border border-[#E8EEEA] shadow-xs group-hover:scale-105 transition-transform"
              />
            ) : (
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-extrabold text-base shadow-sm group-hover:scale-105 transition-transform"
                style={{ backgroundColor: primaryColor }}
              >
                {restaurant?.name?.charAt(0) || "R"}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base sm:text-lg text-[#17231E]">
                  {restaurant?.name || "Restaurant Menu"}
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-50 text-gold-800 border border-gold-300">
                  Digital Menu
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#7A8580]">
                <p className="truncate max-w-[180px]">
                  {restaurant?.tagline || "Artisanal Kitchen"}
                </p>
                {restaurant?.branches?.[0]?.openingTime && (
                  <span className="hidden sm:inline-flex items-center gap-1 font-semibold text-[11px] text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                    <Clock className="w-3 h-3 text-[#167C5A]" />
                    <span>
                      {formatTime12(restaurant.branches[0].openingTime)} – {formatTime12(restaurant.branches[0].closingTime)}
                    </span>
                    <span className={`ml-1 text-[10px] font-bold ${
                      isBranchOpen(restaurant.branches[0].openingTime, restaurant.branches[0].closingTime)
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }`}>
                      {isBranchOpen(restaurant.branches[0].openingTime, restaurant.branches[0].closingTime)
                        ? "• Open Now"
                        : "• Closed"}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </Link>

          {/* Cart preview pill on header */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsCartDrawerOpen(true)}
              className="relative p-2.5 rounded-2xl bg-[#F8FAF9] hover:bg-slate-100 text-[#17231E] border border-[#E8EEEA] shadow-xs flex items-center gap-2 text-xs font-bold transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-[#167C5A]" />
              <span className="hidden sm:inline">My Order</span>
              {totalCartCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-[#167C5A] text-white text-[11px] font-black">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Scanned Table QR Notification Bar */}
      {tableSlug && (
        <div className="bg-[#167C5A] text-white py-2.5 px-4 text-xs font-bold shadow-xs">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <QrCode className="w-4 h-4" />
              <span>Dining In: Contactless ordering active for Table ({tableSlug})</span>
            </div>
            <span className="text-[11px] bg-white/20 px-2 py-0.5 rounded-full uppercase">
              Table Linked
            </span>
          </div>
        </div>
      )}

      {/* Restaurant Culinary Story / Description Banner */}
      {restaurant?.description && (
        <div className="bg-[#F8FAF9] border-b border-[#E8EEEA] py-2 px-4">
          <div className="max-w-6xl mx-auto flex items-center gap-2 text-xs text-[#586861]">
            <Sparkles className="w-3.5 h-3.5 text-[#D6A85F] shrink-0" />
            <p className="line-clamp-1 sm:line-clamp-none">
              <span className="font-bold text-[#17231E]">About {restaurant.name}: </span>
              {restaurant.description}
            </p>
          </div>
        </div>
      )}

      {/* Filter & Category Navigation Section */}
      <div className="sticky top-20 z-20 bg-white/95 backdrop-blur-md border-b border-[#E8EEEA] py-3">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          {/* Search bar & Dietary toggle */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7A8580] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search artisanal pizza, handmade pasta, starters..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] placeholder-[#7A8580] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20 transition-all"
              />
            </div>

            {/* Dietary Filter Chips */}
            <div className="flex items-center bg-[#F8FAF9] p-1 rounded-2xl border border-[#E8EEEA] text-xs font-bold shrink-0">
              <button
                onClick={() => setDietaryFilter("ALL")}
                className={`px-3.5 py-1.5 rounded-xl transition-all ${
                  dietaryFilter === "ALL"
                    ? "bg-[#17231E] text-white shadow-xs"
                    : "text-[#7A8580] hover:text-[#17231E]"
                }`}
              >
                All Dishes
              </button>
              <button
                onClick={() => setDietaryFilter("VEG")}
                className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                  dietaryFilter === "VEG"
                    ? "bg-[#16A36A] text-white shadow-xs"
                    : "text-[#16A36A]"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#16A36A]"></span>
                <span>Pure Veg</span>
              </button>
              <button
                onClick={() => setDietaryFilter("NON_VEG")}
                className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 ${
                  dietaryFilter === "NON_VEG"
                    ? "bg-[#DC5252] text-white shadow-xs"
                    : "text-[#DC5252]"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#DC5252]"></span>
                <span>Non-Veg</span>
              </button>
            </div>
          </div>

          {/* Smooth Horizontal Category Scroll */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold no-scrollbar">
            <button
              onClick={() => setSelectedCat("ALL")}
              className={`px-4 py-2 rounded-2xl whitespace-nowrap transition-all ${
                selectedCat === "ALL"
                  ? "bg-[#167C5A] text-white shadow-sm"
                  : "bg-white text-[#7A8580] border border-[#E8EEEA] hover:bg-[#F8FAF9] hover:text-[#17231E]"
              }`}
            >
              All Categories ({items.length})
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCat(c.id)}
                className={`px-4 py-2 rounded-2xl whitespace-nowrap transition-all ${
                  selectedCat === c.id
                    ? "bg-[#167C5A] text-white shadow-sm"
                    : "bg-white text-[#7A8580] border border-[#E8EEEA] hover:bg-[#F8FAF9] hover:text-[#17231E]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Menu Grid */}
      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="group rounded-3xl bg-white border border-[#E8EEEA] shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden"
            >
              <div>
                {/* Food Image with Dietary & Bestseller Overlay */}
                <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#F8FAF9]">
                      <UtensilsCrossed className="w-8 h-8 text-[#7A8580] opacity-40" />
                    </div>
                  )}

                  {/* Dietary Badge */}
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2 py-1 rounded-lg shadow-sm border border-[#E8EEEA] flex items-center gap-1.5">
                    <span
                      className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center p-0.5 ${
                        item.foodType === "NON_VEG"
                          ? "border-red-600"
                          : item.foodType === "VEGAN"
                          ? "border-emerald-700"
                          : "border-green-600"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.foodType === "NON_VEG"
                            ? "bg-red-600"
                            : item.foodType === "VEGAN"
                            ? "bg-emerald-700"
                            : "bg-green-600"
                        }`}
                      ></span>
                    </span>
                    <span className="text-[10px] font-bold text-[#17231E]">
                      {item.foodType === "NON_VEG"
                        ? "Non-Veg"
                        : item.foodType === "VEGAN"
                        ? "Vegan"
                        : "Veg"}
                    </span>
                  </div>

                  {item.isBestseller && (
                    <div className="absolute top-3 right-3 bg-[#D6A85F] text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-sm">
                      ★ Bestseller
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-5">
                  <h3 className="font-extrabold text-base text-[#17231E] leading-snug group-hover:text-[#167C5A] transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#7A8580] line-clamp-2 mt-1.5 leading-relaxed">
                    {item.description || "Freshly cooked to order with authentic seasonal ingredients."}
                  </p>

                  <div className="mt-3 flex items-center gap-2 text-[11px] text-[#7A8580]">
                    <Clock className="w-3.5 h-3.5 text-[#167C5A]" />
                    <span>Prep: {item.prepTimeMinutes || 15} mins</span>
                    {item.isSpicy && (
                      <span className="text-red-600 font-bold flex items-center gap-0.5">
                        <Flame className="w-3 h-3" /> Spicy
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Price & Add Action */}
              <div className="p-5 pt-0 flex items-center justify-between border-t border-[#FAFCFB] mt-2">
                <div>
                  <span className="text-lg font-black text-[#17231E]">
                    ₹{Number(item.discountedPrice || item.basePrice).toFixed(2)}
                  </span>
                  {item.discountedPrice && (
                    <span className="ml-1.5 text-xs text-[#7A8580] line-through">
                      ₹{Number(item.basePrice).toFixed(2)}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleQuickAdd(item)}
                  className="px-5 py-2.5 rounded-2xl text-white font-bold text-xs shadow-md shadow-[#167C5A]/20 flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{item.addonGroups?.length > 0 ? "Customize" : "Add to Order"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && !loading && (
          <div className="py-20 text-center bg-[#FAFCFB] rounded-3xl border border-[#E8EEEA]">
            <UtensilsCrossed className="w-10 h-10 text-[#7A8580] opacity-40 mx-auto mb-3" />
            <h3 className="font-extrabold text-base text-[#17231E]">No menu items found</h3>
            <p className="text-xs text-[#7A8580] mt-1">Try switching categories or clearing search.</p>
          </div>
        )}
      </main>

      {/* Floating Sticky Mobile / Tablet Bottom Bar */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 max-w-lg mx-auto z-40">
          <div
            className="w-full py-3.5 px-5 rounded-3xl text-white font-extrabold text-sm shadow-2xl flex items-center justify-between backdrop-blur-md transition-transform hover:scale-[1.02]"
            style={{ backgroundColor: primaryColor }}
          >
            <div
              onClick={() => setIsCartDrawerOpen(true)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-black">
                {totalCartCount}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold leading-tight">View Order Ticket</div>
                <div className="text-[11px] text-white/80 font-normal">
                  Subtotal: ₹{cartSubtotal}
                </div>
              </div>
            </div>

            <Link
              href={`/r/${params.slug}/checkout${tableSlug ? `?table=${tableSlug}` : ""}`}
              className="px-5 py-2 rounded-2xl bg-white text-[#167C5A] font-extrabold text-xs shadow-md flex items-center gap-1.5 hover:bg-slate-50 transition-colors"
            >
              <span>Checkout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Slide-over Cart Review Drawer */}
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end animate-in fade-in">
          <div className="bg-white w-full max-w-md h-full p-6 flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-300">
            {/* Top */}
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E8EEEA]">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#167C5A]" />
                  <h3 className="font-extrabold text-base text-[#17231E]">Your Order Cart</h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#7A8580]">
                    {totalCartCount} Items
                  </span>
                </div>
                <button
                  onClick={() => setIsCartDrawerOpen(false)}
                  className="p-2 rounded-xl bg-[#F8FAF9] hover:bg-slate-200 text-[#17231E]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Items List */}
              <div className="divide-y divide-[#E8EEEA] max-h-[60vh] overflow-y-auto pr-1 my-4 space-y-3">
                {cart.map((it, idx) => (
                  <div key={idx} className="pt-3 first:pt-0 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-extrabold text-xs text-[#17231E]">{it.name}</h4>
                        {it.addonNames?.length > 0 && (
                          <div className="text-[11px] text-[#167C5A] font-semibold mt-0.5">
                            + {it.addonNames.join(", ")}
                          </div>
                        )}
                        {it.specialInstructions && (
                          <div className="text-[11px] text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 italic mt-1">
                            Chef Note: "{it.specialInstructions}"
                          </div>
                        )}
                        <div className="text-xs font-black text-[#17231E] mt-1">
                          ₹{(it.basePrice * it.quantity).toFixed(2)}
                        </div>
                      </div>

                      {/* Qty +/- */}
                      <div className="flex items-center gap-2 bg-[#F8FAF9] border border-[#E8EEEA] p-1 rounded-xl">
                        <button
                          onClick={() => updateQuantity(idx, -1)}
                          className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-[#17231E] shadow-2xs hover:bg-slate-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-black px-1">{it.quantity}</span>
                        <button
                          onClick={() => updateQuantity(idx, 1)}
                          className="w-6 h-6 rounded-lg bg-white flex items-center justify-center text-[#17231E] shadow-2xs hover:bg-slate-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {cart.length === 0 && (
                  <div className="py-12 text-center text-xs text-[#7A8580]">
                    Your cart is empty. Add delicious items from the menu!
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-[#E8EEEA] space-y-3">
              <div className="flex justify-between text-xs text-[#7A8580]">
                <span>Items Subtotal:</span>
                <span className="font-extrabold text-[#17231E]">₹{cartSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-black text-[#17231E]">
                <span>Total Amount:</span>
                <span className="text-[#167C5A]">₹{cartSubtotal.toFixed(2)}</span>
              </div>

              <Link
                href={`/r/${params.slug}/checkout${tableSlug ? `?table=${tableSlug}` : ""}`}
                onClick={() => setIsCartDrawerOpen(false)}
                className="w-full py-3.5 rounded-2xl text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2"
                style={{ backgroundColor: primaryColor }}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Item Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-[#E8EEEA] overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95">
            {/* Modal Hero Photography */}
            {customizingItem.imageUrl && (
              <div className="relative aspect-[16/8] bg-slate-100 overflow-hidden shrink-0">
                <img
                  src={customizingItem.imageUrl}
                  alt={customizingItem.name}
                  className="w-full h-full object-cover object-center"
                />
                <button
                  onClick={() => setCustomizingItem(null)}
                  className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur text-charcoal flex items-center justify-center shadow-md hover:bg-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="p-6 flex-1 overflow-y-auto space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-extrabold text-[#17231E]">
                    {customizingItem.name}
                  </h3>
                  {!customizingItem.imageUrl && (
                    <button
                      onClick={() => setCustomizingItem(null)}
                      className="text-[#7A8580] hover:text-[#17231E] text-sm"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#7A8580] mt-1 leading-relaxed">
                  {customizingItem.description || "Select your preferred crust and gourmet modifiers."}
                </p>
              </div>

              {/* Addon Groups */}
              {customizingItem.addonGroups?.map((ag: any) => (
                <div key={ag.addonGroup.id} className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#17231E]">
                    <span>{ag.addonGroup.name}</span>
                    <span className="text-[10px] text-[#7A8580] uppercase">
                      {ag.addonGroup.isRequired ? "Required • 1 Option" : "Optional Customization"}
                    </span>
                  </div>

                  <div className="space-y-2">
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
                              // If single select required group
                              if (!ag.addonGroup.isMultiple) {
                                const optionIds = ag.addonGroup.options.map((o: any) => o.id);
                                const filtered = selectedAddons.filter((id) => !optionIds.includes(id));
                                setSelectedAddons([...filtered, opt.id]);
                              } else {
                                setSelectedAddons([...selectedAddons, opt.id]);
                              }
                            }
                          }}
                          className={`w-full p-3 rounded-2xl border text-left text-xs flex items-center justify-between transition-all ${
                            isSelected
                              ? "border-[#167C5A] bg-[#167C5A]/10 text-[#17231E] font-bold"
                              : "border-[#E8EEEA] bg-[#F8FAF9] text-[#17231E] hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                isSelected
                                  ? "border-[#167C5A] bg-[#167C5A] text-white"
                                  : "border-slate-300 bg-white"
                              }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5" />}
                            </div>
                            <span>{opt.name}</span>
                          </div>

                          <span className="font-extrabold text-[#167C5A]">
                            {opt.price > 0 ? `+₹${opt.price}` : "Free"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Special Instructions for Chef */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-[#17231E] mb-1.5">
                  Item Chef Instructions (e.g. "Less spicy, extra crisp, no onions")
                </label>
                <input
                  type="text"
                  placeholder="Special instructions for kitchen chef..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F8FAF9] border border-[#E8EEEA] rounded-2xl text-xs text-[#17231E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#167C5A]/20"
                />
              </div>
            </div>

            {/* Modal Bottom Action */}
            <div className="p-5 border-t border-[#E8EEEA] flex items-center justify-between bg-white shrink-0">
              <div>
                <span className="text-[11px] text-[#7A8580] font-semibold block">Total Item Price</span>
                <span className="text-lg font-black text-[#17231E]">
                  ₹{modalCurrentPrice.toFixed(2)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleConfirmCustomization}
                className="px-6 py-3 rounded-2xl text-white font-extrabold text-xs shadow-lg shadow-[#167C5A]/25 flex items-center gap-1.5 transition-all hover:scale-105"
                style={{ backgroundColor: primaryColor }}
              >
                <span>Add to My Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerDigitalMenuPage({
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
      <MenuContent params={params} />
    </Suspense>
  );
}
