import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ShieldCheck,
  FileText,
  Settings,
  Users,
} from "lucide-react";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Navbar />
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Sidebar */}
        <aside className="w-64 shrink-0 hidden md:block">
          <div className="bg-white rounded-2xl border border-borderline p-4 sticky top-24 shadow-sm">
            <div className="px-3 py-2 mb-3 bg-brand-50 rounded-xl border border-brand-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                Platform Zone
              </span>
              <p className="text-xs font-bold text-charcoal">Super Admin Console</p>
            </div>

            <nav className="space-y-1 text-xs font-semibold">
              <Link
                href="/super-admin"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-brand-700 bg-brand-50 hover:bg-brand-100 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-brand-600" />
                Global Dashboard
              </Link>

              <Link
                href="/super-admin#restaurants"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface transition-colors"
              >
                <Building2 className="w-4 h-4 text-muted" />
                Restaurants & Outlets
              </Link>

              <Link
                href="/super-admin#audit-logs"
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-charcoal hover:bg-surface transition-colors"
              >
                <FileText className="w-4 h-4 text-muted" />
                Security Audit Logs
              </Link>
            </nav>

            <div className="mt-6 pt-4 border-t border-borderline px-3 text-[11px] text-muted">
              <div className="flex items-center gap-1.5 text-emerald-600 font-medium mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>System Operational</span>
              </div>
              <span>Multi-Tenant DB Isolated</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
