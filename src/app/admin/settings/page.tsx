"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  Sparkles,
  ExternalLink,
  QrCode,
  Image as ImageIcon,
  Eye,
  UtensilsCrossed,
  X,
  Smartphone,
} from "lucide-react";

const LOGO_PRESETS = [
  {
    label: "☕ Artisan Cafe",
    url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=160&auto=format&fit=crop&q=80",
  },
  {
    label: "🍕 Italian Bistro",
    url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=160&auto=format&fit=crop&q=80",
  },
  {
    label: "🍛 Heritage Dining",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=160&auto=format&fit=crop&q=80",
  },
  {
    label: "🍔 Burger & Bar",
    url: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=160&auto=format&fit=crop&q=80",
  },
];

const COVER_PRESETS = [
  {
    label: "🍕 Wood-Fired Oven",
    url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1200&auto=format&fit=crop",
  },
  {
    label: "☕ Specialty Coffee Bar",
    url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&auto=format&fit=crop",
  },
  {
    label: "🍷 Luxury Bistro Table",
    url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop",
  },
];

export default function RestaurantSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [restaurantSlug, setRestaurantSlug] = useState("bella-italia");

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
          if (r.slug) setRestaurantSlug(r.slug);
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
        {/* Section 1: Brand, Logo & Customer Presence */}
        <section className="bg-white rounded-3xl border border-borderline p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-borderline gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-charcoal">
                  Restaurant / Cafe Identity, Logo & Story
                </h2>
                <p className="text-xs text-muted">
                  Changes save instantly across Customer Digital Menu, Cloud POS, KDS & Table QR Standees.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/r/${restaurantSlug}/menu`}
                target="_blank"
                className="px-3 py-1.5 rounded-xl bg-surface hover:bg-slate-100 text-charcoal border border-borderline text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-brand-600" />
                <span>Test Live Menu</span>
                <ExternalLink className="w-3 h-3 text-muted" />
              </Link>

              <Link
                href="/admin/qr"
                className="px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5 text-brand-600" />
                <span>Open QR Studio</span>
                <ExternalLink className="w-3 h-3 text-brand-700" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Fields: Left Column */}
            <div className="lg:col-span-7 space-y-4 text-xs">
              {/* Restaurant / Cafe Name */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-charcoal text-xs">
                    Restaurant / Cafe Name *
                  </label>
                  <span className="text-[10px] text-brand-700 font-semibold bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200">
                    Auto-syncs to POS & Receipts
                  </span>
                </div>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bella Italia Ristorante or Roast & Brew Cafe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderline text-sm font-semibold text-charcoal focus:border-brand-500 focus:outline-none bg-white"
                />
              </div>

              {/* Tagline */}
              <div>
                <label className="font-bold text-charcoal block mb-1">
                  Tagline / Cuisine Specialty
                </label>
                <input
                  type="text"
                  placeholder="e.g. Artisanal Sourdough Pizza & Handcrafted Brews"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderline text-xs text-charcoal focus:border-brand-500 focus:outline-none bg-white"
                />
              </div>

              {/* Description / Story */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-charcoal">
                    About Cafe / Culinary Story (Description)
                  </label>
                  <span className="text-[10px] text-muted">
                    Displayed on Customer Menu & Website
                  </span>
                </div>
                <textarea
                  rows={3}
                  placeholder="Describe your kitchen craft, ingredients, specialty beans, or dining atmosphere..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-borderline text-xs text-charcoal focus:border-brand-500 focus:outline-none bg-white leading-relaxed"
                />
              </div>

              {/* Logo Manager */}
              <div className="p-4 rounded-2xl bg-surface border border-borderline space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-brand-600" />
                    <span className="font-bold text-charcoal text-xs">
                      Restaurant / Cafe Logo
                    </span>
                  </div>
                  {form.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, logoUrl: "" })}
                      className="text-[11px] text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>Remove Logo</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {/* Avatar Preview */}
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-white flex items-center justify-center shrink-0">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt="Logo Preview"
                        className="w-full h-full object-cover"
                        onError={() => setForm({ ...form, logoUrl: "" })}
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white font-extrabold text-lg"
                        style={{ backgroundColor: form.primaryColor }}
                      >
                        {form.name?.charAt(0) || "R"}
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <input
                      type="url"
                      placeholder="Paste logo image URL (https://...)"
                      value={form.logoUrl}
                      onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-mono bg-white focus:border-brand-500 focus:outline-none"
                    />
                    <p className="text-[10px] text-muted mt-1">
                      PNG or JPG with transparent or solid background (recommended: 200x200px).
                    </p>
                  </div>
                </div>

                {/* 1-Click Logo Presets */}
                <div>
                  <span className="text-[10px] font-bold text-muted block mb-1.5 uppercase tracking-wider">
                    Quick 1-Click Test Presets:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {LOGO_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setForm({ ...form, logoUrl: preset.url })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                          form.logoUrl === preset.url
                            ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                            : "bg-white text-charcoal border-borderline hover:bg-slate-50"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cover Banner Manager */}
              <div className="p-4 rounded-2xl bg-surface border border-borderline space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-charcoal text-xs">
                      Cover Hero Image (Website & Banner)
                    </span>
                  </div>
                  {form.coverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, coverImageUrl: "" })}
                      className="text-[11px] text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>Remove Banner</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-20 h-12 rounded-xl overflow-hidden border border-borderline shadow-xs bg-slate-100 shrink-0">
                    {form.coverImageUrl ? (
                      <img
                        src={form.coverImageUrl}
                        alt="Cover Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-muted">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="url"
                      placeholder="Paste cover banner URL (https://...)"
                      value={form.coverImageUrl}
                      onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-mono bg-white focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COVER_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setForm({ ...form, coverImageUrl: preset.url })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        form.coverImageUrl === preset.url
                          ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                          : "bg-white text-charcoal border-borderline hover:bg-slate-50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand Colors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-charcoal block mb-1">Primary Color</label>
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
                      className="w-full px-3 py-2 rounded-xl border border-borderline font-mono uppercase text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-charcoal block mb-1">Secondary Color</label>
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
                      className="w-full px-3 py-2 rounded-xl border border-borderline font-mono uppercase text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Live Instant Preview Card: Right Column */}
            <div className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-brand-600" />
                  Live Real-Time Sync Preview
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Instant Feedback
                </span>
              </div>

              {/* Preview 1: Customer Digital Menu Header */}
              <div className="rounded-2xl border border-borderline bg-white shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-3 py-1.5 text-[10px] font-bold flex items-center justify-between">
                  <span>📱 Customer Digital Menu Header</span>
                  <span className="text-slate-400">/r/{restaurantSlug}/menu</span>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl overflow-hidden border border-borderline shadow-xs bg-slate-100 flex items-center justify-center shrink-0">
                      {form.logoUrl ? (
                        <img
                          src={form.logoUrl}
                          alt="Logo Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-white font-extrabold text-base"
                          style={{ backgroundColor: form.primaryColor }}
                        >
                          {form.name?.charAt(0) || "R"}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-sm text-charcoal truncate">
                          {form.name || "Your Restaurant Name"}
                        </span>
                        <span className="text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded border border-emerald-200 shrink-0">
                          Open Now
                        </span>
                      </div>
                      <p className="text-[11px] text-muted truncate">
                        {form.tagline || "Artisanal Kitchen & Specialty Menu"}
                      </p>
                    </div>
                  </div>

                  {/* Description Preview on Menu */}
                  {form.description && (
                    <div className="p-2.5 rounded-xl bg-surface border border-borderline text-[11px] text-slate-600 leading-snug">
                      <span className="font-bold text-charcoal mr-1">About {form.name || "Us"}:</span>
                      <span>{form.description}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview 2: Table QR Standee Tent Card */}
              <div className="rounded-2xl border border-borderline bg-white shadow-sm overflow-hidden">
                <div className="bg-slate-900 text-white px-3 py-1.5 text-[10px] font-bold flex items-center justify-between">
                  <span>🪧 Table QR Standee (Tent Card)</span>
                  <span className="text-slate-400">admin/qr</span>
                </div>

                <div className="p-4">
                  <div
                    className="rounded-2xl p-4 text-center border shadow-xs"
                    style={{ borderColor: form.primaryColor }}
                  >
                    <div
                      className="w-10 h-10 mx-auto rounded-xl overflow-hidden shadow-xs border flex items-center justify-center mb-2"
                      style={{ backgroundColor: form.primaryColor }}
                    >
                      {form.logoUrl ? (
                        <img
                          src={form.logoUrl}
                          alt="Logo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-base font-black">
                          {form.name?.charAt(0) || "🍽️"}
                        </span>
                      )}
                    </div>

                    <h3 className="font-black text-xs uppercase tracking-tight text-charcoal">
                      {form.name || "YOUR RESTAURANT NAME"}
                    </h3>
                    <p className="text-[9px] uppercase tracking-wider text-muted mt-0.5">
                      {form.tagline || "SCAN FOR MENU & INSTANT BILLING"}
                    </p>

                    <div className="my-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-black text-charcoal">
                      <span>TABLE 01</span>
                    </div>

                    <div className="w-20 h-20 mx-auto rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center">
                      <QrCode className="w-12 h-12 text-slate-700" />
                    </div>

                    <p className="text-[9px] text-muted mt-2 font-medium">
                      Point camera to open digital contactless menu
                    </p>
                  </div>
                </div>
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
