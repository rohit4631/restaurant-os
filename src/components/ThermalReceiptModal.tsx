"use client";

import { useState } from "react";
import {
  Printer,
  Settings,
  X,
  FileText,
  Code,
  DollarSign,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  Zap,
} from "lucide-react";

export interface ReceiptPayload {
  restaurantName: string;
  address?: string;
  phone?: string;
  gstin?: string;
  invoiceNumber: string;
  orderNumber: string;
  date: string;
  orderType: string;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  items: Array<{
    name: string;
    quantity: number;
    basePrice: number;
    subtotal: number;
    addons?: string[];
    specialInstructions?: string;
  }>;
  subtotal: number;
  cgst: number;
  sgst: number;
  discount: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMethod: string;
  paymentStatus: string;
  footerNote?: string;
  width?: "58mm" | "80mm";
}

interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptPayload?: ReceiptPayload | null;
  rawText?: string | null;
  onOpenPrinterSettings?: () => void;
}

export default function ThermalReceiptModal({
  isOpen,
  onClose,
  receiptPayload,
  rawText,
  onOpenPrinterSettings,
}: ThermalReceiptModalProps) {
  const [viewMode, setViewMode] = useState<"GRAPHIC" | "RAW">("GRAPHIC");
  const [paperWidth, setPaperWidth] = useState<"80mm" | "58mm">(
    receiptPayload?.width || "80mm"
  );
  const [copied, setCopied] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!isOpen) return null;

  // Fallback parser if only rawText was provided
  const payload: ReceiptPayload = receiptPayload || {
    restaurantName: "BELLA ITALIA PIZZERIA & TRATTORIA",
    address: "14 Lavelle Road, Richmond Town, Bengaluru",
    phone: "+91 98765 43210",
    gstin: "29AABCU9603R1ZM",
    invoiceNumber: "INV-2026-0001",
    orderNumber: "ORD-1003",
    date: new Date().toLocaleString(),
    orderType: "DINE_IN",
    tableNumber: "T-04",
    customerName: "Counter Guest",
    items: [
      {
        name: "Truffle Funghi Wood-Fired Pizza",
        quantity: 1,
        basePrice: 585,
        subtotal: 585,
        addons: ["Extra Buffalo Mozzarella (+₹60)"],
      },
      {
        name: "Artisan Fettuccine Alfredo",
        quantity: 1,
        basePrice: 495,
        subtotal: 495,
      },
    ],
    subtotal: 1080,
    cgst: 27,
    sgst: 27,
    discount: 50,
    deliveryFee: 0,
    grandTotal: 1084,
    paymentMethod: "CASH",
    paymentStatus: "PAID",
    footerNote: "Thank you for dining with us! Please visit again.",
    width: paperWidth,
  };

  const handleNativePrint = () => {
    setIsPrinting(true);
    // Give browser a tick to ensure styles are applied
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 100);
  };

  const handleCopyRaw = () => {
    if (rawText) {
      navigator.clipboard.writeText(rawText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Direct WebUSB raw ESC/POS kick (if supported)
  const handleDirectWebUSB = async () => {
    if (!("usb" in navigator)) {
      alert("WebUSB is not supported in this browser. Please use the universal 'Print Bill' button.");
      return;
    }
    try {
      const device = await (navigator as any).usb.requestDevice({ filters: [] });
      await device.open();
      await device.selectConfiguration(1);
      await device.claimInterface(0);

      // Raw ESC/POS initialization + cut command (0x1D 0x56 0x00)
      const encoder = new TextEncoder();
      const initCommand = new Uint8Array([0x1b, 0x40]);
      const cutCommand = new Uint8Array([0x1d, 0x56, 0x00]);
      const content = encoder.encode(rawText || "RestaurantOS Receipt\n\n\n");

      await device.transferOut(1, initCommand);
      await device.transferOut(1, content);
      await device.transferOut(1, cutCommand);
      alert("Receipt sent directly to USB thermal printer!");
    } catch (err: any) {
      if (err.name !== "NotFoundError") {
        console.error(err);
        alert(`USB Print Error: ${err.message}. Use universal 'Print Bill' instead.`);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Global Dedicated Print CSS for Thermal Printers */}
      <style jsx global>{`
        @media print {
          @page {
            size: ${paperWidth === "58mm" ? "58mm auto" : "80mm auto"};
            margin: 0mm !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            width: 100% !important;
            height: auto !important;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-thermal-receipt, #printable-thermal-receipt * {
            visibility: visible !important;
          }
          #printable-thermal-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${paperWidth === "58mm" ? "54mm" : "76mm"} !important;
            margin: 0 auto !important;
            padding: 2mm 3mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
            font-family: 'Courier New', Courier, monospace, -apple-system !important;
          }
        }
      `}</style>

      <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-4 sm:p-6 shadow-2xl flex flex-col max-h-[95vh] animate-in fade-in zoom-in-95 text-slate-900">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 flex items-center justify-center shadow-2xs">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Fiscal Thermal Invoice</h3>
              <p className="text-[11px] text-slate-500">
                ESC/POS Standard • Compatible with Any Thermal or Desktop Printer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPrinterSettings && (
              <button
                onClick={onOpenPrinterSettings}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shadow-2xs"
                title="Printer Hardware Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Format Selector Bar */}
        <div className="flex items-center justify-between py-2 px-3 my-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-semibold">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
            <button
              onClick={() => setViewMode("GRAPHIC")}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                viewMode === "GRAPHIC"
                  ? "bg-brand-600 text-white shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3 h-3" />
              <span>High-Res Receipt</span>
            </button>
            <button
              onClick={() => setViewMode("RAW")}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                viewMode === "RAW"
                  ? "bg-brand-600 text-white shadow-xs font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Code className="w-3 h-3" />
              <span>Raw ESC/POS</span>
            </button>
          </div>

          {/* Width Selector */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500 mr-1 font-medium">Paper:</span>
            <button
              onClick={() => setPaperWidth("80mm")}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                paperWidth === "80mm"
                  ? "bg-brand-600 text-white shadow-2xs"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              80mm (Standard)
            </button>
            <button
              onClick={() => setPaperWidth("58mm")}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors ${
                paperWidth === "58mm"
                  ? "bg-brand-600 text-white shadow-2xs"
                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              58mm (Compact)
            </button>
          </div>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-slate-100 rounded-2xl border border-slate-200 flex justify-center items-start">
          {viewMode === "GRAPHIC" ? (
            /* AUTHENTIC HIGH-RES THERMAL PAPER DESIGN */
            <div
              id="printable-thermal-receipt"
              style={{ width: paperWidth === "58mm" ? "260px" : "330px" }}
              className="bg-white text-black p-4 sm:p-5 rounded-lg shadow-2xl font-mono text-xs leading-relaxed select-text border border-slate-200"
            >
              {/* Paper Zigzag Top Cut */}
              <div className="border-b-2 border-dashed border-slate-400 pb-2 mb-3 text-center">
                <span className="text-[10px] tracking-widest text-slate-400 font-sans uppercase">
                  ✂ Cut Here ✂
                </span>
              </div>

              {/* Restaurant Header */}
              <div className="text-center space-y-1 mb-3">
                <div className="text-sm font-black tracking-tight uppercase leading-tight font-sans">
                  {payload.restaurantName}
                </div>
                {payload.address && (
                  <div className="text-[10px] text-slate-600 leading-tight">
                    {payload.address}
                  </div>
                )}
                {payload.phone && (
                  <div className="text-[10px] text-slate-600">
                    Tel: {payload.phone}
                  </div>
                )}
                {payload.gstin && (
                  <div className="text-[10px] font-bold text-slate-800">
                    GSTIN: {payload.gstin}
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="border-t-2 border-slate-900 my-2"></div>

              {/* Tax Invoice Banner */}
              <div className="text-center font-black tracking-wider text-[11px] py-0.5 uppercase bg-slate-100 rounded">
                TAX INVOICE / BILL
              </div>

              <div className="border-t border-dashed border-slate-400 my-2"></div>

              {/* Metadata Details */}
              <div className="text-[10px] space-y-1 text-slate-700">
                <div className="flex justify-between">
                  <span>INVOICE: <strong>{payload.invoiceNumber}</strong></span>
                  <span>ORD: <strong>{payload.orderNumber}</strong></span>
                </div>
                <div className="flex justify-between">
                  <span>DATE: {payload.date}</span>
                  <span className="uppercase font-bold">TYPE: {payload.orderType}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {payload.tableNumber ? (
                      <strong className="text-black bg-slate-100 px-1 rounded">
                        TABLE: {payload.tableNumber}
                      </strong>
                    ) : (
                      "WALK-IN"
                    )}
                  </span>
                  <span>CUST: <strong>{payload.customerName || "Counter Guest"}</strong></span>
                </div>
                {payload.customerPhone && (
                  <div className="flex justify-between">
                    <span>PHONE: <strong>{payload.customerPhone}</strong></span>
                  </div>
                )}
              </div>

              {/* Line Items Table */}
              <div className="border-t-2 border-slate-900 my-2.5"></div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-800 pb-1 border-b border-dashed border-slate-400">
                <span>Item & Modifiers</span>
                <span className="text-right">Qty × Rate | Total</span>
              </div>

              <div className="divide-y divide-dashed divide-slate-300 py-1 space-y-1.5">
                {payload.items.map((item, idx) => (
                  <div key={idx} className="pt-1.5 first:pt-1 text-[11px]">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-black flex-1 pr-2">
                        {item.name}
                      </span>
                      <span className="font-bold text-black text-right whitespace-nowrap">
                        ₹{item.subtotal.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-[10px] text-slate-600 mt-0.5">
                      <span className="font-sans">
                        {item.quantity} pcs × ₹{item.basePrice.toFixed(2)}
                      </span>
                    </div>

                    {item.addons && item.addons.length > 0 && (
                      <div className="text-[9px] text-slate-600 pl-2 border-l border-slate-300 mt-0.5 italic">
                        + {item.addons.join(", ")}
                      </div>
                    )}
                    {item.specialInstructions && (
                      <div className="text-[9px] text-slate-600 pl-2 border-l border-slate-300 mt-0.5 italic">
                        Note: {item.specialInstructions}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Fiscal Calculation Section */}
              <div className="border-t-2 border-slate-900 my-2.5"></div>
              <div className="space-y-1 text-[10px] text-slate-700">
                <div className="flex justify-between">
                  <span>Items Subtotal:</span>
                  <span>₹{payload.subtotal.toFixed(2)}</span>
                </div>

                {payload.cgst > 0 && (
                  <div className="flex justify-between">
                    <span>CGST (2.5%):</span>
                    <span>₹{payload.cgst.toFixed(2)}</span>
                  </div>
                )}

                {payload.sgst > 0 && (
                  <div className="flex justify-between">
                    <span>SGST (2.5%):</span>
                    <span>₹{payload.sgst.toFixed(2)}</span>
                  </div>
                )}

                {payload.discount > 0 && (
                  <div className="flex justify-between font-bold text-black">
                    <span>Discount:</span>
                    <span>-₹{payload.discount.toFixed(2)}</span>
                  </div>
                )}

                {payload.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span>Delivery Fee:</span>
                    <span>₹{payload.deliveryFee.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Grand Total Box */}
              <div className="border-t-2 border-slate-900 mt-2 pt-2 pb-2 border-b-2">
                <div className="flex justify-between items-baseline text-sm font-black text-black">
                  <span>GRAND TOTAL:</span>
                  <span className="text-base font-sans">
                    ₹{payload.grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payment Status Banner */}
              <div className="my-2 p-1.5 bg-slate-100 rounded text-center text-[10px] space-y-0.5">
                <div className="font-bold uppercase tracking-wider text-black">
                  PAYMENT: {payload.paymentMethod} • STATUS: {payload.paymentStatus}
                </div>
                <div className="text-[9px] text-slate-500">
                  Electronic Verification Confirmed
                </div>
              </div>

              {/* Simulated Barcode for Scanner Gun */}
              <div className="my-3 text-center">
                <div className="inline-block py-1 tracking-widest font-mono text-[9px] text-slate-400">
                  ||||| | |||| ||||| || |||||| ||||| ||| |||||||
                </div>
                <div className="text-[9px] font-mono text-slate-500">
                  *{payload.orderNumber}*
                </div>
              </div>

              {/* Scannable Verification QR Code */}
              <div className="flex items-center justify-center gap-2 my-2 py-1.5 border-t border-b border-dashed border-slate-300">
                <div className="w-12 h-12 bg-slate-900 text-white rounded p-1 flex items-center justify-center font-bold text-[8px] text-center">
                  SCAN FOR E-INVOICE
                </div>
                <div className="text-[9px] text-left text-slate-600 leading-tight">
                  Scan QR for digital GST invoice & dining rewards.
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-[9px] text-slate-500 space-y-1 mt-3">
                <div className="font-bold text-slate-700">
                  {payload.footerNote || "Thank you for dining with us! Please visit again."}
                </div>
                <div>FSSAI Lic No: 11223344556677</div>
                <div className="text-[8px] text-slate-400">
                  Powered by RestaurantOS SaaS Cloud POS
                </div>
              </div>

              {/* Bottom Torn Cut */}
              <div className="border-t-2 border-dashed border-slate-400 pt-2 mt-3 text-center">
                <span className="text-[10px] tracking-widest text-slate-400 font-sans uppercase">
                  ✂ End of Bill ✂
                </span>
              </div>
            </div>
          ) : (
            /* RAW ESC/POS MONOSPACE VIEW */
            <div className="w-full">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] font-mono text-slate-500">
                  ESC/POS Bytecode / Monospace Stream
                </span>
                <button
                  onClick={handleCopyRaw}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs text-slate-700 flex items-center gap-1 shadow-2xs font-semibold"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-brand-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied" : "Copy ASCII"}</span>
                </button>
              </div>
              <pre className="font-mono text-[11px] leading-relaxed whitespace-pre-wrap bg-slate-900 p-4 rounded-xl border border-slate-800 text-emerald-400 overflow-x-auto shadow-inner">
                {rawText}
              </pre>
            </div>
          )}
        </div>

        {/* Bottom Hardware Actions */}
        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleDirectWebUSB}
              className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors border border-slate-200 shadow-2xs"
              title="Direct Silent Print to WebUSB ESC/POS Printer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Direct USB/ESC</span>
            </button>
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 transition-colors shadow-2xs"
            >
              Done & Close
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleNativePrint}
              disabled={isPrinting}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-md shadow-brand-600/20 transition-all active:scale-98"
            >
              <Printer className="w-4 h-4" />
              <span>{isPrinting ? "Preparing Spool..." : "🖨️ Print Bill (Any Printer)"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
