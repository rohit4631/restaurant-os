"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  Building2,
  Receipt,
  Palette,
  CreditCard,
  Save,
  CheckCircle2,
  Loader2,
  Clock,
} from "lucide-react";

export default function RestaurantSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    description: "",
    logoUrl: "",
    coverImageUrl: "",
    primaryColor: "#167C5A",
    secondaryColor: "#D6A85F",
    // GST & Invoicing
    isGstEnabled: true,
    cgstRate: 2.5,
    sgstRate: 2.5,
    gstNumber: "",
    invoicePrefix: "INV",
    receiptSize: "80mm",
    invoiceFooterNote: "",
    // Operating Schedule
    openingTime: "11:00",
    closingTime: "23:30",
    // Ordering rules
    autoAcceptOrders: false,
    qrOrderingEnabled: true,
    isKdsEnabled: true,
    cashEnabled: true,
    upiEnabled: true,
    cardEnabled: true,
    onlineEnabled: true,
    upiQrVpa: "",
  });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          const r = data.restaurant || {};
          const s = data.settings || {};
          const firstBranch = r.branches?.[0] || {};
          setForm({
            name: r.name || "",
            tagline: r.tagline || "",
            description: r.description || "",
            logoUrl: r.logoUrl || "",
            coverImageUrl: r.coverImageUrl || "",
            primaryColor: r.primaryColor || "#167C5A",
            secondaryColor: r.secondaryColor || "#D6A85F",
            openingTime: data.openingTime || firstBranch.openingTime || "11:00",
            closingTime: data.closingTime || firstBranch.closingTime || "23:30",
            isGstEnabled: s.isGstEnabled ?? true,
            cgstRate: Number(s.cgstRate ?? 2.5),
            sgstRate: Number(s.sgstRate ?? 2.5),
            gstNumber: s.gstNumber || "",
            invoicePrefix: s.invoicePrefix || "INV",
            receiptSize: s.receiptSize || "80mm",
            invoiceFooterNote: s.invoiceFooterNote || "",
            autoAcceptOrders: s.autoAcceptOrders ?? false,
            qrOrderingEnabled: s.qrOrderingEnabled ?? true,
            isKdsEnabled: s.isKdsEnabled ?? true,
            cashEnabled: s.cashEnabled ?? true,
            upiEnabled: s.upiEnabled ?? true,
            cardEnabled: s.cardEnabled ?? true,
            onlineEnabled: s.onlineEnabled ?? true,
            upiQrVpa: s.upiQrVpa || "",
          });
        }
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Restaurant Branding & System Settings
          </h1>
          <p className="text-xs text-muted">
            Configure GST fiscal compliance, thermal receipt printer widths, brand colors, and CMS content.
          </p>
        </div>

        {savedSuccess && (
          <div className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings Saved!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Brand & CMS */}
        <section className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-borderline pb-3">
            <Palette className="w-4 h-4 text-brand-600" />
            <h2 className="text-sm font-bold text-charcoal">Branding & Customer Website CMS</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Restaurant Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline"
              />
            </div>

            <div className="md:col-span-2">
              <label className="font-semibold block mb-1">About / Culinary Story</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Primary Brand Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-9 h-9 rounded-lg border border-borderline p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.primaryColor}
                  onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                  className="w-28 px-3 py-2 rounded-xl border border-borderline font-mono"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1">Secondary Brand Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.secondaryColor}
                  onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                  className="w-9 h-9 rounded-lg border border-borderline p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.secondaryColor}
                  onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                  className="w-28 px-3 py-2 rounded-xl border border-borderline font-mono"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section: Cafe / Restaurant Operating Hours */}
        <section className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-borderline pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-600" />
              <h2 className="text-sm font-bold text-charcoal">Cafe / Restaurant Operating Hours</h2>
            </div>
            <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full border border-brand-200">
              Synced across Customer Menu, POS & KDS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Daily Opening Time *</label>
              <input
                type="time"
                required
                value={form.openingTime}
                onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline text-sm font-mono focus:border-brand-500 focus:outline-none bg-white"
              />
              <p className="text-[10px] text-muted mt-1">e.g. 11:00 AM (When your kitchen accepts orders)</p>
            </div>

            <div>
              <label className="font-semibold block mb-1">Daily Closing Time *</label>
              <input
                type="time"
                required
                value={form.closingTime}
                onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline text-sm font-mono focus:border-brand-500 focus:outline-none bg-white"
              />
              <p className="text-[10px] text-muted mt-1">e.g. 23:30 (11:30 PM closing & last call)</p>
            </div>
          </div>

          <div className="p-3 bg-surface rounded-xl border border-borderline flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-base">🕒</span>
              <div>
                <span className="font-bold text-charcoal">Active Operating Schedule: </span>
                <span className="text-brand-700 font-extrabold font-mono text-sm ml-1">
                  {form.openingTime} – {form.closingTime}
                </span>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              🟢 Live Schedule Active
            </span>
          </div>
        </section>

        {/* Section 2: Invoicing & GST Tax */}
        <section className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-borderline pb-3">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-charcoal">GST Tax & Thermal Invoicing</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">GSTIN Number</label>
              <input
                type="text"
                placeholder="29AABCU9603R1ZM"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline font-mono uppercase"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">CGST Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.cgstRate}
                onChange={(e) => setForm({ ...form, cgstRate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">SGST Rate (%)</label>
              <input
                type="number"
                step="0.1"
                value={form.sgstRate}
                onChange={(e) => setForm({ ...form, sgstRate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline font-mono uppercase"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">Thermal Receipt Format</label>
              <select
                value={form.receiptSize}
                onChange={(e) => setForm({ ...form, receiptSize: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline bg-white"
              >
                <option value="80mm">80mm Wide Roll (Standard)</option>
                <option value="58mm">58mm Compact Roll</option>
              </select>
            </div>

            <div>
              <label className="font-semibold block mb-1">UPI VPA Handle</label>
              <input
                type="text"
                placeholder="merchant@icici"
                value={form.upiQrVpa}
                onChange={(e) => setForm({ ...form, upiQrVpa: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
              />
            </div>
          </div>
        </section>

        {/* Section 3: Operations & Auto-Accept */}
        <section className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-borderline pb-3">
            <Building2 className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-charcoal">Operations & Ordering Rules</h2>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoAcceptOrders}
                onChange={(e) => setForm({ ...form, autoAcceptOrders: e.target.checked })}
                className="rounded text-brand-600"
              />
              <span className="font-semibold text-charcoal">
                Auto-Accept Online & QR Orders (Skips manual Cashier confirmation)
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.qrOrderingEnabled}
                onChange={(e) => setForm({ ...form, qrOrderingEnabled: e.target.checked })}
                className="rounded text-brand-600"
              />
              <span className="font-semibold text-charcoal">
                Enable Table QR Digital Ordering
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isKdsEnabled}
                onChange={(e) => {
                  setForm({ ...form, isKdsEnabled: e.target.checked });
                  localStorage.setItem("kds_active", String(e.target.checked));
                }}
                className="rounded text-brand-600"
              />
              <span className="font-semibold text-charcoal">
                Kitchen Display System (KDS) Module Enabled (Turn OFF if cafe cashier cooks directly)
              </span>
            </label>
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-md shadow-brand-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving Changes..." : "Save Restaurant Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
