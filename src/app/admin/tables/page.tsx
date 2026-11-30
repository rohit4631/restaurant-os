"use client";

import { useEffect, useState } from "react";
import {
  QrCode,
  Plus,
  Users,
  CheckCircle,
  Clock,
  Printer,
  Download,
  Share2,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function TablesManagementPage() {
  const [tables, setTables] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [mainQrUrl, setMainQrUrl] = useState<string>("");
  const [mainQrDataUrl, setMainQrDataUrl] = useState<string>("");
  const [tenantSlug, setTenantSlug] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState<any | null>(null);
  const [tableModalError, setTableModalError] = useState<string>("");
  const [isSubmittingTable, setIsSubmittingTable] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const [newTable, setNewTable] = useState({
    tableNumber: "",
    capacity: 4,
    sectionId: "",
  });

  const fetchTables = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/tables");
      if (res.ok) {
        const json = await res.json();
        setTables(json.tables || []);
        setSections(json.sections || []);
        setMainQrUrl(json.mainQrUrl || "");
        setMainQrDataUrl(json.mainQrDataUrl || "");
        setTenantSlug(json.tenantSlug || "");
        if (json.sections?.length && !newTable.sectionId) {
          setNewTable((prev) => ({ ...prev, sectionId: json.sections[0].id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const handleStatusChange = async (tableId: string, status: string) => {
    try {
      const res = await fetch("/api/admin/tables", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tableId, status }),
      });
      if (res.ok) fetchTables();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setTableModalError("");
    if (!newTable.tableNumber.trim()) {
      setTableModalError("Please enter a table number or identifier.");
      return;
    }

    try {
      setIsSubmittingTable(true);
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...newTable,
          tableNumber: newTable.tableNumber.trim(),
          capacity: Number(newTable.capacity) || 4,
          sectionId: newTable.sectionId || undefined,
        }),
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        setNewTable({ tableNumber: "", capacity: 4, sectionId: sections[0]?.id || "" });
        await fetchTables();
        showNotification("Table and QR generated successfully!");
      } else {
        const err = await res.json();
        setTableModalError(err.error || "Failed to create table.");
      }
    } catch (err: any) {
      console.error(err);
      setTableModalError("Network error. Please try again.");
    } finally {
      setIsSubmittingTable(false);
    }
  };

  const filteredTables = tables.filter((t) => {
    if (selectedSection === "ALL") return true;
    return t.sectionId === selectedSection;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal">
            Table & Floor Plan Management
          </h1>
          <p className="text-xs text-muted">
            Live dining room table occupancy, capacity tracking, and printable customer QR codes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchTables}
            className="p-2 rounded-xl bg-white border border-borderline hover:bg-surface text-charcoal"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Dining Table</span>
          </button>
        </div>
      </div>

      {/* Restaurant Master Menu QR Banner */}
      {mainQrDataUrl && (
        <div className="bg-gradient-to-r from-brand-900 to-[#104835] text-white rounded-3xl p-6 shadow-md border border-brand-800 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
              <QrCode className="w-3.5 h-3.5" />
              <span>Master Restaurant Menu QR Code</span>
            </div>
            <h2 className="text-xl font-extrabold text-white">
              Official Digital Menu for Posters, Flyers & Takeout Counter
            </h2>
            <p className="text-xs text-white/80 leading-relaxed">
              Customers scanning this master QR code land directly on your full online digital menu. Place this at the entrance, cashier billing counter, social media flyers, or delivery packaging.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <a
                href={mainQrUrl}
                target="_blank"
                className="px-3.5 py-2 rounded-xl bg-white text-brand-900 text-xs font-bold hover:bg-slate-100 flex items-center gap-1.5 shadow-sm"
              >
                <span>Open Digital Menu</span>
                <span className="text-[10px] opacity-70">↗</span>
              </a>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(mainQrUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <span>{copied ? "✓ Copied to Clipboard!" : "Copy Menu Link"}</span>
              </button>
              <a
                href={mainQrDataUrl}
                download={`${tenantSlug || "restaurant"}-master-menu-qr.png`}
                className="px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-charcoal text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Master QR (PNG)</span>
              </a>
            </div>
          </div>

          <div className="shrink-0 bg-white p-3 rounded-2xl shadow-xl flex flex-col items-center border border-white/20">
            <img
              src={mainQrDataUrl}
              alt="Restaurant Master QR"
              className="w-36 h-36 rounded-xl object-contain"
            />
            <span className="text-[10px] font-mono font-bold text-charcoal mt-1.5">
              /r/{tenantSlug || "restaurant"}/menu
            </span>
          </div>
        </div>
      )}

      {/* Status Legend & Sections Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-3.5 rounded-2xl border border-borderline">
        {/* Sections */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs w-full lg:w-auto">
          <button
            onClick={() => setSelectedSection("ALL")}
            className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedSection === "ALL"
                ? "bg-brand-600 text-white"
                : "bg-surface text-charcoal hover:bg-slate-200"
            }`}
          >
            All Sections ({tables.length})
          </button>
          {sections.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setSelectedSection(sec.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedSection === sec.id
                  ? "bg-brand-600 text-white"
                  : "bg-surface text-charcoal hover:bg-slate-200"
              }`}
            >
              {sec.name}
            </button>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-muted shrink-0">
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Available
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span> Occupied
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> Reserved
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Payment Pending
          </span>
        </div>
      </div>

      {/* Visual Table Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {filteredTables.map((table) => {
          const statusColors: any = {
            AVAILABLE: "border-emerald-300 bg-emerald-50/30 text-emerald-900",
            OCCUPIED: "border-orange-300 bg-orange-50/40 text-orange-900",
            RESERVED: "border-purple-300 bg-purple-50/40 text-purple-900",
            PAYMENT_PENDING: "border-amber-300 bg-amber-50/40 text-amber-900",
            CLEANING: "border-blue-300 bg-blue-50/30 text-blue-900",
          };

          return (
            <div
              key={table.id}
              className={`rounded-2xl border-2 p-5 shadow-sm transition-all hover:shadow-md flex flex-col justify-between ${
                statusColors[table.status] || "border-borderline bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="min-w-12 h-12 px-2.5 rounded-xl bg-white shadow-xs border border-borderline flex items-center justify-center font-extrabold text-base sm:text-lg text-charcoal whitespace-nowrap">
                    {table.tableNumber}
                  </div>

                  <button
                    onClick={() => setSelectedQrTable(table)}
                    className="p-2 rounded-xl bg-white hover:bg-slate-100 text-charcoal border border-borderline shadow-xs transition-colors"
                    title="View & Print Table QR"
                  >
                    <QrCode className="w-4 h-4 text-purple-600" />
                  </button>
                </div>

                <div className="text-xs font-semibold text-charcoal">
                  {table.section?.name || "Main Dining Area"}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                  <Users className="w-3.5 h-3.5" />
                  <span>Seating Capacity: {table.capacity} Guests</span>
                </div>
              </div>

              {/* Status Switcher */}
              <div className="mt-5 pt-3 border-t border-black/5 flex items-center justify-between gap-2 flex-wrap">
                <select
                  value={table.status}
                  onChange={(e) => handleStatusChange(table.id, e.target.value)}
                  className="px-2 py-1 rounded-lg border border-borderline text-[11px] font-bold bg-white focus:outline-none"
                >
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="OCCUPIED">OCCUPIED</option>
                  <option value="RESERVED">RESERVED</option>
                  <option value="PAYMENT_PENDING">BILL PENDING</option>
                  <option value="CLEANING">CLEANING</option>
                </select>

                <button
                  onClick={() => setSelectedQrTable(table)}
                  className="text-[11px] font-bold text-brand-700 hover:underline whitespace-nowrap"
                >
                  Get QR →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: View & Print Table QR Code */}
      {selectedQrTable && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-muted uppercase tracking-wider">
                Table QR Display
              </span>
              <button
                onClick={() => setSelectedQrTable(null)}
                className="text-muted hover:text-charcoal text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-surface rounded-2xl border border-borderline my-4 flex flex-col items-center">
              <div className="text-lg font-extrabold text-charcoal mb-1">
                Table {selectedQrTable.tableNumber}
              </div>
              <p className="text-[11px] text-muted mb-4">Scan with phone camera to browse & order</p>

              {/* QR Image */}
              {selectedQrTable.qrDataUrl && (
                <img
                  src={selectedQrTable.qrDataUrl}
                  alt={`QR for Table ${selectedQrTable.tableNumber}`}
                  className="w-48 h-48 rounded-xl shadow-xs border border-borderline bg-white p-2"
                />
              )}

              <p className="mt-4 text-[10px] font-mono text-muted break-all px-2">
                {selectedQrTable.qrUrl}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <a
                  href={selectedQrTable.qrUrl}
                  target="_blank"
                  className="flex-1 py-2 px-3 rounded-xl bg-surface hover:bg-slate-200 text-charcoal text-xs font-semibold text-center"
                >
                  Open Menu
                </a>
                <a
                  href={selectedQrTable.qrDataUrl}
                  download={`table-${selectedQrTable.tableNumber}-qr.png`}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PNG</span>
                </a>
              </div>
              <button
                onClick={() => window.print()}
                className="w-full py-2.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Table Standee</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 bg-charcoal text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-bottom-3">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* Modal: Add Dining Table */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-borderline animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-borderline mb-3">
              <h3 className="font-bold text-charcoal text-base">Add Dining Table</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-muted hover:text-charcoal text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTable} className="space-y-3.5 text-xs">
              {tableModalError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{tableModalError}</span>
                </div>
              )}

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Table Number / Identifier *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. T-04, R-03, VIP-2"
                  value={newTable.tableNumber}
                  onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-sm font-medium focus:border-brand-500 focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Seating Capacity</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={50}
                  value={newTable.capacity}
                  onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-slate-700">Dining Floor Section</label>
                <select
                  value={newTable.sectionId}
                  onChange={(e) => setNewTable({ ...newTable, sectionId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-borderline bg-white focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Standard Floor Area</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borderline">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTable}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  {isSubmittingTable ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Table & QR</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
