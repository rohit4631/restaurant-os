"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  Plus,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Search,
  Users,
  Store,
  ArrowUpRight,
  Loader2,
  Trash2,
  ShoppingBag,
  QrCode,
  Download,
} from "lucide-react";
import QRCode from "qrcode";

export default function SuperAdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRestaurantQr, setSelectedRestaurantQr] = useState<any | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShowQr = async (tenant: any) => {
    try {
      const appBaseUrl = window.location.origin;
      const url = `${appBaseUrl}/r/${tenant.slug}/menu`;
      const qrDataUrl = await QRCode.toDataURL(url, { width: 350, margin: 2 });
      setSelectedRestaurantQr({
        name: tenant.name,
        slug: tenant.slug,
        url,
        qrDataUrl,
      });
    } catch (e) {
      console.error("Failed to generate QR", e);
    }
  };

  // New restaurant form state
  const [newTenant, setNewTenant] = useState({
    name: "",
    slug: "",
    businessEmail: "",
    phone: "",
    planId: "",
    adminName: "",
    adminEmail: "",
    adminPassword: "Password@123",
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createMsg, setCreateMsg] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/super-admin/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.plans?.length && !newTenant.planId) {
          setNewTenant((prev) => ({ ...prev, planId: json.plans[1]?.id || json.plans[0]?.id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleStatus = async (tenantId: string, currentStatus: string) => {
    const newStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    try {
      const res = await fetch("/api/super-admin/tenants", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenantId, status: newStatus }),
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTenant = async (tenantId: string, tenantName: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${tenantName}"? All its menus, branches, tables, and past orders will be purged.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/super-admin/tenants?id=${tenantId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete tenant");
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateMsg("");

    try {
      const res = await fetch("/api/super-admin/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTenant),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to create restaurant");

      setCreateMsg("Restaurant created successfully!");
      setIsModalOpen(false);
      setNewTenant({
        name: "",
        slug: "",
        businessEmail: "",
        phone: "",
        planId: data?.plans?.[0]?.id || "",
        adminName: "",
        adminEmail: "",
        adminPassword: "Password@123",
      });
      fetchData();
    } catch (err: any) {
      setCreateMsg(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const tenants = (data?.tenants || []).filter(
    (t: any) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Platform SaaS Overview
          </h1>
          <p className="text-xs text-muted">
            Manage multi-tenant restaurants, subscription billing, and platform-wide configurations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2 rounded-xl bg-white border border-borderline hover:bg-surface text-charcoal transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Restaurant Account</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Total Restaurants</span>
            <Building2 className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            {metrics.totalRestaurants || 0}
          </div>
          <div className="mt-1 flex items-center text-[11px] text-emerald-600 font-medium">
            <span>{metrics.activeRestaurants || 0} Active</span>
            <span className="mx-1 text-slate-300">•</span>
            <span>{metrics.totalBranches || 0} Branches</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Total Food Sales</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            ₹{(metrics.totalRestaurantSalesRevenue || 0).toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            Lifetime Food Orders Processed
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Gross Orders</span>
            <ShoppingBag className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            {metrics.totalOrders || 0}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            Across All Restaurant Outlets
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Platform Security</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            100%
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">
            Tenant Isolated & Secure
          </div>
        </div>
      </div>

      {/* Restaurant Tenants Table */}
      <section id="restaurants" className="bg-white rounded-2xl border border-borderline shadow-sm overflow-hidden">
        <div className="p-4 border-b border-borderline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-charcoal">Registered Restaurants</h2>
            <p className="text-xs text-muted">Multi-tenant accounts with branch isolation and custom domains</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by restaurant or slug..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-borderline focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase font-bold text-[10px] tracking-wider border-b border-borderline">
              <tr>
                <th className="py-3 px-4">Restaurant & Subdomain</th>
                <th className="py-3 px-4">Branches</th>
                <th className="py-3 px-4">Orders</th>
                <th className="py-3 px-4">Total Food Earnings</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline font-medium text-charcoal">
              {tenants.map((t: any) => {
                const rest = t.restaurants?.[0];
                return (
                  <tr key={t.id} className="hover:bg-surface/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-sm text-charcoal">{t.name}</div>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted">
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-brand-700">
                          {t.slug}.restaurantos.com
                        </span>
                        {t.customDomain && (
                          <span className="text-gold-600">({t.customDomain})</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold">{rest?.branches?.length || 1}</span> Outlet
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-bold">{rest?._count?.orders || 0}</span> orders
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-black text-emerald-700 font-mono text-xs">
                        ₹{(Number(t.totalSalesRevenue) || 0).toLocaleString()}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            t.status === "ACTIVE" ? "bg-emerald-500" : "bg-red-500"
                          }`}
                        ></span>
                        {t.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => handleShowQr(t)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-semibold transition-colors"
                        title="View Restaurant QR Code"
                      >
                        <QrCode className="w-3 h-3" />
                        <span>QR Code</span>
                      </button>

                      <Link
                        href={`/r/${t.slug}/menu`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface hover:bg-slate-200 text-charcoal text-[11px] transition-colors"
                      >
                        <span>Customer Site</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>

                      <button
                        onClick={() => handleToggleStatus(t.id, t.status)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                          t.status === "ACTIVE"
                            ? "bg-red-50 hover:bg-red-100 text-red-700"
                            : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {t.status === "ACTIVE" ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        onClick={() => handleDeleteTenant(t.id, t.name)}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors inline-block align-middle"
                        title="Delete Restaurant Tenant"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Platform Security Audit Logs */}
      <section id="audit-logs" className="bg-white rounded-2xl border border-borderline p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-charcoal">Platform Security Audit Log</h2>
            <p className="text-xs text-muted">Real-time ledger of administrative and tenant changes</p>
          </div>
          <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            System Live & Audited
          </span>
        </div>

        <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
          {(data?.recentAuditLogs || []).map((log: any) => (
            <div key={log.id} className="p-3 rounded-xl bg-surface border border-borderline text-xs flex items-center justify-between">
              <div>
                <span className="font-bold text-charcoal text-[11px] font-mono mr-2">
                  {log.action}
                </span>
                <span className="text-[11px] text-muted">
                  By {log.userEmail || "System Administrator"}
                </span>
              </div>
              <span className="text-[10px] text-muted font-mono">
                {new Date(log.createdAt).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
              </span>
            </div>
          ))}
          {(!data?.recentAuditLogs || data.recentAuditLogs.length === 0) && (
            <p className="text-xs text-muted text-center py-6">All systems normal. No audit flags.</p>
          )}
        </div>
      </section>

      {/* Modal: Create Restaurant Tenant */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <h3 className="font-bold text-charcoal text-base">Add New Restaurant Tenant</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            {createMsg && (
              <div className="mt-3 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs">
                {createMsg}
              </div>
            )}

            <form onSubmit={handleCreateTenant} className="mt-4 space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Restaurant Brand Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spice Route Bistro"
                  value={newTenant.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-");
                    setNewTenant((prev) => ({ ...prev, name, slug }));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-borderline"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1">Subdomain Slug</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    required
                    placeholder="spiceroute"
                    value={newTenant.slug}
                    onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-l-xl border border-borderline font-mono"
                  />
                  <span className="bg-surface px-3 py-2 border border-l-0 border-borderline rounded-r-xl text-muted">
                    .restaurantos.com
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Business Email</label>
                  <input
                    type="email"
                    required
                    placeholder="contact@spiceroute.com"
                    value={newTenant.businessEmail}
                    onChange={(e) =>
                      setNewTenant({
                        ...newTenant,
                        businessEmail: e.target.value,
                        adminEmail: newTenant.adminEmail || e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-borderline"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={newTenant.phone}
                    onChange={(e) => setNewTenant({ ...newTenant, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-borderline">
                <p className="font-bold text-muted mb-2 text-[10px] uppercase">
                  Primary Restaurant Administrator Credentials
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold block mb-1">Admin Email</label>
                    <input
                      type="email"
                      required
                      placeholder="admin@restaurant.com"
                      value={newTenant.adminEmail}
                      onChange={(e) => setNewTenant({ ...newTenant, adminEmail: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-borderline"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Password</label>
                    <input
                      type="text"
                      required
                      value={newTenant.adminPassword}
                      onChange={(e) => setNewTenant({ ...newTenant, adminPassword: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-borderline font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  {createLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Provision Tenant</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal: View & Download Restaurant Menu QR */}
      {selectedRestaurantQr && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                Restaurant Digital Menu QR
              </span>
              <button
                onClick={() => setSelectedRestaurantQr(null)}
                className="text-muted hover:text-charcoal text-sm p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-surface rounded-2xl border border-borderline my-4 flex flex-col items-center">
              <div className="text-base font-extrabold text-charcoal mb-0.5">
                {selectedRestaurantQr.name}
              </div>
              <p className="text-[11px] text-muted mb-4 font-mono">
                /r/{selectedRestaurantQr.slug}/menu
              </p>

              <img
                src={selectedRestaurantQr.qrDataUrl}
                alt={`QR for ${selectedRestaurantQr.name}`}
                className="w-48 h-48 rounded-2xl shadow-xs border border-borderline bg-white p-2.5 object-contain"
              />

              <p className="mt-4 text-[10px] font-mono text-muted break-all px-2">
                {selectedRestaurantQr.url}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <a
                  href={selectedRestaurantQr.url}
                  target="_blank"
                  className="flex-1 py-2 px-3 rounded-xl bg-surface hover:bg-slate-200 text-charcoal text-xs font-semibold text-center"
                >
                  Open Menu ↗
                </a>
                <a
                  href={selectedRestaurantQr.qrDataUrl}
                  download={`${selectedRestaurantQr.slug}-menu-qr.png`}
                  className="flex-1 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </a>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedRestaurantQr.url);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-charcoal text-xs font-semibold"
              >
                {copiedLink ? "✓ Link Copied!" : "Copy Menu Link"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
