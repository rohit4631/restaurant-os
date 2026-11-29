"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChefHat,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Flame,
  Volume2,
  UtensilsCrossed,
  LogOut,
} from "lucide-react";

export default function KitchenDisplaySystem() {
  const [orders, setOrders] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [selectedStation, setSelectedStation] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [isKdsActive, setIsKdsActive] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [operatingHours, setOperatingHours] = useState<{ open: string; close: string }>({
    open: "11:00",
    close: "23:30",
  });

  const formatTime12 = (timeStr?: string) => {
    if (!timeStr) return "";
    const [h, m] = timeStr.split(":").map(Number);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m || 0).padStart(2, "0")} ${ampm}`;
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch((err) => console.error(err));

    const saved = localStorage.getItem("kds_active");
    if (saved !== null) {
      setIsKdsActive(saved === "true");
    }
  }, []);

  const toggleKdsActive = () => {
    const next = !isKdsActive;
    setIsKdsActive(next);
    localStorage.setItem("kds_active", String(next));
  };

  const fetchKitchenOrders = async () => {
    try {
      const url =
        selectedStation === "ALL"
          ? "/api/kitchen/orders"
          : `/api/kitchen/orders?stationId=${selectedStation}`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setOrders(json.orders || []);
        if (json.stations?.length) setStations(json.stations);
        if (json.operatingHours) setOperatingHours(json.operatingHours);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKitchenOrders();
    // Kitchen real-time polling every 8 seconds
    const interval = setInterval(fetchKitchenOrders, 8000);
    return () => clearInterval(interval);
  }, [selectedStation]);

  const handleItemStatusToggle = async (orderItemId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "QUEUED" ? "PREPARING" : "READY";
    try {
      const res = await fetch("/api/kitchen/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ITEM_STATUS",
          orderItemId,
          newStatus: nextStatus,
        }),
      });
      if (res.ok) fetchKitchenOrders();
    } catch (err) {
      console.error(err);
    }
  };

  const handleOrderAction = async (orderId: string, action: "ORDER_START" | "ORDER_READY" | "ORDER_COMPLETE") => {
    try {
      setUpdatingId(orderId);
      const res = await fetch("/api/kitchen/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          orderId,
        }),
      });
      if (res.ok) fetchKitchenOrders();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      {/* KDS Header */}
      <header className="h-16 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          {currentUser && currentUser.role !== "KITCHEN_STAFF" ? (
            <Link
              href="/admin"
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-colors border border-slate-700"
              title="Return to Restaurant Admin Portal"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Admin Portal</span>
            </Link>
          ) : (
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/login";
              }}
              className="px-3 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 text-red-300 text-xs font-bold flex items-center gap-1.5 border border-red-800/80 transition-colors"
              title="Sign Out of Kitchen Display"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-md shadow-orange-600/30">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-sm text-white">Kitchen Display System</span>
              <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-bold text-orange-400 bg-orange-950 px-2 py-0.5 rounded border border-orange-800">
                Live Kitchen Queue
              </span>
            </div>
          </div>
        </div>

        {/* Station Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setSelectedStation("ALL")}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              selectedStation === "ALL"
                ? "bg-orange-600 text-white font-bold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All Stations
          </button>
          {stations.map((st) => (
            <button
              key={st.id}
              onClick={() => setSelectedStation(st.id)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                selectedStation === st.id
                  ? "bg-orange-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {st.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Operating Hours Shift Badge */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-300 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
            <Clock className="w-3.5 h-3.5 text-orange-400" />
            <span className="font-mono text-[11px]">Shift: {formatTime12(operatingHours.open)} – {formatTime12(operatingHours.close)}</span>
          </div>

          {/* Active / Inactive Toggle Switch */}
          <button
            onClick={toggleKdsActive}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
              isKdsActive
                ? "bg-emerald-950/80 text-emerald-400 border-emerald-800"
                : "bg-slate-800 text-slate-400 border-slate-700"
            }`}
            title="Toggle KDS Module Active / Inactive"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isKdsActive ? "bg-emerald-500 animate-pulse" : "bg-slate-500"
              }`}
            ></span>
            <span>{isKdsActive ? "KDS: ACTIVE" : "KDS: INACTIVE (OFF)"}</span>
          </button>

          <button
            onClick={fetchKitchenOrders}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <div className="font-mono text-xs text-orange-400 font-bold bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
            {orders.length} Active Tickets
          </div>
        </div>
      </header>

      {/* KDS Inactive Banner (When owner disabled KDS) */}
      {!isKdsActive && (
        <div className="bg-amber-950/90 border-b border-amber-800 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Kitchen Display System (KDS) is set to INACTIVE.</strong> Orders are managed directly from the Cloud POS terminal and Restaurant Admin panel.
            </span>
          </div>
          <button
            onClick={toggleKdsActive}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs"
          >
            Turn KDS ON
          </button>
        </div>
      )}

      {/* Live Order Cards Grid */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {orders.map((order) => {
            const isOverdue = order.elapsedMinutes > 18;
            const isReady = order.status === "READY";

            return (
              <div
                key={order.id}
                className={`rounded-2xl border-2 shadow-lg flex flex-col justify-between transition-all ${
                  isOverdue
                    ? "border-red-500 bg-red-950/30"
                    : isReady
                    ? "border-emerald-500 bg-emerald-950/20"
                    : "border-slate-800 bg-slate-900"
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div
                    className={`p-3.5 border-b flex items-center justify-between rounded-t-xl ${
                      isOverdue
                        ? "bg-red-950 border-red-800 text-red-200"
                        : isReady
                        ? "bg-emerald-950 border-emerald-800 text-emerald-200"
                        : "bg-slate-950 border-slate-800 text-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base text-white">
                          {order.orderNumber}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-black/40">
                          {order.orderType}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-400 mt-0.5">
                        {order.table ? `Table ${order.table.tableNumber}` : order.customerName}
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`flex items-center gap-1 font-mono font-extrabold text-sm ${
                          isOverdue ? "text-red-400 animate-pulse" : "text-slate-300"
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{order.elapsedMinutes}m ago</span>
                      </div>
                      {isOverdue && (
                        <span className="text-[9px] font-bold uppercase tracking-wider text-red-400">
                          DELAYED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* General order notes */}
                  {order.orderNotes && (
                    <div className="p-2.5 bg-amber-950/60 border-b border-amber-900/60 text-amber-200 text-xs font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Note: {order.orderNotes}</span>
                    </div>
                  )}

                  {/* Order Items List with Touch Checklist */}
                  <div className="p-4 space-y-3 divide-y divide-slate-800/80">
                    {order.items?.map((item: any) => {
                      const itemReady = item.itemStatus === "READY";
                      const itemPrep = item.itemStatus === "PREPARING";

                      return (
                        <div
                          key={item.id}
                          onClick={() => handleItemStatusToggle(item.id, item.itemStatus)}
                          className="pt-2.5 first:pt-0 cursor-pointer group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 ${
                                  itemReady
                                    ? "bg-emerald-600 text-white"
                                    : itemPrep
                                    ? "bg-orange-600 text-white"
                                    : "bg-slate-800 text-slate-400"
                                }`}
                              >
                                {item.quantity}
                              </span>
                              <div>
                                <span
                                  className={`font-bold text-sm block leading-snug ${
                                    itemReady
                                      ? "text-slate-400 line-through"
                                      : "text-white group-hover:text-orange-400"
                                  }`}
                                >
                                  {item.itemName}
                                </span>

                                {/* Item special instructions */}
                                {item.specialInstructions && (
                                  <div className="mt-1 text-xs text-amber-300 font-medium bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800 inline-block">
                                    ★ "{item.specialInstructions}"
                                  </div>
                                )}

                                {/* Addons */}
                                {item.addons?.length > 0 && (
                                  <div className="text-[11px] text-purple-300 mt-0.5">
                                    + {item.addons.map((a: any) => a.name).join(", ")}
                                  </div>
                                )}
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                                itemReady
                                  ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                                  : itemPrep
                                  ? "bg-orange-950 text-orange-400 border border-orange-800"
                                  : "bg-slate-800 text-slate-500"
                              }`}
                            >
                              {item.itemStatus}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">
                    Status: <strong className="text-white uppercase">{order.status}</strong>
                  </span>

                  <div className="flex items-center gap-1.5">
                    {order.status !== "PREPARING" && order.status !== "READY" && order.status !== "COMPLETED" && (
                      <button
                        onClick={() => handleOrderAction(order.id, "ORDER_START")}
                        disabled={updatingId === order.id}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-orange-600 hover:bg-orange-500 text-white shadow-sm flex items-center gap-1"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>Start Cooking</span>
                      </button>
                    )}

                    {order.status === "PREPARING" && (
                      <button
                        onClick={() => handleOrderAction(order.id, "ORDER_READY")}
                        disabled={updatingId === order.id}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-purple-600 hover:bg-purple-500 text-white shadow-sm flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Ready</span>
                      </button>
                    )}

                    {order.status === "READY" && (
                      <button
                        onClick={() => handleOrderAction(order.id, "ORDER_COMPLETE")}
                        disabled={updatingId === order.id}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Served</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {orders.length === 0 && !loading && (
          <div className="h-96 flex flex-col items-center justify-center text-center text-slate-500">
            <UtensilsCrossed className="w-12 h-12 mb-3 opacity-40 text-slate-400" />
            <h3 className="text-base font-bold text-slate-300">No Orders in Kitchen Queue</h3>
            <p className="text-xs text-slate-500 mt-1">
              New dine-in, takeaway, and delivery orders will automatically appear here with timers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
