import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Sparkles,
  Building2,
  ChefHat,
  MonitorDot,
  QrCode,
  ArrowRight,
  CheckCircle2,
  Zap,
  Globe2,
  Cpu,
  Layers,
  Receipt,
  Clock,
  Smartphone,
  TrendingUp,
  ShieldCheck,
  Flame,
  Printer,
  ChevronRight,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-brand-500 selection:text-white">
      <Navbar />

      {/* Hero Section with Luxury Restaurant Background & Ambient Glow */}
      <section className="relative overflow-hidden pt-16 pb-24 md:pt-24 md:pb-32 border-b border-slate-800/80">
        {/* Ambient Culinary Background Image with Gradient Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity scale-105 pointer-events-none transition-transform duration-1000"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2400&q=80')`,
          }}
        />
        {/* Soft Radial Gradient Glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-brand-500/20 via-emerald-500/10 to-transparent blur-3xl pointer-events-none -z-0" />
        <div className="absolute -top-24 left-1/4 w-[400px] h-[300px] bg-amber-500/15 blur-[120px] pointer-events-none -z-0" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
          <div className="text-center max-w-3xl mx-auto">
            {/* Top Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-emerald-400 text-xs font-semibold mb-8 shadow-lg shadow-emerald-950/40 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-300 font-normal">Next-Gen SaaS •</span>
              <span className="font-bold tracking-wide">Multi-Tenant Restaurant OS</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.1]">
              The Operating System for Modern{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                Restaurants & Chains
              </span>
            </h1>

            {/* Subcopy */}
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto font-normal">
              A high-performance hospitality cloud powering contactless table QR ordering, lightning-fast POS register billing, multi-station Kitchen Displays, and real-time live synchronization on Neon Cloud Postgres.
            </p>

            {/* Action CTA Buttons */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/login"
                className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-emerald-600 to-teal-600 hover:from-brand-500 hover:to-teal-500 text-white font-bold text-sm shadow-xl shadow-brand-600/30 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>Launch Interactive Demos</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/r/bella-italia/menu?table=table-01"
                className="px-6 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 font-bold text-sm border border-slate-700/90 backdrop-blur-md flex items-center gap-2.5 transition-all hover:border-purple-500/60 shadow-lg hover:scale-[1.02]"
              >
                <QrCode className="w-4 h-4 text-purple-400" />
                <span>Scan Live Table QR Menu</span>
              </Link>
              <Link
                href="/pos"
                className="px-5 py-3.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 text-slate-300 hover:text-white font-semibold text-sm border border-slate-800 transition-all hidden sm:flex items-center gap-2"
              >
                <MonitorDot className="w-4 h-4 text-blue-400" />
                <span>Open Cloud POS</span>
              </Link>
            </div>
          </div>

          {/* 4 Core Environment Interactive Module Cards */}
          <div className="mt-16 sm:mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* 1. Restaurant Admin Portal */}
            <Link
              href="/admin"
              className="group relative p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-blue-950/40 backdrop-blur-md flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-950/80 text-blue-400 border border-blue-800/80 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-md">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="inline-block text-[10px] uppercase font-bold tracking-wider text-blue-400 bg-blue-950/90 px-2 py-0.5 rounded-full border border-blue-800/70 mb-2">
                  Management
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">Restaurant Admin</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Real-time revenue KPIs, menu & add-on pricing, table floor plan, operating hours & stock.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-blue-400 group-hover:translate-x-0.5 transition-transform">
                <span>Enter Admin Panel</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>

            {/* 2. Cloud POS Billing Terminal */}
            <Link
              href="/pos"
              className="group relative p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-950/40 backdrop-blur-md flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-md">
                  <MonitorDot className="w-6 h-6" />
                </div>
                <div className="inline-block text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-950/90 px-2 py-0.5 rounded-full border border-emerald-800/70 mb-2">
                  Counter Billing
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">Cloud POS Terminal</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Fast counter billing, split checks, cash/UPI settle, and 58mm/80mm thermal receipt printing.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                <span>Open POS Terminal</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>

            {/* 3. Kitchen Display System (KDS) */}
            <Link
              href="/kitchen"
              className="group relative p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-orange-500/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-orange-950/40 backdrop-blur-md flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl group-hover:bg-orange-500/20 transition-all" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-orange-950/80 text-orange-400 border border-orange-800/80 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-md">
                  <ChefHat className="w-6 h-6" />
                </div>
                <div className="inline-block text-[10px] uppercase font-bold tracking-wider text-orange-400 bg-orange-950/90 px-2 py-0.5 rounded-full border border-orange-800/70 mb-2">
                  Kitchen Prep
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">Kitchen Display (KDS)</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Real-time station order queue (Pizza, Pasta, Bar), overdue timers, and chef prep actions.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-orange-400 group-hover:translate-x-0.5 transition-transform">
                <span>Open Kitchen KDS</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>

            {/* 4. Customer Digital QR Dine-in */}
            <Link
              href="/r/bella-italia/menu?table=table-01"
              className="group relative p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-950/40 backdrop-blur-md flex flex-col justify-between overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all" />
              <div>
                <div className="w-12 h-12 rounded-2xl bg-purple-950/80 text-purple-400 border border-purple-800/80 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-md">
                  <QrCode className="w-6 h-6" />
                </div>
                <div className="inline-block text-[10px] uppercase font-bold tracking-wider text-purple-400 bg-purple-950/90 px-2 py-0.5 rounded-full border border-purple-800/70 mb-2">
                  Contactless
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">Customer QR Portal</h3>
                <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                  Zero app download. Auto table recognition, item customizations, checkout & live tracking.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-purple-400 group-hover:translate-x-0.5 transition-transform">
                <span>Scan Live Table Menu</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Operational Highlights / Live Metrics Bar */}
      <section className="py-12 bg-slate-900/60 border-b border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/70 text-center">
              <div className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono">&lt; 200ms</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Live Ticket Routing to KDS</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/70 text-center">
              <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono">100%</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Indian GST Fiscal Tax Ready</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/70 text-center">
              <div className="text-2xl sm:text-3xl font-black text-purple-400 font-mono">0 sec</div>
              <div className="text-xs text-slate-400 font-medium mt-1">App-Free Camera Scan Dine-in</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/70 text-center">
              <div className="text-2xl sm:text-3xl font-black text-blue-400 font-mono">99.99%</div>
              <div className="text-xs text-slate-400 font-medium mt-1">Neon Cloud Postgres Uptime</div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive: AI Digitizer, GST & Multi-Tenant Highlights */}
      <section className="py-20 bg-slate-950 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Engineered with Enterprise Precision
            </h2>
            <p className="mt-3 text-slate-400 text-sm sm:text-base leading-relaxed">
              Every module is connected to live PostgreSQL tables with strict tenant isolation, real GST fiscal calculations, and zero mock data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-brand-950/80 text-brand-400 border border-brand-800/80 flex items-center justify-center mb-5 shadow-sm">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">AI Menu Digitization Engine</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
                Upload physical menu photos, PDFs, or scanned cards. The engine extracts multilingual items (English, Hindi, Punjabi), detects categories, prices, and dietary tags.
              </p>
              <div className="mt-5">
                <Link
                  href="/admin/menu/ai-import"
                  className="text-xs font-bold text-brand-400 hover:text-brand-300 inline-flex items-center gap-1.5"
                >
                  <span>Try AI Digitizer Tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-purple-950/80 text-purple-400 border border-purple-800/80 flex items-center justify-center mb-5 shadow-sm">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Standee QR Studio & Wi-Fi</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
                Generate high-resolution acrylic QR standees with appetizing hook badges, custom cafe logo, live guest Wi-Fi details, and print ready 4x6&quot; tent card layouts.
              </p>
              <div className="mt-5">
                <Link
                  href="/admin/qr"
                  className="text-xs font-bold text-purple-400 hover:text-purple-300 inline-flex items-center gap-1.5"
                >
                  <span>Open Standee Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="p-7 rounded-3xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 transition-colors">
              <div className="w-12 h-12 rounded-2xl bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 flex items-center justify-center mb-5 shadow-sm">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">GST Billing & Thermal Receipts</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed">
                Compliant with Indian CGST (2.5%) & SGST (2.5%) fiscal regulations. One-click thermal ESC/POS receipt generation supporting both 58mm and 80mm format rolls.
              </p>
              <div className="mt-5">
                <Link
                  href="/pos"
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5"
                >
                  <span>Test POS Bill Generator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-950 py-10 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-sm text-white">
              Restaurant<span className="text-emerald-400">OS</span>
            </span>
            <span className="text-slate-600">•</span>
            <span>Commercial-Grade Restaurant Management SaaS</span>
          </div>
          <div className="flex items-center gap-5 font-semibold text-slate-300">
            <Link href="/login" className="hover:text-emerald-400 transition-colors">Demo Credentials</Link>
            <Link href="/admin" className="hover:text-blue-400 transition-colors">Restaurant Admin</Link>
            <Link href="/kitchen" className="hover:text-orange-400 transition-colors">KDS</Link>
            <Link href="/pos" className="hover:text-emerald-400 transition-colors">POS Terminal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
