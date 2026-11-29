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
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      // Route based on role
      if (redirectUrl) {
        router.push(redirectUrl);
      } else if (data.user?.role === "KITCHEN_STAFF") {
        router.push("/kitchen");
      } else if (data.user?.role === "CASHIER") {
        router.push("/pos");
      } else {
        router.push("/admin");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("Password@123");
    setError("");
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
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
        <p className="mt-1 text-xs text-muted">
          Unified secure login for Restaurant Admins, POS Cashiers & Kitchen Staff
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-borderline rounded-2xl sm:px-10">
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
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted text-center mb-3">
              1-Click Demo Role Accounts
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => applyDemo("admin@bellaitalia.com")}
                className="p-2.5 rounded-xl border border-borderline hover:border-blue-500 hover:bg-blue-50/50 text-left transition-colors flex items-center gap-2"
              >
                <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="font-semibold text-charcoal text-[11px]">Restaurant Admin</div>
                  <div className="text-[10px] text-muted">Admin Portal</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyDemo("cashier@bellaitalia.com")}
                className="p-2.5 rounded-xl border border-borderline hover:border-emerald-500 hover:bg-emerald-50/50 text-left transition-colors flex items-center gap-2"
              >
                <MonitorDot className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold text-charcoal text-[11px]">POS Cashier</div>
                  <div className="text-[10px] text-muted">Counter Billing</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => applyDemo("chef@bellaitalia.com")}
                className="p-2.5 rounded-xl border border-borderline hover:border-orange-500 hover:bg-orange-50/50 text-left transition-colors flex items-center gap-2"
              >
                <ChefHat className="w-4 h-4 text-orange-600 shrink-0" />
                <div>
                  <div className="font-semibold text-charcoal text-[11px]">Kitchen Chef</div>
                  <div className="text-[10px] text-muted">KDS Terminal</div>
                </div>
              </button>
            </div>
            <p className="mt-2 text-center text-[10px] text-muted">
              Default password for all demo accounts: <code className="font-mono font-bold">Password@123</code>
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
