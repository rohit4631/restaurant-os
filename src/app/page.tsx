import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Sparkles,
  ShieldCheck,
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
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 bg-gradient-to-b from-surface via-white to-white border-b border-borderline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            {/* Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold mb-6 shadow-sm">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>Next-Gen Multi-Tenant Restaurant SaaS Platform</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-charcoal leading-[1.15]">
              The Operating System for Modern{" "}
              <span className="text-brand-600 underline decoration-gold-400 decoration-wavy decoration-2">
                Restaurants & Chains
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-muted leading-relaxed">
              Complete multi-tenant ecosystem powering table QR ordering, cloud POS billing, real-time multi-station Kitchen Displays, AI physical menu digitization, and omnichannel SaaS management.
            </p>

            {/* Quick Demo Access Bar */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-lg shadow-brand-600/25 flex items-center gap-2 transition-all hover:-translate-y-0.5"
              >
                <span>Launch Interactive Demos</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/r/bella-italia/menu?table=bi-t01-qr"
                className="px-6 py-3.5 rounded-xl bg-surface hover:bg-slate-100 text-charcoal font-semibold text-sm border border-borderline flex items-center gap-2 transition-all hover:-translate-y-0.5"
              >
                <QrCode className="w-4 h-4 text-purple-600" />
                <span>Scan Live Table QR Menu</span>
              </Link>
            </div>
          </div>

          {/* 4 Environment Interactive Role Cards */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Restaurant Admin */}
            <Link
              href="/admin"
              className="group p-5 rounded-2xl bg-white border border-borderline hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-charcoal">Restaurant Admin</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Menu builder, add-ons, table floor plan, operating hours & analytics.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold text-blue-600 group-hover:translate-x-1 transition-transform">
                Open Admin Panel →
              </div>
            </Link>

            {/* 2. Cloud POS Billing */}
            <Link
              href="/pos"
              className="group p-5 rounded-2xl bg-white border border-borderline hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
                  <MonitorDot className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-charcoal">Cloud POS Terminal</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Fast counter billing, split checks, cash/UPI tender & thermal receipts.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold text-emerald-600 group-hover:translate-x-1 transition-transform">
                Open POS Terminal →
              </div>
            </Link>

            {/* 3. Kitchen Display (KDS) */}
            <Link
              href="/kitchen"
              className="group p-5 rounded-2xl bg-white border border-borderline hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-4 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
                  <ChefHat className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-charcoal">Kitchen Display (KDS)</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Real-time station order queue, overdue timers & chef prep actions.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold text-orange-600 group-hover:translate-x-1 transition-transform">
                Open Kitchen KDS →
              </div>
            </Link>

            {/* 4. Customer QR Dine-in */}
            <Link
              href="/r/bella-italia/menu?table=bi-t01-qr"
              className="group p-5 rounded-2xl bg-white border border-borderline hover:border-brand-500 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:bg-brand-50 group-hover:text-brand-600 transition-colors">
                  <QrCode className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-charcoal">Customer QR Portal</h3>
                <p className="mt-1 text-xs text-muted leading-relaxed">
                  Auto table recognition, item customizations, checkout & live tracking.
                </p>
              </div>
              <div className="mt-4 flex items-center text-xs font-semibold text-purple-600 group-hover:translate-x-1 transition-transform">
                Preview Table Menu →
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Deep Dive: AI Menu Digitizer & Multi-Tenant Highlights */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-charcoal">
              Engineered with Enterprise Precision
            </h2>
            <p className="mt-3 text-muted text-sm sm:text-base">
              Every module is connected to live PostgreSQL tables with strict tenant isolation, real GST fiscal calculations, and zero mock data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl bg-surface border border-borderline">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center mb-5">
                <Cpu className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-charcoal">AI Menu Digitization Engine</h3>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                Upload physical menu photos, PDFs, or scanned cards. The engine extracts multilingual items (English, Hindi, Punjabi), detects categories, prices, and dietary tags. Review, correct, and publish with 1-click.
              </p>
              <div className="mt-4">
                <Link
                  href="/admin/menu/ai-import"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                >
                  Try AI Digitizer Tool →
                </Link>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl bg-surface border border-borderline">
              <div className="w-12 h-12 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center mb-5">
                <Globe2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-charcoal">True Multi-Tenant Isolation</h3>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                Dynamic subdomain resolution (<code className="bg-white px-1 py-0.5 rounded text-[11px]">pizza.restaurantos.com</code>), custom domains, and path routing. Strict <code className="bg-white px-1 py-0.5 rounded text-[11px]">tenant_id</code> scoping on every SQL query.
              </p>
              <div className="mt-4 flex gap-2">
                <Link
                  href="/r/bella-italia"
                  className="text-xs font-medium text-charcoal underline"
                >
                  Tenant 1: Bella Italia
                </Link>
                <span className="text-muted">•</span>
                <Link
                  href="/r/royal-punjab"
                  className="text-xs font-medium text-charcoal underline"
                >
                  Tenant 2: Royal Punjab
                </Link>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl bg-surface border border-borderline">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
                <Receipt className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-charcoal">GST Billing & Thermal Receipts</h3>
              <p className="mt-2 text-xs sm:text-sm text-muted leading-relaxed">
                Compliant with Indian CGST (2.5%) & SGST (2.5%) fiscal regulations. One-click thermal ESC/POS receipt generation supporting both 58mm and 80mm format rolls.
              </p>
              <div className="mt-4">
                <Link
                  href="/pos"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                >
                  Test POS Bill Generator →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-borderline bg-surface py-8 text-center text-xs text-muted">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 RestaurantOS SaaS Platform. Commercial Grade Full-Stack Solution.</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-charcoal font-medium">Demo Credentials</Link>
            <Link href="/admin" className="hover:text-charcoal font-medium">Restaurant Admin</Link>
            <Link href="/kitchen" className="hover:text-charcoal font-medium">KDS</Link>
            <Link href="/pos" className="hover:text-charcoal font-medium">POS Terminal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
