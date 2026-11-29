"use client";

import { useEffect, useState } from "react";
import {
  Boxes,
  Plus,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  Archive,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Check,
  X,
  Loader2,
  Save,
} from "lucide-react";

export default function InventoryManagementPage() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [adjustModalItem, setAdjustModalItem] = useState<any | null>(null);
  const [editingIngredient, setEditingIngredient] = useState<any | null>(null);

  const [notification, setNotification] = useState("");
  const [addError, setAddError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Ingredient
  const [newIng, setNewIng] = useState({
    name: "",
    unit: "KG",
    currentStock: 10,
    minAlertStock: 5,
    unitCost: 200,
    supplierName: "",
  });

  // Adjust stock
  const [adjustForm, setAdjustForm] = useState({
    adjustQuantity: 5,
    type: "PURCHASE", // PURCHASE, WASTAGE, CORRECTION
    notes: "Restocked from vendor",
  });

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(""), 2500);
  };

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/inventory");
      if (res.ok) {
        const json = await res.json();
        setIngredients(json.ingredients || []);
        setTransactions(json.recentTransactions || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleCreateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    if (!newIng.name.trim()) {
      setAddError("Please enter an ingredient name.");
      return;
    }
    try {
      setIsSubmitting(true);
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newIng,
          name: newIng.name.trim(),
          currentStock: Number(newIng.currentStock) || 0,
          minAlertStock: Number(newIng.minAlertStock) || 5,
          unitCost: Number(newIng.unitCost) || 0,
        }),
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        setNewIng({
          name: "",
          unit: "KG",
          currentStock: 10,
          minAlertStock: 5,
          unitCost: 200,
          supplierName: "",
        });
        await fetchInventory();
        showToast("Raw ingredient added successfully!");
      } else {
        const err = await res.json();
        setAddError(err.error || "Failed to create ingredient.");
      }
    } catch (err: any) {
      console.error(err);
      setAddError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIngredient) return;
    try {
      setIsSubmitting(true);
      const res = await fetch("/api/admin/inventory", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingIngredient.id,
          name: editingIngredient.name.trim(),
          unit: editingIngredient.unit,
          currentStock: Number(editingIngredient.currentStock),
          minAlertStock: Number(editingIngredient.minAlertStock),
          unitCost: Number(editingIngredient.unitCost),
          supplierName: editingIngredient.supplierName,
        }),
      });

      if (res.ok) {
        setEditingIngredient(null);
        await fetchInventory();
        showToast("Ingredient details updated!");
      } else {
        const err = await res.json();
        alert(err.error || "Update failed.");
      }
    } catch (e) {
      console.error(e);
      alert("Error updating ingredient.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteIngredient = async (ing: any) => {
    if (!confirm(`Are you sure you want to remove "${ing.name}" from inventory?`)) return;
    try {
      const res = await fetch(`/api/admin/inventory?id=${ing.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchInventory();
        showToast(`Ingredient "${ing.name}" deleted.`);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete.");
      }
    } catch (e) {
      console.error(e);
      alert("Network error.");
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalItem) return;
    try {
      setIsSubmitting(true);
      const qtyMultiplier =
        adjustForm.type === "WASTAGE"
          ? -Math.abs(adjustForm.adjustQuantity)
          : Math.abs(adjustForm.adjustQuantity);

      const res = await fetch("/api/admin/inventory", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: adjustModalItem.id,
          adjustQuantity: qtyMultiplier,
          type: adjustForm.type,
          notes: adjustForm.notes,
        }),
      });

      if (res.ok) {
        setAdjustModalItem(null);
        await fetchInventory();
        showToast(`Stock updated for ${adjustModalItem.name}!`);
      } else {
        const err = await res.json();
        alert(err.error || "Stock adjustment failed.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Inventory & Ingredient Costing
          </h1>
          <p className="text-xs text-muted">
            Track raw ingredients, recipe consumption, low-stock threshold alerts, and supplier purchases.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchInventory}
            className="p-2 rounded-xl bg-white border border-borderline hover:bg-surface text-charcoal shadow-2xs"
            title="Refresh Inventory"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setIsAddModalOpen(true);
              setAddError("");
            }}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Raw Ingredient</span>
          </button>
        </div>
      </div>

      {/* Ingredients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ingredients.map((ing) => {
          const isLowStock = Number(ing.currentStock) <= Number(ing.minAlertStock);

          return (
            <div
              key={ing.id}
              className={`p-5 rounded-2xl border-2 bg-white shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between ${
                isLowStock ? "border-amber-300 bg-amber-50/20" : "border-borderline"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-charcoal">{ing.name}</h3>
                    <p className="text-[11px] text-muted">
                      Vendor: {ing.supplierName || "Standard Wholesale"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditingIngredient(ing)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 text-slate-600 hover:text-brand-700 border border-slate-200"
                      title="Edit ingredient"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteIngredient(ing)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200"
                      title="Delete ingredient"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isLowStock && (
                  <div className="mb-3 px-2 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Low Stock Alert! Below {Number(ing.minAlertStock)} {ing.unit}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 my-3 p-3 bg-surface rounded-xl text-xs">
                  <div>
                    <span className="text-[10px] text-muted block">Current In Stock:</span>
                    <span className="font-extrabold text-charcoal text-sm font-mono">
                      {Number(ing.currentStock)} {ing.unit}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">Cost / Unit:</span>
                    <span className="font-bold text-brand-700 text-sm font-mono">
                      ₹{Number(ing.unitCost).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-borderline flex items-center justify-between">
                <span className="text-[10px] text-muted font-medium">
                  {ing.recipeItems?.length || 0} recipes linked
                </span>
                <button
                  onClick={() => setAdjustModalItem(ing)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold flex items-center gap-1 shadow-2xs transition-colors"
                >
                  <span>Adjust Stock</span>
                </button>
              </div>
            </div>
          );
        })}

        {ingredients.length === 0 && (
          <div className="col-span-full p-12 text-center bg-white rounded-2xl border border-borderline">
            <Boxes className="w-8 h-8 text-muted mx-auto mb-2" />
            <p className="text-sm font-semibold text-charcoal">No raw ingredients tracked yet</p>
            <p className="text-xs text-muted mt-1">Add flour, tomatoes, cheese, oils, or spices to track automated consumption.</p>
          </div>
        )}
      </div>

      {/* MODAL 1: ADD RAW INGREDIENT */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <h3 className="font-bold text-charcoal text-base">Add Raw Ingredient</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            {addError && (
              <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleCreateIngredient} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold block mb-1 text-charcoal">
                  Ingredient Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Type name here (e.g. San Marzano Tomatoes, Olive Oil)"
                  value={newIng.name}
                  onChange={(e) => {
                    setNewIng({ ...newIng, name: e.target.value });
                    setAddError("");
                  }}
                  className="w-full px-3 py-2 rounded-xl border-2 border-slate-300 focus:border-brand-500 focus:outline-none font-semibold text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold block mb-1">Unit of Measure</label>
                  <select
                    value={newIng.unit}
                    onChange={(e) => setNewIng({ ...newIng, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white"
                  >
                    <option value="KG">Kilogram (KG)</option>
                    <option value="GRAM">Gram (g)</option>
                    <option value="LITER">Liter (L)</option>
                    <option value="ML">Milliliter (ml)</option>
                    <option value="PIECE">Pieces / Units</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Current Stock</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={newIng.currentStock}
                    onChange={(e) => setNewIng({ ...newIng, currentStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-bold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold block mb-1">Low-Stock Alert Level</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={newIng.minAlertStock}
                    onChange={(e) => setNewIng({ ...newIng, minAlertStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Cost per Unit (₹)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={newIng.unitCost}
                    onChange={(e) => setNewIng({ ...newIng, unitCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-bold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Supplier / Vendor Name</label>
                <input
                  type="text"
                  placeholder="Vendor / Distributor Company"
                  value={newIng.supplierName}
                  onChange={(e) => setNewIng({ ...newIng, supplierName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Ingredient</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT INGREDIENT */}
      {editingIngredient && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <h3 className="font-bold text-charcoal text-base">Edit Ingredient</h3>
              <button
                onClick={() => setEditingIngredient(null)}
                className="text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateIngredient} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold block mb-1 text-charcoal">Ingredient Name</label>
                <input
                  type="text"
                  required
                  value={editingIngredient.name}
                  onChange={(e) => setEditingIngredient({ ...editingIngredient, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline font-semibold text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold block mb-1">Unit of Measure</label>
                  <select
                    value={editingIngredient.unit}
                    onChange={(e) => setEditingIngredient({ ...editingIngredient, unit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline bg-white"
                  >
                    <option value="KG">Kilogram (KG)</option>
                    <option value="GRAM">Gram (g)</option>
                    <option value="LITER">Liter (L)</option>
                    <option value="ML">Milliliter (ml)</option>
                    <option value="PIECE">Pieces / Units</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Current Stock</label>
                  <input
                    type="number"
                    required
                    step="any"
                    value={editingIngredient.currentStock}
                    onChange={(e) => setEditingIngredient({ ...editingIngredient, currentStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-bold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-semibold block mb-1">Alert Level</label>
                  <input
                    type="number"
                    required
                    step="any"
                    value={editingIngredient.minAlertStock}
                    onChange={(e) => setEditingIngredient({ ...editingIngredient, minAlertStock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Cost per Unit (₹)</label>
                  <input
                    type="number"
                    required
                    step="any"
                    value={editingIngredient.unitCost}
                    onChange={(e) => setEditingIngredient({ ...editingIngredient, unitCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-bold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Supplier Name</label>
                <input
                  type="text"
                  value={editingIngredient.supplierName || ""}
                  onChange={(e) => setEditingIngredient({ ...editingIngredient, supplierName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setEditingIngredient(null)}
                  className="px-4 py-2 rounded-xl bg-surface text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADJUST STOCK */}
      {adjustModalItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <h3 className="font-bold text-charcoal text-base mb-1">
              Adjust Stock: {adjustModalItem.name}
            </h3>
            <p className="text-xs text-muted mb-4">
              Current Stock: <strong className="text-slate-900">{Number(adjustModalItem.currentStock)} {adjustModalItem.unit}</strong>
            </p>

            <form onSubmit={handleAdjustStock} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold block mb-1">Transaction Type</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline bg-white font-medium"
                >
                  <option value="PURCHASE">Vendor Purchase (Add Stock +)</option>
                  <option value="CORRECTION">Manual Inventory Correction (+)</option>
                  <option value="WASTAGE">Kitchen Spoilage / Wastage (-)</option>
                </select>
              </div>

              <div>
                <label className="font-semibold block mb-1">
                  Quantity ({adjustModalItem.unit})
                </label>
                <input
                  type="number"
                  required
                  min="0.1"
                  step="any"
                  value={adjustForm.adjustQuantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, adjustQuantity: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline font-bold font-mono"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Audit Notes</label>
                <input
                  type="text"
                  placeholder="e.g. Weekly wholesale delivery invoice #4412"
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm({ ...adjustForm, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setAdjustModalItem(null)}
                  className="px-4 py-2 rounded-xl bg-surface text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Apply Stock Change</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
