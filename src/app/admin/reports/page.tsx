"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  Download,
  Receipt,
  CreditCard,
  Banknote,
  QrCode,
  TrendingUp,
  FileSpreadsheet,
} from "lucide-react";

export default function ReportsAndAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        setData(d);
        setLoading(false);
      });
  }, []);

  const downloadCsv = () => {
    if (!data?.recentOrders) return;
    const headers = "Order Number,Type,Customer,Grand Total,Payment Method,Status,Date\n";
    const rows = data.recentOrders
      .map(
        (o: any) =>
          `"${o.orderNumber}","${o.orderType}","${o.customerName}",${o.grandTotal},"${o.paymentMethod}","${o.status}","${new Date(o.createdAt).toLocaleDateString()}"`
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `RestaurantOS_Sales_Report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const kpis = data?.kpis || {};
  const topItems = data?.topSellingItems || [];
  const recentOrders = data?.recentOrders || [];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Sales & Tax Analytics Reports
          </h1>
          <p className="text-xs text-muted">
            Fiscal sales summaries, GST tax compliance reports, and item velocity.
          </p>
        </div>

        <button
          onClick={downloadCsv}
          className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <span className="text-xs font-semibold text-muted">Total Sales Revenue</span>
          <div className="text-2xl font-extrabold text-charcoal mt-1">
            ₹{Number(kpis.todaySales || 0).toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">From validated invoices</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <span className="text-xs font-semibold text-muted">Estimated GST (5%)</span>
          <div className="text-2xl font-extrabold text-charcoal mt-1">
            ₹{Math.round((Number(kpis.todaySales || 0) * 0.05)).toLocaleString()}
          </div>
          <div className="mt-1 text-[11px] text-muted">CGST 2.5% + SGST 2.5%</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <span className="text-xs font-semibold text-muted">Average Ticket Size</span>
          <div className="text-2xl font-extrabold text-charcoal mt-1">
            ₹{kpis.avgOrderValue || 0}
          </div>
          <div className="mt-1 text-[11px] text-muted">Per dining party</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-borderline shadow-sm">
          <span className="text-xs font-semibold text-muted">Total Orders Processed</span>
          <div className="text-2xl font-extrabold text-charcoal mt-1">
            {kpis.todayOrdersCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-muted">Dine-in, takeaway, delivery</div>
        </div>
      </div>

      {/* Detailed Orders Table for Auditing */}
      <div className="bg-white rounded-2xl border border-borderline shadow-sm overflow-hidden">
        <div className="p-4 border-b border-borderline flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-charcoal">Tax Invoice Audit Records</h2>
            <p className="text-xs text-muted">Comprehensive transaction audit history</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface text-muted uppercase font-bold text-[10px] tracking-wider border-b border-borderline">
              <tr>
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Grand Total</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline font-medium text-charcoal">
              {recentOrders.map((ord: any) => (
                <tr key={ord.id} className="hover:bg-surface/50">
                  <td className="py-3 px-4 font-mono font-bold text-brand-700">
                    {ord.orderNumber}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-surface border text-[10px] font-bold">
                      {ord.orderType}
                    </span>
                  </td>
                  <td className="py-3 px-4">{ord.customerName}</td>
                  <td className="py-3 px-4 font-extrabold text-charcoal">
                    ₹{Number(ord.grandTotal).toFixed(2)}
                  </td>
                  <td className="py-3 px-4 uppercase text-[11px] text-muted">
                    {ord.paymentMethod}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800">
                      {ord.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-muted">
                    {new Date(ord.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
