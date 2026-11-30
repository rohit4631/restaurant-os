"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Utensils,
  Plus,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Edit,
  Trash2,
  Sparkles,
  Layers,
  Clock,
  Loader2,
  DollarSign,
  Check,
  X,
  Tag,
  Save,
  Pencil,
  AlertCircle,
  Image as ImageIcon,
  Upload,
} from "lucide-react";

/**
 * Resize & compress uploaded food image on a canvas to fit 16:10 / 4:3 cards cleanly
 */
async function compressFoodImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const maxH = 600;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        const scale = Math.min(1, maxW / w, maxH / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Invalid image file."));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("Failed to read image."));
    reader.readAsDataURL(file);
  });
}

export default function MenuManagementPage() {
  const [activeTab, setActiveTab] = useState<"ITEMS" | "CATEGORIES" | "ADDONS">("ITEMS");
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [addonGroups, setAddonGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [savingMsg, setSavingMsg] = useState("");

  // Modals: Create
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);

  // Form Submitting & Error States
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);
  const [itemModalError, setItemModalError] = useState("");
  const [isCreatingCategoryInItemModal, setIsCreatingCategoryInItemModal] = useState(false);
  const [newCategoryNameInItemModal, setNewCategoryNameInItemModal] = useState("");

  const [isSubmittingCat, setIsSubmittingCat] = useState(false);
  const [catModalError, setCatModalError] = useState("");

  const [isSubmittingAddon, setIsSubmittingAddon] = useState(false);
  const [addonModalError, setAddonModalError] = useState("");

  // Modals: Edit
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [isSubmittingEditCat, setIsSubmittingEditCat] = useState(false);
  const [editCatError, setEditCatError] = useState("");
  const [editingAddonGroup, setEditingAddonGroup] = useState<any | null>(null);

  // Quick Inline Price Editing States
  const [quickEditingItemId, setQuickEditingItemId] = useState<string | null>(null);
  const [quickPriceBase, setQuickPriceBase] = useState<number>(0);
  const [quickPriceDiscount, setQuickPriceDiscount] = useState<string>("");

  const [quickEditingOptionId, setQuickEditingOptionId] = useState<string | null>(null);
  const [quickOptionPrice, setQuickOptionPrice] = useState<number>(0);

  // New Item State
  const [newItem, setNewItem] = useState({
    name: "",
    categoryId: "",
    basePrice: 299,
    discountedPrice: "",
    foodType: "VEG",
    description: "",
    imageUrl: "",
    prepTimeMinutes: 15,
    isSpicy: false,
    isBestseller: false,
    addonGroupIds: [] as string[],
  });

  // New Category State
  const [newCat, setNewCat] = useState({
    name: "",
    description: "",
    imageUrl: "",
  });

  // New Addon Group State
  const [newAddonGroup, setNewAddonGroup] = useState({
    name: "",
    minSelect: 0,
    maxSelect: 3,
    isRequired: false,
    isMultiple: true,
    options: [
      { name: "", price: 0 },
      { name: "", price: 0 },
    ],
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [itemsRes, catsRes, addonsRes] = await Promise.all([
        fetch("/api/admin/menu/items"),
        fetch("/api/admin/menu/categories"),
        fetch("/api/admin/menu/addons"),
      ]);

      if (itemsRes.ok) {
        const j = await itemsRes.json();
        setItems(j.items || []);
      }
      if (catsRes.ok) {
        const j = await catsRes.json();
        setCategories(j.categories || []);
        if (j.categories?.length && !newItem.categoryId) {
          setNewItem((prev) => ({ ...prev, categoryId: j.categories[0].id }));
        }
      }
      if (addonsRes.ok) {
        const j = await addonsRes.json();
        setAddonGroups(j.addonGroups || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showNotification = (msg: string) => {
    setSavingMsg(msg);
    setTimeout(() => setSavingMsg(""), 2500);
  };

  const handleToggleItemAvailability = async (item: any) => {
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isAvailable: !item.isAvailable }),
      });
      if (res.ok) {
        fetchData();
        showNotification(`${item.name} is now ${!item.isAvailable ? "In Stock" : "Sold Out"}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 1. QUICK INLINE PRICE SAVE FOR ITEM
  const handleSaveQuickItemPrice = async (itemId: string) => {
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: itemId,
          basePrice: quickPriceBase,
          discountedPrice: quickPriceDiscount ? Number(quickPriceDiscount) : null,
        }),
      });
      if (res.ok) {
        setQuickEditingItemId(null);
        fetchData();
        showNotification("Item price updated successfully!");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to update item price.");
    }
  };

  // 2. QUICK INLINE PRICE SAVE FOR ADD-ON OPTION
  const handleSaveQuickOptionPrice = async (optionId: string) => {
    try {
      const res = await fetch("/api/admin/menu/addons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          optionId,
          price: quickOptionPrice,
        }),
      });
      if (res.ok) {
        setQuickEditingOptionId(null);
        fetchData();
        showNotification("Add-on option price updated successfully!");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to update add-on price.");
    }
  };

  // 3. FULL ITEM UPDATE (PRICE & ATTRIBUTES)
  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingItem.id,
          name: editingItem.name,
          basePrice: Number(editingItem.basePrice),
          discountedPrice: editingItem.discountedPrice ? Number(editingItem.discountedPrice) : null,
          categoryId: editingItem.categoryId,
          foodType: editingItem.foodType,
          description: editingItem.description,
          imageUrl: editingItem.imageUrl || null,
          prepTimeMinutes: Number(editingItem.prepTimeMinutes || 15),
          isSpicy: !!editingItem.isSpicy,
          isBestseller: !!editingItem.isBestseller,
          isAvailable: editingItem.isAvailable,
          addonGroupIds: editingItem.addonGroupIds,
        }),
      });
      if (res.ok) {
        setEditingItem(null);
        fetchData();
        showNotification("Food item & price updated successfully!");
      } else {
        const err = await res.json();
        alert(err.error || "Update failed");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 4. FULL ADD-ON GROUP & OPTIONS UPDATE
  const handleSaveEditAddonGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAddonGroup) return;
    try {
      const res = await fetch("/api/admin/menu/addons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingAddonGroup.id,
          name: editingAddonGroup.name,
          minSelect: Number(editingAddonGroup.minSelect),
          maxSelect: Number(editingAddonGroup.maxSelect),
          isRequired: !!editingAddonGroup.isRequired,
          isMultiple: !!editingAddonGroup.isMultiple,
          options: editingAddonGroup.options,
        }),
      });
      if (res.ok) {
        setEditingAddonGroup(null);
        fetchData();
        showNotification("Add-on group & option prices updated!");
      } else {
        const err = await res.json();
        alert(err.error || "Update failed");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // DELETE ITEM
  const handleDeleteItem = async (item: any) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/menu/items?id=${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchData();
        showNotification("Item deleted");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // DELETE ADD-ON GROUP
  const handleDeleteAddonGroup = async (group: any) => {
    if (!confirm(`Are you sure you want to delete add-on group "${group.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/menu/addons?id=${group.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchData();
        showNotification("Add-on group deleted");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // QUICK CATEGORY SWITCH FOR PRODUCT
  const handleQuickCategorySwitch = async (itemId: string, categoryId: string) => {
    try {
      const res = await fetch("/api/admin/menu/items", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemId, categoryId }),
      });
      if (res.ok) {
        await fetchData();
        showNotification("Product category updated!");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to switch category.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // DELETE CATEGORY
  const handleDeleteCategory = async (cat: any) => {
    const itemCount = cat._count?.menuItems || 0;
    const msg =
      itemCount > 0
        ? `Delete category "${cat.name}"? Its ${itemCount} item(s) will be moved to another category.`
        : `Delete category "${cat.name}"?`;
    if (!confirm(msg)) return;
    try {
      const res = await fetch(`/api/admin/menu/categories?id=${cat.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (selectedCategory === cat.id) setSelectedCategory("ALL");
        await fetchData();
        showNotification(`Category "${cat.name}" deleted`);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete category.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // EDIT CATEGORY
  const handleSaveEditCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setEditCatError("");
    const cleanName = String(editingCategory.name || "").trim();
    if (!cleanName) {
      setEditCatError("Category name is required.");
      return;
    }
    try {
      setIsSubmittingEditCat(true);
      const res = await fetch("/api/admin/menu/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCategory.id,
          name: cleanName,
          description: editingCategory.description || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditCatError(data.error || "Failed to update category.");
        return;
      }
      setEditingCategory(null);
      await fetchData();
      showNotification(`Category "${cleanName}" updated!`);
    } catch (err: any) {
      setEditCatError(err.message || "Network error while updating category.");
    } finally {
      setIsSubmittingEditCat(false);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setItemModalError("");
    if (!newItem.name.trim()) {
      setItemModalError("Please enter dish name.");
      return;
    }
    if (isCreatingCategoryInItemModal && !newCategoryNameInItemModal.trim()) {
      setItemModalError("Please enter the title for the new category.");
      return;
    }
    try {
      setIsSubmittingItem(true);
      const payload = {
        ...newItem,
        name: newItem.name.trim(),
        basePrice: Number(newItem.basePrice) || 0,
        discountedPrice:
          newItem.discountedPrice && Number(newItem.discountedPrice) > 0
            ? Number(newItem.discountedPrice)
            : null,
        prepTimeMinutes: Number(newItem.prepTimeMinutes) || 15,
        newCategoryName: isCreatingCategoryInItemModal ? newCategoryNameInItemModal.trim() : undefined,
        categoryId: isCreatingCategoryInItemModal ? undefined : (newItem.categoryId || categories[0]?.id),
      };

      const res = await fetch("/api/admin/menu/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsItemModalOpen(false);
        setNewItem({
          name: "",
          categoryId: categories[0]?.id || "",
          basePrice: 299,
          discountedPrice: "",
          foodType: "VEG",
          description: "",
          imageUrl: "",
          prepTimeMinutes: 15,
          isSpicy: false,
          isBestseller: false,
          addonGroupIds: [],
        });
        setIsCreatingCategoryInItemModal(false);
        setNewCategoryNameInItemModal("");
        await fetchData();
        showNotification("New food item created successfully!");
      } else {
        const err = await res.json();
        setItemModalError(err.error || "Failed to create food item.");
      }
    } catch (err: any) {
      console.error(err);
      setItemModalError("Network error. Please try again.");
    } finally {
      setIsSubmittingItem(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatModalError("");
    if (!newCat.name.trim()) {
      setCatModalError("Please enter a category title.");
      return;
    }
    try {
      setIsSubmittingCat(true);
      const res = await fetch("/api/admin/menu/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newCat,
          name: newCat.name.trim(),
        }),
      });
      if (res.ok) {
        setIsCatModalOpen(false);
        setNewCat({
          name: "",
          description: "",
          imageUrl: "",
        });
        await fetchData();
        showNotification("Category created successfully!");
      } else {
        const err = await res.json();
        setCatModalError(err.error || "Failed to create category.");
      }
    } catch (err: any) {
      console.error(err);
      setCatModalError("Network error. Please try again.");
    } finally {
      setIsSubmittingCat(false);
    }
  };

  const handleCreateAddonGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddonModalError("");
    if (!newAddonGroup.name.trim()) {
      setAddonModalError("Please enter an add-on group name.");
      return;
    }
    try {
      setIsSubmittingAddon(true);
      const validOptions = newAddonGroup.options
        .filter((o) => o.name.trim().length > 0)
        .map((o) => ({
          name: o.name.trim(),
          price: Number(o.price) || 0,
        }));

      if (validOptions.length === 0) {
        setAddonModalError("Please provide at least 1 choice option.");
        setIsSubmittingAddon(false);
        return;
      }

      const res = await fetch("/api/admin/menu/addons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newAddonGroup,
          name: newAddonGroup.name.trim(),
          minSelect: Number(newAddonGroup.minSelect) || 0,
          maxSelect: Number(newAddonGroup.maxSelect) || 1,
          options: validOptions,
        }),
      });

      if (res.ok) {
        setIsAddonModalOpen(false);
        setNewAddonGroup({
          name: "",
          minSelect: 0,
          maxSelect: 3,
          isRequired: false,
          isMultiple: true,
          options: [
            { name: "", price: 0 },
            { name: "", price: 0 },
          ],
        });
        await fetchData();
        showNotification("Add-on group created successfully!");
      } else {
        const err = await res.json();
        setAddonModalError(err.error || "Failed to create add-on group.");
      }
    } catch (err: any) {
      console.error(err);
      setAddonModalError("Network error. Please try again.");
    } finally {
      setIsSubmittingAddon(false);
    }
  };

  const filteredItems = items.filter((it) => {
    const matchesSearch = it.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "ALL" || it.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {savingMsg && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{savingMsg}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Menu, Pricing & Add-on Management
          </h1>
          <p className="text-xs text-muted">
            Configure food items, set or update base and discount prices, and manage customizable add-on modifiers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/menu/ai-import"
            className="px-3.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold text-xs border border-purple-200 flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>AI Menu Digitizer</span>
          </Link>

          {activeTab === "ITEMS" && (
            <button
              onClick={() => setIsItemModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Food Item</span>
            </button>
          )}

          {activeTab === "CATEGORIES" && (
            <button
              onClick={() => setIsCatModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          )}

          {activeTab === "ADDONS" && (
            <button
              onClick={() => setIsAddonModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Add-on Group</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-borderline text-xs font-semibold">
        <button
          onClick={() => setActiveTab("ITEMS")}
          className={`pb-3 px-2 border-b-2 transition-colors ${
            activeTab === "ITEMS"
              ? "border-brand-600 text-brand-700 font-bold"
              : "border-transparent text-muted hover:text-charcoal"
          }`}
        >
          Menu Items ({items.length})
        </button>
        <button
          onClick={() => setActiveTab("CATEGORIES")}
          className={`pb-3 px-2 border-b-2 transition-colors ${
            activeTab === "CATEGORIES"
              ? "border-brand-600 text-brand-700 font-bold"
              : "border-transparent text-muted hover:text-charcoal"
          }`}
        >
          Categories ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab("ADDONS")}
          className={`pb-3 px-2 border-b-2 transition-colors ${
            activeTab === "ADDONS"
              ? "border-brand-600 text-brand-700 font-bold"
              : "border-transparent text-muted hover:text-charcoal"
          }`}
        >
          Add-on Modifiers & Prices ({addonGroups.length})
        </button>
      </div>

      {/* TAB 1: MENU ITEMS */}
      {activeTab === "ITEMS" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 bg-white p-3 rounded-2xl border border-borderline shadow-xs">
            <div className="relative w-full lg:w-64 shrink-0">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search food items..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-borderline focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="text-[11px] font-semibold text-muted shrink-0">Category:</span>
              <button
                onClick={() => setSelectedCategory("ALL")}
                className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === "ALL"
                    ? "bg-brand-600 text-white font-bold"
                    : "bg-surface text-charcoal hover:bg-slate-200"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-brand-600 text-white font-bold"
                      : "bg-surface text-charcoal hover:bg-slate-200"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Items Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const isQuickEditing = quickEditingItemId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-borderline p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between relative group"
                >
                  <div>
                    {item.imageUrl && (
                      <div className="mb-3 aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-100 border border-borderline">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover object-center"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center p-0.5 ${
                            item.foodType === "NON_VEG"
                              ? "border-red-600 text-red-600"
                              : item.foodType === "VEGAN"
                              ? "border-emerald-700 text-emerald-700"
                              : "border-green-600 text-green-600"
                          }`}
                          title={item.foodType}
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

                        <h3 className="font-bold text-sm text-charcoal leading-snug">
                          {item.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleItemAvailability(item)}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 transition-colors ${
                            item.isAvailable
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {item.isAvailable ? "In Stock" : "Sold Out"}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-muted line-clamp-2 mb-3">
                      {item.description || "Freshly cooked with authentic recipe."}
                    </p>

                    <div className="flex flex-wrap gap-1 mb-3">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-surface border border-borderline text-charcoal font-medium">
                        {item.category?.name}
                      </span>
                      {item.addonGroups?.length > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                          {item.addonGroups.length} Add-on Group{item.addonGroups.length > 1 ? "s" : ""}
                        </span>
                      )}
                      {item.isBestseller && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-gold-100 text-gold-800 font-semibold border border-gold-300">
                          Bestseller
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price Section & Actions */}
                  <div className="pt-3 border-t border-borderline">
                    {isQuickEditing ? (
                      /* Quick Inline Price Editing Form */
                      <div className="p-2.5 rounded-xl bg-brand-50/70 border border-brand-200 space-y-2 animate-in fade-in">
                        <div className="text-[10px] font-bold text-brand-900 uppercase tracking-wider flex items-center justify-between">
                          <span>Set New Price</span>
                          <button
                            onClick={() => setQuickEditingItemId(null)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <label className="text-[9px] font-semibold text-slate-600 block mb-0.5">
                              Base Price (₹)
                            </label>
                            <input
                              type="number"
                              value={quickPriceBase}
                              onChange={(e) => setQuickPriceBase(Number(e.target.value))}
                              className="w-full px-2 py-1 rounded-lg border border-brand-300 bg-white font-mono font-bold text-xs"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] font-semibold text-slate-600 block mb-0.5">
                              Offer Price (₹)
                            </label>
                            <input
                              type="number"
                              placeholder="Optional"
                              value={quickPriceDiscount}
                              onChange={(e) => setQuickPriceDiscount(e.target.value)}
                              className="w-full px-2 py-1 rounded-lg border border-brand-300 bg-white font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5 pt-1">
                          <button
                            onClick={() => setQuickEditingItemId(null)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[10px] font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSaveQuickItemPrice(item.id)}
                            className="px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[10px] font-bold shadow-xs flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>Save Price</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Normal Price Display + Actions */
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            onClick={() => {
                              setQuickEditingItemId(item.id);
                              setQuickPriceBase(Number(item.basePrice));
                              setQuickPriceDiscount(item.discountedPrice ? String(item.discountedPrice) : "");
                            }}
                            className="cursor-pointer group/price flex items-baseline gap-1.5 flex-wrap"
                            title="Click to quickly update price"
                          >
                            <span className="text-base font-black text-brand-700 font-mono group-hover/price:underline">
                              ₹{Number(item.discountedPrice || item.basePrice).toFixed(2)}
                            </span>
                            {item.discountedPrice && (
                              <span className="text-xs text-muted line-through font-mono">
                                ₹{Number(item.basePrice).toFixed(2)}
                              </span>
                            )}
                            <span className="text-[9px] text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded font-bold border border-brand-200 opacity-85 group-hover/price:opacity-100 inline-flex items-center gap-0.5">
                              <Pencil className="w-2.5 h-2.5" /> Edit
                            </span>
                          </div>
                        </div>

                        {/* Card Toolbar: Category Switcher + Edit/Delete */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <select
                            value={item.categoryId || ""}
                            onChange={(e) => handleQuickCategorySwitch(item.id, e.target.value)}
                            title="Switch product category"
                            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-semibold truncate cursor-pointer"
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                setEditingItem({
                                  ...item,
                                  basePrice: Number(item.basePrice),
                                  discountedPrice: item.discountedPrice ? String(item.discountedPrice) : "",
                                  addonGroupIds: item.addonGroups?.map((ag: any) => ag.addonGroupId) || [],
                                });
                              }}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-600 hover:text-brand-700 border border-slate-200 transition-colors"
                              title="Edit full item and price details"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 transition-colors"
                              title="Delete dish"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filteredItems.length === 0 && (
            <div className="p-12 text-center bg-white rounded-2xl border border-borderline">
              <Utensils className="w-8 h-8 text-muted mx-auto mb-2" />
              <p className="text-sm font-semibold text-charcoal">No items match your criteria</p>
              <p className="text-xs text-muted mt-1">Try another category or add a new food item.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {activeTab === "CATEGORIES" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">
              Manage menu categories. Deleting a category moves its items to another category automatically.
            </p>
            <button
              type="button"
              onClick={() => {
                setCatModalError("");
                setIsCatModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl border border-borderline p-4 shadow-sm flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-charcoal">{cat.name}</h3>
                    <p className="text-xs text-muted mt-1">
                      {cat.description || "Custom category for restaurant menu"}
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                      <span className="font-bold text-brand-700">{cat._count?.menuItems || 0}</span> items linked
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditCatError("");
                        setEditingCategory({
                          id: cat.id,
                          name: cat.name,
                          description: cat.description || "",
                        });
                      }}
                      title={`Edit ${cat.name}`}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-600 hover:text-brand-700 border border-slate-200 transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      title={`Delete ${cat.name}`}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ADD-ONS (WITH INLINE OPTION PRICE UPDATING) */}
      {activeTab === "ADDONS" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {addonGroups.map((group) => (
            <div
              key={group.id}
              className="bg-white rounded-2xl border border-borderline p-5 shadow-sm space-y-3.5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-charcoal flex items-center gap-2">
                    <span>{group.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                      {group.isRequired ? "Required" : "Optional"}
                    </span>
                  </h3>
                  <div className="text-[11px] text-muted mt-0.5">
                    Min Select: {group.minSelect} • Max Select: {group.maxSelect} • {group.options?.length || 0} Options
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setEditingAddonGroup({
                        ...group,
                        options: group.options ? JSON.parse(JSON.stringify(group.options)) : [],
                      });
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 border border-slate-200 transition-colors text-xs font-semibold flex items-center gap-1"
                    title="Edit group & manage all option prices"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Group</span>
                  </button>
                  <button
                    onClick={() => handleDeleteAddonGroup(group)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 transition-colors"
                    title="Delete Add-on Group"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Add-on Options with 1-Click Inline Price Editing */}
              <div className="space-y-1.5 pt-2 border-t border-borderline">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1 flex items-center justify-between">
                  <span>Choice Name</span>
                  <span>Extra Price (₹)</span>
                </div>

                {group.options?.map((opt: any) => {
                  const isQuickEditingOpt = quickEditingOptionId === opt.id;
                  return (
                    <div
                      key={opt.id}
                      className="flex items-center justify-between text-xs py-1.5 px-3 rounded-xl bg-surface border border-borderline/60"
                    >
                      <span className="text-charcoal font-semibold">{opt.name}</span>

                      {isQuickEditingOpt ? (
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-mono font-bold text-slate-500">₹</span>
                          <input
                            type="number"
                            value={quickOptionPrice}
                            onChange={(e) => setQuickOptionPrice(Number(e.target.value))}
                            className="w-16 px-1.5 py-0.5 rounded border border-brand-400 bg-white font-mono font-bold text-xs"
                            autoFocus
                          />
                          <button
                            onClick={() => handleSaveQuickOptionPrice(opt.id)}
                            className="p-1 rounded bg-brand-600 text-white hover:bg-brand-700 shadow-2xs"
                            title="Save new price"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setQuickEditingOptionId(null)}
                            className="p-1 rounded bg-slate-200 text-slate-600 hover:bg-slate-300"
                            title="Cancel"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          onClick={() => {
                            setQuickEditingOptionId(opt.id);
                            setQuickOptionPrice(Number(opt.price || 0));
                          }}
                          className="cursor-pointer group/opt flex items-center gap-1.5"
                          title="Click to change add-on price"
                        >
                          <span className="font-extrabold text-brand-700 font-mono group-hover/opt:underline">
                            {Number(opt.price) > 0 ? `+₹${Number(opt.price)}` : "Free (₹0)"}
                          </span>
                          <span className="text-[9px] text-brand-600 bg-brand-50 px-1 py-0.5 rounded font-bold border border-brand-200 opacity-60 group-hover/opt:opacity-100 flex items-center gap-0.5">
                            <Pencil className="w-2 h-2" /> Edit Price
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {addonGroups.length === 0 && (
            <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-borderline">
              <Layers className="w-8 h-8 text-muted mx-auto mb-2" />
              <p className="text-sm font-semibold text-charcoal">No Add-on Groups Defined</p>
              <p className="text-xs text-muted mt-1">Create groups like "Choose Crust", "Extra Toppings", or "Beverage Sizes".</p>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: FULL EDIT MENU ITEM & PRICE */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="font-extrabold text-charcoal text-base">Edit Food Item & Pricing</h3>
                <p className="text-[11px] text-muted">Update dish title, base price, offer discount, and stock</p>
              </div>
              <button
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg bg-slate-100 text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditItem} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold block mb-1 text-charcoal">Dish Name</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-semibold"
                />
              </div>

              {/* Price Fields Highlighted */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-brand-50/60 border border-brand-200">
                <div>
                  <label className="font-extrabold text-brand-900 block mb-1">
                    Base Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={editingItem.basePrice}
                    onChange={(e) => setEditingItem({ ...editingItem, basePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-brand-300 bg-white font-mono font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="font-extrabold text-brand-900 block mb-1">
                    Discounted Price (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="Leave blank for regular price"
                    value={editingItem.discountedPrice || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, discountedPrice: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-brand-300 bg-white font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1 text-charcoal">Category</label>
                  <select
                    value={editingItem.categoryId}
                    onChange={(e) => setEditingItem({ ...editingItem, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1 text-charcoal">Dietary Classification</label>
                  <select
                    value={editingItem.foodType}
                    onChange={(e) => setEditingItem({ ...editingItem, foodType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white text-xs"
                  >
                    <option value="VEG">Vegetarian (Green)</option>
                    <option value="NON_VEG">Non-Vegetarian (Red)</option>
                    <option value="VEGAN">Vegan (Dark Green)</option>
                    <option value="CONTAINS_EGG">Contains Egg</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1 text-charcoal">Description</label>
                <textarea
                  rows={2}
                  value={editingItem.description || ""}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs"
                />
              </div>

              {/* Food Image Upload / URL */}
              <div className="space-y-2">
                <label className="font-bold block text-charcoal">Food Image (Customer Portal Photo)</label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-2 rounded-xl bg-surface hover:bg-slate-200 border border-borderline text-xs font-semibold cursor-pointer flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5 text-brand-600" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressFoodImage(file);
                          setEditingItem({ ...editingItem, imageUrl: dataUrl });
                        } catch (err: any) {
                          alert(err.message || "Failed to load image.");
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste image URL (https://...)"
                    value={editingItem.imageUrl || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl border border-borderline text-xs"
                  />
                  {editingItem.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...editingItem, imageUrl: "" })}
                      className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {editingItem.imageUrl && (
                  <div className="aspect-[16/10] w-full max-w-[260px] rounded-xl overflow-hidden border border-borderline bg-slate-100">
                    <img
                      src={editingItem.imageUrl}
                      alt={editingItem.name}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                )}
              </div>

              {/* Linked Add-on Groups */}
              <div>
                <label className="font-bold block mb-1 text-charcoal">
                  Attach Add-on Groups (Crust, Extra Cheese, etc.)
                </label>
                <div className="space-y-1.5 max-h-32 overflow-y-auto p-2 bg-surface rounded-xl border border-borderline">
                  {addonGroups.map((ag) => {
                    const isChecked = editingItem.addonGroupIds?.includes(ag.id);
                    return (
                      <label key={ag.id} className="flex items-center justify-between text-xs cursor-pointer p-1 rounded hover:bg-white">
                        <span>{ag.name} ({ag.options?.length || 0} options)</span>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const current = editingItem.addonGroupIds || [];
                            const updated = e.target.checked
                              ? [...current, ag.id]
                              : current.filter((id: string) => id !== ag.id);
                            setEditingItem({ ...editingItem, addonGroupIds: updated });
                          }}
                          className="rounded text-brand-600"
                        />
                      </label>
                    );
                  })}
                  {addonGroups.length === 0 && (
                    <p className="text-[11px] text-muted italic">No add-on groups available</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.isAvailable}
                    onChange={(e) => setEditingItem({ ...editingItem, isAvailable: e.target.checked })}
                    className="rounded text-brand-600"
                  />
                  <span className="font-bold">Available in Stock</span>
                </label>

                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.isBestseller}
                    onChange={(e) => setEditingItem({ ...editingItem, isBestseller: e.target.checked })}
                    className="rounded text-brand-600"
                  />
                  <span>Mark Bestseller</span>
                </label>

                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingItem.isSpicy}
                    onChange={(e) => setEditingItem({ ...editingItem, isSpicy: e.target.checked })}
                    className="rounded text-brand-600"
                  />
                  <span>Spicy Dish</span>
                </label>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Update Food Item & Prices</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: FULL EDIT ADD-ON GROUP & OPTION PRICES */}
      {editingAddonGroup && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="font-extrabold text-charcoal text-base">Edit Add-on Group & Modifier Prices</h3>
                <p className="text-[11px] text-muted">Update group rules and customize prices for each choice</p>
              </div>
              <button
                onClick={() => setEditingAddonGroup(null)}
                className="p-1 rounded-lg bg-slate-100 text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditAddonGroup} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="font-bold block mb-1 text-charcoal">Add-on Group Title</label>
                <input
                  type="text"
                  required
                  value={editingAddonGroup.name}
                  onChange={(e) => setEditingAddonGroup({ ...editingAddonGroup, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1 text-charcoal">Min Selection</label>
                  <input
                    type="number"
                    value={editingAddonGroup.minSelect}
                    onChange={(e) => setEditingAddonGroup({ ...editingAddonGroup, minSelect: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-charcoal">Max Selection</label>
                  <input
                    type="number"
                    value={editingAddonGroup.maxSelect}
                    onChange={(e) => setEditingAddonGroup({ ...editingAddonGroup, maxSelect: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                  />
                </div>
              </div>

              {/* Options & Individual Prices */}
              <div className="space-y-2">
                <label className="font-extrabold block text-charcoal">
                  Add-on Choices & Pricing (₹ Extra)
                </label>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {editingAddonGroup.options?.map((opt: any, idx: number) => (
                    <div key={opt.id || idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Option Name (e.g. Extra Mozzarella)"
                        value={opt.name}
                        onChange={(e) => {
                          const updated = [...editingAddonGroup.options];
                          updated[idx].name = e.target.value;
                          setEditingAddonGroup({ ...editingAddonGroup, options: updated });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-borderline text-xs font-medium"
                      />
                      <div className="flex items-center gap-1 w-28">
                        <span className="font-mono text-slate-500 font-bold">₹</span>
                        <input
                          type="number"
                          placeholder="Price"
                          value={opt.price}
                          onChange={(e) => {
                            const updated = [...editingAddonGroup.options];
                            updated[idx].price = Number(e.target.value);
                            setEditingAddonGroup({ ...editingAddonGroup, options: updated });
                          }}
                          className="w-full px-2 py-1.5 rounded-xl border border-brand-300 font-mono font-bold text-xs bg-brand-50/50"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = [...editingAddonGroup.options];
                          updated.splice(idx, 1);
                          setEditingAddonGroup({ ...editingAddonGroup, options: updated });
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Remove choice"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEditingAddonGroup({
                      ...editingAddonGroup,
                      options: [...editingAddonGroup.options, { name: "", price: 0 }],
                    })
                  }
                  className="text-xs text-brand-700 font-bold hover:underline flex items-center gap-1 mt-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Choice Option</span>
                </button>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setEditingAddonGroup(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Group & Option Prices</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Food Item */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="font-bold text-charcoal text-base">Create Menu Item</h3>
                <p className="text-[11px] text-muted">Add a new dish or beverage to your live menu</p>
              </div>
              <button
                onClick={() => setIsItemModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="mt-4 space-y-3.5 text-xs">
              {itemModalError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{itemModalError}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Dish Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Quattro Formaggi Pizza"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline font-medium text-sm focus:border-brand-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Category *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingCategoryInItemModal(!isCreatingCategoryInItemModal);
                      setItemModalError("");
                    }}
                    className="text-brand-600 hover:text-brand-700 text-[11px] font-semibold underline"
                  >
                    {isCreatingCategoryInItemModal ? "← Choose Existing Category" : "+ New Category"}
                  </button>
                </div>
                {isCreatingCategoryInItemModal ? (
                  <input
                    type="text"
                    required
                    placeholder="Enter new category name (e.g. Pasta, Burgers, Shakes)"
                    value={newCategoryNameInItemModal}
                    onChange={(e) => setNewCategoryNameInItemModal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-brand-300 bg-brand-50/20 focus:border-brand-500 focus:outline-none text-xs"
                  />
                ) : (
                  <select
                    value={newItem.categoryId}
                    onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white focus:border-brand-500 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    {categories.length === 0 && (
                      <option value="">Default (Main Menu)</option>
                    )}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Dietary Classification</label>
                  <select
                    value={newItem.foodType}
                    onChange={(e) => setNewItem({ ...newItem, foodType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white focus:border-brand-500 focus:outline-none"
                  >
                    <option value="VEG">Vegetarian (Green)</option>
                    <option value="NON_VEG">Non-Vegetarian (Red)</option>
                    <option value="VEGAN">Vegan (Dark Green)</option>
                    <option value="CONTAINS_EGG">Contains Egg</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Prep Time (Mins)</label>
                  <input
                    type="number"
                    min="1"
                    value={newItem.prepTimeMinutes}
                    onChange={(e) => setNewItem({ ...newItem, prepTimeMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Base Price (₹) *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted font-bold">₹</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="e.g. 299"
                      value={newItem.basePrice}
                      onChange={(e) => setNewItem({ ...newItem, basePrice: Number(e.target.value) })}
                      className="w-full pl-7 pr-3 py-2 rounded-xl border border-borderline font-bold font-mono focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Offer Price (Optional)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted font-bold">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="e.g. 249"
                      value={newItem.discountedPrice}
                      onChange={(e) => setNewItem({ ...newItem, discountedPrice: e.target.value })}
                      className="w-full pl-7 pr-3 py-2 rounded-xl border border-borderline font-mono focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Description</label>
                <textarea
                  rows={2}
                  placeholder="Ingredients, preparation details, allergens..."
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Food Image Upload / URL */}
              <div className="space-y-2">
                <label className="font-semibold block text-slate-700">
                  Food Image (Optional — shown on Customer Portal)
                </label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-2 rounded-xl bg-surface hover:bg-slate-200 border border-borderline text-xs font-semibold cursor-pointer flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5 text-brand-600" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressFoodImage(file);
                          setNewItem({ ...newItem, imageUrl: dataUrl });
                        } catch (err: any) {
                          setItemModalError(err.message || "Failed to load image.");
                        }
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or paste image URL (https://...)"
                    value={newItem.imageUrl}
                    onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl border border-borderline text-xs focus:border-brand-500 focus:outline-none"
                  />
                  {newItem.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setNewItem({ ...newItem, imageUrl: "" })}
                      className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {newItem.imageUrl && (
                  <div className="aspect-[16/10] w-full max-w-[260px] rounded-xl overflow-hidden border border-borderline bg-slate-100">
                    <img
                      src={newItem.imageUrl}
                      alt="Food preview"
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newItem.isBestseller}
                    onChange={(e) => setNewItem({ ...newItem, isBestseller: e.target.checked })}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Mark as Bestseller</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newItem.isSpicy}
                    onChange={(e) => setNewItem({ ...newItem, isSpicy: e.target.checked })}
                    className="rounded text-brand-600 focus:ring-brand-500"
                  />
                  <span>Spicy Dish</span>
                </label>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingItem}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  {isSubmittingItem ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Dish...</span>
                    </>
                  ) : (
                    <span>Save Food Item</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Category */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="font-bold text-charcoal text-base">Edit Category</h3>
                <p className="text-[11px] text-muted">Rename category or update its description</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="text-muted hover:text-charcoal text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEditCategory} className="mt-4 space-y-3.5 text-xs">
              {editCatError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{editCatError}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Category Name *</label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline font-medium text-sm focus:border-brand-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Description</label>
                <textarea
                  rows={2}
                  placeholder="Optional category description..."
                  value={editingCategory.description || ""}
                  onChange={(e) => setEditingCategory({ ...editingCategory, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEditCat}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  {isSubmittingEditCat && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSubmittingEditCat ? "Saving..." : "Save Category"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Category */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline mb-3">
              <h3 className="font-bold text-charcoal text-base">Add Menu Category</h3>
              <button
                onClick={() => setIsCatModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3.5 text-xs">
              {catModalError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{catModalError}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Category Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Handcrafted Pasta, Starters, Cocktails"
                  value={newCat.name}
                  onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-sm font-medium focus:border-brand-500 focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-slate-700">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="Short culinary description for your guests"
                  value={newCat.description}
                  onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCat}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  {isSubmittingCat ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Category</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create Add-on Group */}
      {isAddonModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline mb-3">
              <h3 className="font-bold text-charcoal text-base">New Add-on Modifier Group</h3>
              <button
                onClick={() => setIsAddonModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAddonGroup} className="space-y-3.5 text-xs">
              {addonModalError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{addonModalError}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Group Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Choose Crust, Extra Toppings, Milk Preference"
                  value={newAddonGroup.name}
                  onChange={(e) => setNewAddonGroup({ ...newAddonGroup, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-sm font-medium focus:border-brand-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Min Selection</label>
                  <input
                    type="number"
                    min="0"
                    value={newAddonGroup.minSelect}
                    onChange={(e) =>
                      setNewAddonGroup({ ...newAddonGroup, minSelect: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1 text-slate-700">Max Selection</label>
                  <input
                    type="number"
                    min="1"
                    value={newAddonGroup.maxSelect}
                    onChange={(e) =>
                      setNewAddonGroup({ ...newAddonGroup, maxSelect: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Options & Add-on Prices (₹)</label>
                <div className="space-y-2">
                  {newAddonGroup.options.map((opt, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder={`Option ${idx + 1} (e.g. Extra Cheese)`}
                        value={opt.name}
                        onChange={(e) => {
                          const updated = [...newAddonGroup.options];
                          updated[idx].name = e.target.value;
                          setNewAddonGroup({ ...newAddonGroup, options: updated });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-borderline text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-1.5 text-muted font-bold text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          placeholder="Price"
                          value={opt.price}
                          onChange={(e) => {
                            const updated = [...newAddonGroup.options];
                            updated[idx].price = Number(e.target.value);
                            setNewAddonGroup({ ...newAddonGroup, options: updated });
                          }}
                          className="w-full pl-6 pr-2 py-1.5 rounded-lg border border-borderline font-bold font-mono text-xs focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setNewAddonGroup({
                        ...newAddonGroup,
                        options: [...newAddonGroup.options, { name: "", price: 0 }],
                      })
                    }
                    className="text-[11px] text-brand-700 font-semibold hover:underline flex items-center gap-1 pt-1"
                  >
                    + Add Another Choice
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsAddonModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAddon}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  {isSubmittingAddon ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Group...</span>
                    </>
                  ) : (
                    <span>Save Add-on Group</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
