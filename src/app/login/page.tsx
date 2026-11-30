"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed, ShieldCheck, Building2, ChefHat, MonitorDot, AlertCircle, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeRoleLoading, setActiveRoleLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const executeLogin = async (loginEmail?: string, loginPassword?: string, targetRoute?: string) => {
    const eMail = (loginEmail || email).trim();
    const pWord = loginPassword || password;

    if (!eMail || !pWord) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: eMail, password: pWord }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Determine destination route
      let destination = targetRoute || redirectUrl;
      if (!destination) {
        if (data.user?.role === "KITCHEN_STAFF") {
          destination = "/kitchen";
        } else if (data.user?.role === "CASHIER") {
          destination = "/pos";
        } else {
          destination = "/admin";
        }
      }

      // Hard document navigation ensures cookies are committed and verified by middleware
      window.location.href = destination;
    } catch (err: any) {
      setError(err.message || "Authentication failed. Please check credentials.");
      setLoading(false);
      setActiveRoleLoading(null);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    executeLogin();
  };

  const loginWithDemo = (demoEmail: string, destination: string, roleName: string) => {
    setEmail(demoEmail);
    setPassword("Password@123");
    setActiveRoleLoading(roleName);
    executeLogin(demoEmail, "Password@123", destination);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center py-8 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-lg text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 flex items-center justify-center text-white shadow-lg shadow-brand-600/30">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight text-charcoal">
            Restaurant<span className="text-brand-600">OS</span>
          </span>
        </Link>
        <h2 className="text-xl sm:text-2xl font-bold text-charcoal">
          Sign in to your environment
        </h2>
        <p className="mt-1 text-xs text-muted px-2">
          Unified secure login for Restaurant Admins, POS Cashiers & Kitchen Staff
        </p>
      </div>

      <div className="mt-6 mx-auto w-full max-w-lg">
        <div className="bg-white py-6 px-5 shadow-sm border border-borderline rounded-2xl sm:py-8 sm:px-8">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">
                Work Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@restaurant.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderline focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-charcoal mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-borderline focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-md shadow-brand-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Authenticating..." : "Sign In to RestaurantOS"}</span>
            </button>
          </form>

          {/* Quick 1-Click Demo Credentials */}
          <div className="mt-6 pt-6 border-t border-borderline">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                1-Click Instant Demo Login
              </p>
              <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-full border border-brand-200 whitespace-nowrap">
                1-Tap Auto Sign-In
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {/* Restaurant Admin */}
              <button
                type="button"
                disabled={loading}
                onClick={() => loginWithDemo("admin@bellaitalia.com", "/admin", "ADMIN")}
                className="p-3 rounded-xl border border-borderline hover:border-blue-500 hover:bg-blue-50/50 text-left sm:text-center transition-all flex sm:flex-col items-center gap-3 sm:gap-2 group disabled:opacity-50 min-w-0"
              >
                {activeRoleLoading === "ADMIN" ? (
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Building2 className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-charcoal text-xs leading-tight">Restaurant Admin</div>
                  <div className="text-[10px] text-muted mt-0.5 truncate">Go to /admin</div>
                </div>
              </button>

              {/* POS Cashier */}
              <button
                type="button"
                disabled={loading}
                onClick={() => loginWithDemo("cashier@bellaitalia.com", "/pos", "CASHIER")}
                className="p-3 rounded-xl border border-borderline hover:border-emerald-500 hover:bg-emerald-50/50 text-left sm:text-center transition-all flex sm:flex-col items-center gap-3 sm:gap-2 group disabled:opacity-50 min-w-0"
              >
                {activeRoleLoading === "CASHIER" ? (
                  <Loader2 className="w-5 h-5 text-emerald-600 animate-spin shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <MonitorDot className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-charcoal text-xs leading-tight">POS Cashier</div>
                  <div className="text-[10px] text-muted mt-0.5 truncate">Go to /pos</div>
                </div>
              </button>

              {/* Kitchen Chef */}
              <button
                type="button"
                disabled={loading}
                onClick={() => loginWithDemo("chef@bellaitalia.com", "/kitchen", "CHEF")}
                className="p-3 rounded-xl border border-borderline hover:border-orange-500 hover:bg-orange-50/50 text-left sm:text-center transition-all flex sm:flex-col items-center gap-3 sm:gap-2 group disabled:opacity-50 min-w-0"
              >
                {activeRoleLoading === "CHEF" ? (
                  <Loader2 className="w-5 h-5 text-orange-600 animate-spin shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <ChefHat className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-bold text-charcoal text-xs leading-tight">Kitchen Chef</div>
                  <div className="text-[10px] text-muted mt-0.5 truncate">Go to /kitchen</div>
                </div>
              </button>
            </div>

            <p className="mt-3 text-center text-[10px] text-muted">
              Default password for all accounts: <code className="font-mono font-bold text-charcoal bg-surface px-1.5 py-0.5 rounded border border-borderline">Password@123</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
