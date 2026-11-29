"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  UtensilsCrossed,
  ShieldCheck,
  ChefHat,
  MonitorDot,
  QrCode,
  LogIn,
  LogOut,
  Building2,
  ChevronDown,
} from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) setSessionUser(data.user);
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const isHome = pathname === "/";

  return (
    <header
      className={`sticky top-0 z-50 backdrop-blur print:hidden transition-colors ${
        isHome
          ? "bg-slate-950/90 border-b border-slate-800/80 text-slate-100"
          : "bg-white/95 border-b border-borderline"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center text-white shadow-md shadow-brand-600/20 group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <span
                className={`text-xl font-bold tracking-tight ${
                  isHome ? "text-white" : "text-charcoal"
                }`}
              >
                Restaurant<span className="text-brand-500">OS</span>
              </span>
              <span
                className={`hidden sm:inline-block ml-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full border ${
                  isHome
                    ? "bg-amber-950/80 text-amber-300 border-amber-800/80"
                    : "bg-gold-100 text-gold-700 border-gold-300"
                }`}
              >
                Multi-Tenant SaaS
              </span>
            </div>
          </Link>
        </div>

        {/* Quick Environment Shortcuts */}
        <nav
          className={`hidden md:flex items-center gap-1 p-1 rounded-xl border text-xs font-medium ${
            isHome
              ? "bg-slate-900/90 border-slate-800 text-slate-300"
              : "bg-surface border-borderline"
          }`}
        >
          {(!sessionUser || sessionUser.role !== "KITCHEN_STAFF") && (
            <Link
              href="/admin"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-brand-600 text-white shadow-sm font-semibold"
                  : isHome
                  ? "text-slate-300 hover:text-white hover:bg-slate-800"
                  : "text-muted hover:text-charcoal"
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              Restaurant Admin
            </Link>
          )}

          {(!sessionUser || sessionUser.role !== "KITCHEN_STAFF") && (
            <Link
              href="/pos"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                pathname.startsWith("/pos")
                  ? "bg-brand-600 text-white shadow-sm font-semibold"
                  : isHome
                  ? "text-slate-300 hover:text-white hover:bg-slate-800"
                  : "text-muted hover:text-charcoal"
              }`}
            >
              <MonitorDot className="w-3.5 h-3.5 text-emerald-400" />
              Cloud POS
            </Link>
          )}

          <Link
            href="/kitchen"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
              pathname.startsWith("/kitchen")
                ? "bg-brand-600 text-white shadow-sm font-semibold"
                : isHome
                ? "text-slate-300 hover:text-white hover:bg-slate-800"
                : "text-muted hover:text-charcoal"
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 text-orange-400" />
            KDS Screen
          </Link>

          <Link
            href="/r/bella-italia/menu"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
              pathname.includes("/menu")
                ? "bg-brand-600 text-white shadow-sm font-semibold"
                : isHome
                ? "text-slate-300 hover:text-white hover:bg-slate-800"
                : "text-muted hover:text-charcoal"
            }`}
          >
            <QrCode className="w-3.5 h-3.5 text-purple-400" />
            QR Menu
          </Link>
        </nav>

        {/* Auth / Account Profile */}
        <div className="flex items-center gap-3">
          {sessionUser ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border transition-colors text-left ${
                  isHome
                    ? "border-slate-800 hover:bg-slate-800 text-slate-200"
                    : "border-borderline hover:bg-surface text-charcoal"
                }`}
              >
                <div className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                  {sessionUser.name?.charAt(0) || "U"}
                </div>
                <div className="hidden lg:block text-xs">
                  <div className={`font-semibold truncate max-w-[120px] ${isHome ? "text-white" : "text-charcoal"}`}>
                    {sessionUser.name}
                  </div>
                  <div className={`text-[10px] capitalize ${isHome ? "text-slate-400" : "text-muted"}`}>
                    {sessionUser.role?.replace("_", " ") || (sessionUser.isSuperAdmin ? "Super Admin" : "User")}
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 ${isHome ? "text-slate-400" : "text-muted"}`} />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-borderline">
                    <p className="text-xs font-semibold text-charcoal">{sessionUser.name}</p>
                    <p className="text-[11px] text-muted truncate">{sessionUser.email}</p>
                    {sessionUser.tenantSlug && (
                      <span className="mt-1 inline-block text-[10px] bg-brand-50 text-brand-700 px-2 py-0.5 rounded font-medium">
                        Tenant: {sessionUser.tenantSlug}
                      </span>
                    )}
                  </div>

                  <Link
                    href="/admin"
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2 text-xs text-charcoal hover:bg-surface"
                  >
                    Control Panel
                  </Link>
                  <Link
                    href="/pos"
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2 text-xs text-charcoal hover:bg-surface"
                  >
                    Open POS Terminal
                  </Link>
                  <Link
                    href="/kitchen"
                    onClick={() => setDropdownOpen(false)}
                    className="block px-4 py-2 text-xs text-charcoal hover:bg-surface"
                  >
                    Open Kitchen Screen
                  </Link>

                  <div className="border-t border-borderline my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 shadow-sm transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Demos
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
