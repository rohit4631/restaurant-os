import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  LayoutDashboard,
  Utensils,
  Sparkles,
  QrCode,
  LayoutGrid,
  MonitorDot,
  ChefHat,
  Users,
  Boxes,
  BarChart3,
  Settings,
  ExternalLink,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Restaurant Admin Sidebar */}
        <aside className="w-64 shrink-0 hidden md:block print:hidden">
          <div className="bg-white rounded-2xl border border-borderline p-4 sticky top-24 shadow-sm">
            <div className="px-3 py-2 mb-3 bg-brand-50 rounded-xl border border-brand-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                Restaurant Portal
              </span>
              <p className="text-xs font-bold text-charcoal">Restaurant Management</p>
            </div>

            <nav className="space-y-1 text-xs font-semibold">
              <Link
                href="/admin"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-brand-600" />
                Live Dashboard
              </Link>

              <Link
                href="/admin/menu"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <Utensils className="w-4 h-4 text-blue-600" />
                Menu & Categories
              </Link>

              <Link
                href="/admin/menu/ai-import"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>AI Menu Digitizer</span>
                </div>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">
                  AI OCR
                </span>
              </Link>

              <Link
                href="/admin/tables"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <LayoutGrid className="w-4 h-4 text-emerald-600" />
                Floor Plan & Tables
              </Link>

              <Link
                href="/admin/qr"
                className="flex items-center justify-between px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <QrCode className="w-4 h-4 text-purple-600" />
                  <span>Customer QR Studio</span>
                </div>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">
                  Stylish QR
                </span>
              </Link>

              <Link
                href="/pos"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <MonitorDot className="w-4 h-4 text-emerald-600" />
                Cloud POS Billing
              </Link>

              <Link
                href="/kitchen"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <ChefHat className="w-4 h-4 text-orange-600" />
                Kitchen Display (KDS)
              </Link>

              <Link
                href="/admin/staff"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <Users className="w-4 h-4 text-slate-600" />
                Staff & Roles (RBAC)
              </Link>

              <Link
                href="/admin/inventory"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <Boxes className="w-4 h-4 text-amber-600" />
                Inventory & Recipes
              </Link>

              <Link
                href="/admin/reports"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                Sales & Tax Reports
              </Link>

              <Link
                href="/admin/settings"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface hover:text-brand-700 transition-colors"
              >
                <Settings className="w-4 h-4 text-muted" />
                Settings & CMS Branding
              </Link>
            </nav>

            <div className="mt-6 pt-4 border-t border-borderline">
              <Link
                href="/r/bella-italia/menu"
                target="_blank"
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface hover:bg-slate-100 text-charcoal text-xs font-semibold transition-colors"
              >
                <span>Live Customer Site</span>
                <ExternalLink className="w-3.5 h-3.5 text-muted" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
