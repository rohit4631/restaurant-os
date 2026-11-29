"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Utensils,
  QrCode,
  Loader2,
  ChefHat,
  Receipt,
  Trash2,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/dashboard");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    // Auto refresh every 20 seconds for live order activity
    const interval = setInterval(fetchDashboard, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      setUpdatingId(orderId);
      const res = await fetch("/api/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status: newStatus }),
      });
      if (res.ok) fetchDashboard();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string, orderNumber: string) => {
    if (!confirm(`Permanently delete order ${orderNumber}? This will remove all associated line items and invoices.`)) {
      return;
    }
    try {
      setUpdatingId(orderId);
      const res = await fetch(`/api/orders?orderId=${orderId}`, {
        method: "DELETE",
      });
      if (res.ok) fetchDashboard();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const statusCounts = data?.statusCounts || {};
  const recentOrders = data?.recentOrders || [];
  const topItems = data?.topSellingItems || [];
  const revenueTrend = data?.revenueTrend || [];
  const restaurant = data?.restaurant || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-charcoal">
              {restaurant.name || "Restaurant"} Dashboard
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Live Operations
            </span>
          </div>
          <p className="text-xs text-muted mt-0.5">
            {restaurant.address || "Main Branch"} • Real-time order flow and sales monitoring
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchDashboard}
            className="p-2 rounded-xl bg-white border border-borderline hover:bg-surface text-charcoal transition-colors"
            title="Refresh Orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <Link
            href="/pos"
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Receipt className="w-4 h-4" />
            <span>Launch POS Terminal</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Today's Sales</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            ₹{Number(kpis.todaySales || 0).toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            Avg Order: ₹{kpis.avgOrderValue || 0}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Active Orders</span>
            <Clock className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            {kpis.activeOrdersCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-orange-600 font-medium">
            {statusCounts.NEW || 0} New • {statusCounts.PREPARING || 0} In Kitchen
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Ready for Pickup / Table</span>
            <ChefHat className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            {statusCounts.READY || 0}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            Ready to serve to customer
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <div className="flex items-center justify-between text-muted mb-2">
            <span className="text-xs font-semibold">Completed Today</span>
            <CheckCircle2 className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-extrabold text-charcoal">
            {kpis.completedOrdersCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            {statusCounts.CANCELLED || 0} Cancelled
          </div>
        </div>
      </div>

      {/* Main Grid: Live Orders Queue & 7-Day Revenue Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Orders List (2 Cols) */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-borderline shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-borderline flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-charcoal">Live Order Activity Feed</h2>
              <p className="text-xs text-muted">Real-time status transitions from QR & POS</p>
            </div>
            <Link
              href="/kitchen"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Open Kitchen Display (KDS) →
            </Link>
          </div>

          <div className="divide-y divide-borderline flex-1">
            {recentOrders.map((order: any) => (
              <div key={order.id} className="p-4 hover:bg-surface/50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-charcoal">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          order.status === "NEW"
                            ? "bg-blue-100 text-blue-800 animate-pulse"
                            : order.status === "PREPARING"
                            ? "bg-orange-100 text-orange-800"
                            : order.status === "READY"
                            ? "bg-purple-100 text-purple-800"
                            : order.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {order.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-semibold text-charcoal">
                        {order.orderType}
                      </span>
                      {order.table && (
                        <span className="px-2 py-0.5 rounded-md bg-gold-100 text-[10px] font-bold text-gold-800">
                          Table {order.table.tableNumber}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 text-xs text-muted" suppressHydrationWarning>
                      Guest: <span className="font-semibold text-charcoal">{order.customerName}</span> •{" "}
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>

                    {/* Order Items Preview */}
                    <div className="mt-2 text-xs text-charcoal/80 space-y-0.5">
                      {order.items?.map((it: any) => (
                        <div key={it.id} className="flex items-center gap-2">
                          <span className="font-bold text-brand-700">{it.quantity}x</span>
                          <span>{it.itemName}</span>
                          {it.specialInstructions && (
                            <span className="text-[10px] text-amber-700 italic bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                              "{it.specialInstructions}"
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Financial & Status Actions */}
                  <div className="text-right shrink-0">
                    <div className="font-extrabold text-sm text-charcoal">
                      ₹{Number(order.grandTotal).toFixed(2)}
                    </div>
                    <div className="text-[10px] font-medium text-muted capitalize">
                      {order.paymentMethod} ({order.paymentStatus})
                    </div>

                    {/* Action buttons */}
                    <div className="mt-3 flex items-center justify-end gap-1.5">
                      {order.status === "NEW" && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order.id, "CONFIRMED")}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold shadow-xs"
                        >
                          Accept
                        </button>
                      )}
                      {order.status === "CONFIRMED" && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order.id, "PREPARING")}
                          className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-semibold shadow-xs"
                        >
                          Start Prep
                        </button>
                      )}
                      {order.status === "PREPARING" && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order.id, "READY")}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold shadow-xs"
                        >
                          Mark Ready
                        </button>
                      )}
                      {order.status === "READY" && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order.id, "COMPLETED")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shadow-xs"
                        >
                          Complete
                        </button>
                      )}
                      {order.status !== "COMPLETED" && order.status !== "CANCELLED" && (
                        <button
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order.id, "CANCELLED")}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-muted hover:text-amber-800 text-[10px] font-medium"
                          title="Cancel Order"
                        >
                          Cancel
                        </button>
                      )}

                      <button
                        disabled={updatingId === order.id}
                        onClick={() => handleDeleteOrder(order.id, order.orderNumber)}
                        className="p-1 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors"
                        title="Delete Order Permanently"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {recentOrders.length === 0 && (
              <div className="p-8 text-center text-xs text-muted">
                No orders placed yet today. Test by scanning a Table QR or opening the POS terminal.
              </div>
            )}
          </div>
        </section>

        {/* Right Column: 7-Day Trend & Top Dishes */}
        <div className="space-y-6">
          {/* Revenue Trend Visualizer */}
          <section className="bg-white rounded-2xl border border-borderline p-5 shadow-sm">
            <h2 className="text-sm font-bold text-charcoal mb-1">7-Day Sales Performance</h2>
            <p className="text-xs text-muted mb-4">Actual revenue records from completed bills</p>

            <div className="space-y-3">
              {revenueTrend.map((day: any) => {
                const maxSales = Math.max(...revenueTrend.map((d: any) => d.sales), 1000);
                const percent = Math.round((day.sales / maxSales) * 100);
                return (
                  <div key={day.date} className="text-xs">
                    <div className="flex justify-between text-muted mb-1 font-medium">
                      <span>{day.date}</span>
                      <span className="font-bold text-charcoal">₹{day.sales.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(percent, 4)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Top Selling Items */}
          <section className="bg-white rounded-2xl border border-borderline p-5 shadow-sm">
            <h2 className="text-sm font-bold text-charcoal mb-1">Top Selling Dishes</h2>
            <p className="text-xs text-muted mb-4">Highest grossing menu items</p>

            <div className="space-y-3">
              {topItems.map((item: any, idx: number) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-surface text-muted flex items-center justify-center font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-semibold text-charcoal truncate max-w-[150px]">
                      {item.name}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-charcoal">₹{item.revenue.toLocaleString()}</div>
                    <div className="text-[10px] text-muted">{item.soldQuantity} orders</div>
                  </div>
                </div>
              ))}
              {topItems.length === 0 && (
                <p className="text-xs text-muted text-center py-4">No dish sales recorded yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
