"use client";

import { useState, useEffect } from "react";
import {
  Printer,
  X,
  CheckCircle2,
  AlertTriangle,
  Usb,
  Wifi,
  Bluetooth,
  Monitor,
  Zap,
  Play,
  RotateCcw,
} from "lucide-react";

export interface PrinterConfig {
  interfaceType: "SYSTEM" | "WEBUSB" | "NETWORK" | "BLUETOOTH";
  paperWidth: "80mm" | "58mm";
  networkIp: string;
  networkPort: number;
  autoPrintOnCheckout: boolean;
  kickCashDrawer: boolean;
  printCopies: number;
  cutterEnabled: boolean;
}

const DEFAULT_CONFIG: PrinterConfig = {
  interfaceType: "SYSTEM",
  paperWidth: "80mm",
  networkIp: "192.168.1.200",
  networkPort: 9100,
  autoPrintOnCheckout: true,
  kickCashDrawer: true,
  printCopies: 1,
  cutterEnabled: true,
};

interface PrinterHardwareModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChange?: (config: PrinterConfig) => void;
}

export default function PrinterHardwareModal({
  isOpen,
  onClose,
  onConfigChange,
}: PrinterHardwareModalProps) {
  const [config, setConfig] = useState<PrinterConfig>(DEFAULT_CONFIG);
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("restaurantos_printer_config");
      if (saved) {
        setConfig(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  if (!isOpen) return null;

  const handleSave = () => {
    localStorage.setItem("restaurantos_printer_config", JSON.stringify(config));
    if (onConfigChange) onConfigChange(config);
    setSavedMsg("Printer settings saved successfully!");
    setTimeout(() => {
      setSavedMsg("");
      onClose();
    }, 900);
  };

  const handlePairWebUSB = async () => {
    if (!("usb" in navigator)) {
      alert("WebUSB is not supported in this browser. Use 'Universal System Driver' instead.");
      return;
    }
    try {
      const device = await (navigator as any).usb.requestDevice({ filters: [] });
      setConnectedDevice(
        device.productName || `USB Vendor ${device.vendorId.toString(16)}`
      );
      alert(`Successfully paired with: ${device.productName || "USB Thermal Printer"}`);
    } catch (err: any) {
      if (err.name !== "NotFoundError") {
        alert(`USB Pairing Error: ${err.message}`);
      }
    }
  };

  const handlePairBluetooth = async () => {
    if (!("bluetooth" in navigator)) {
      alert("Web Bluetooth is not supported in this browser.");
      return;
    }
    try {
      const device = await (navigator as any).bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["000018f0-0000-1000-8000-00805f9b34fb"],
      });
      setConnectedDevice(device.name || "Bluetooth Thermal Printer");
      alert(`Paired with Bluetooth printer: ${device.name}`);
    } catch (err: any) {
      if (err.name !== "NotFoundError") {
        alert(`Bluetooth Pairing Error: ${err.message}`);
      }
    }
  };

  const handleTestPrint = () => {
    setTesting(true);
    // Trigger standard print for test receipt
    setTimeout(() => {
      window.print();
      setTesting(false);
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 text-slate-900 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 flex items-center justify-center font-bold shadow-2xs">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Printer Hardware Connector</h3>
              <p className="text-[11px] text-slate-500">
                Connect any Thermal, USB, Wi-Fi, Bluetooth or Desktop printer
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors shadow-2xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-5 text-xs">
          {/* Printer Interface Selection */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 block uppercase tracking-wider text-[11px]">
              1. Choose Printer Interface / Connection Type
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Option A: System Driver (Universal) */}
              <button
                type="button"
                onClick={() => setConfig({ ...config, interfaceType: "SYSTEM" })}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  config.interfaceType === "SYSTEM"
                    ? "border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20 shadow-xs"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Monitor className="w-4 h-4 text-brand-600" />
                    <span className="text-slate-900">System Driver (Universal)</span>
                  </div>
                  {config.interfaceType === "SYSTEM" && (
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Recommended. Works with 100% of USB, Wi-Fi, Bluetooth & Laser printers installed in macOS, Windows & Android.
                </p>
              </button>

              {/* Option B: Direct WebUSB */}
              <button
                type="button"
                onClick={() => setConfig({ ...config, interfaceType: "WEBUSB" })}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  config.interfaceType === "WEBUSB"
                    ? "border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20 shadow-xs"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Usb className="w-4 h-4 text-amber-600" />
                    <span className="text-slate-900">Direct WebUSB (ESC/POS)</span>
                  </div>
                  {config.interfaceType === "WEBUSB" && (
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Direct browser-to-printer byte stream for high-speed silent printing and auto-cash drawer kick without print dialog.
                </p>
              </button>

              {/* Option C: Network / Wi-Fi IP */}
              <button
                type="button"
                onClick={() => setConfig({ ...config, interfaceType: "NETWORK" })}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  config.interfaceType === "NETWORK"
                    ? "border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20 shadow-xs"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Wifi className="w-4 h-4 text-blue-600" />
                    <span className="text-slate-900">Network / Wi-Fi IP (Port 9100)</span>
                  </div>
                  {config.interfaceType === "NETWORK" && (
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Ideal for Kitchen KOT printers and bar order stations connected to the local Ethernet/Wi-Fi router.
                </p>
              </button>

              {/* Option D: Web Bluetooth */}
              <button
                type="button"
                onClick={() => setConfig({ ...config, interfaceType: "BLUETOOTH" })}
                className={`p-3 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                  config.interfaceType === "BLUETOOTH"
                    ? "border-brand-600 bg-brand-50/70 text-brand-900 ring-2 ring-brand-500/20 shadow-xs"
                    : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Bluetooth className="w-4 h-4 text-purple-600" />
                    <span className="text-slate-900">Bluetooth Thermal Printer</span>
                  </div>
                  {config.interfaceType === "BLUETOOTH" && (
                    <CheckCircle2 className="w-4 h-4 text-brand-600" />
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  For handheld battery-powered mobile POS printers paired with tablet/laptop.
                </p>
              </button>
            </div>
          </div>

          {/* Device Pairing Button for WebUSB / Bluetooth */}
          {config.interfaceType === "WEBUSB" && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 block">Pair USB Device</span>
                <span className="text-[10px] text-slate-500">
                  {connectedDevice ? `Active Device: ${connectedDevice}` : "No USB Printer paired yet"}
                </span>
              </div>
              <button
                type="button"
                onClick={handlePairWebUSB}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs shadow-2xs"
              >
                Scan & Pair USB
              </button>
            </div>
          )}

          {config.interfaceType === "BLUETOOTH" && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 block">Pair Bluetooth Printer</span>
                <span className="text-[10px] text-slate-500">
                  {connectedDevice ? `Active Device: ${connectedDevice}` : "No Bluetooth device paired"}
                </span>
              </div>
              <button
                type="button"
                onClick={handlePairBluetooth}
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-2xs"
              >
                Scan Bluetooth
              </button>
            </div>
          )}

          {/* Paper Width Options */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 block uppercase tracking-wider text-[11px]">
              2. Thermal Roll Paper Width
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfig({ ...config, paperWidth: "80mm" })}
                className={`p-3 rounded-xl border text-center transition-all ${
                  config.paperWidth === "80mm"
                    ? "border-brand-600 bg-brand-50 text-brand-900 font-bold shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <div className="text-sm font-bold text-slate-900">80mm (3.15 inch)</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Standard Restaurant Thermal Paper
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConfig({ ...config, paperWidth: "58mm" })}
                className={`p-3 rounded-xl border text-center transition-all ${
                  config.paperWidth === "58mm"
                    ? "border-brand-600 bg-brand-50 text-brand-900 font-bold shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <div className="text-sm font-bold text-slate-900">58mm (2.28 inch)</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Compact / Handheld POS / Mobile Bluetooth
                </div>
              </button>
            </div>
          </div>

          {/* Automation & Hardware Toggles */}
          <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <label className="font-bold text-slate-700 block uppercase tracking-wider text-[11px] mb-2">
              3. Automation & Hardware Options
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-semibold text-slate-900 block">Auto-Print on Order Payment</span>
                <span className="text-[11px] text-slate-500">
                  Automatically spool receipt as soon as payment is confirmed
                </span>
              </div>
              <input
                type="checkbox"
                checked={config.autoPrintOnCheckout}
                onChange={(e) =>
                  setConfig({ ...config, autoPrintOnCheckout: e.target.checked })
                }
                className="w-4 h-4 rounded text-brand-600 focus:ring-0"
              />
            </label>

            <div className="border-t border-slate-200"></div>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-semibold text-slate-900 block">Kick Cash Drawer on Cash Sale</span>
                <span className="text-[11px] text-slate-500">
                  Send raw ESC/POS pulse (0x1B 0x70) to trigger cash drawer opening
                </span>
              </div>
              <input
                type="checkbox"
                checked={config.kickCashDrawer}
                onChange={(e) =>
                  setConfig({ ...config, kickCashDrawer: e.target.checked })
                }
                className="w-4 h-4 rounded text-brand-600 focus:ring-0"
              />
            </label>

            <div className="border-t border-slate-200"></div>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-semibold text-slate-900 block">Auto Paper Cutter</span>
                <span className="text-[11px] text-slate-500">
                  Send ESC/POS cut command (0x1D 0x56) at the end of the ticket
                </span>
              </div>
              <input
                type="checkbox"
                checked={config.cutterEnabled}
                onChange={(e) =>
                  setConfig({ ...config, cutterEnabled: e.target.checked })
                }
                className="w-4 h-4 rounded text-brand-600 focus:ring-0"
              />
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            onClick={handleTestPrint}
            disabled={testing}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-slate-200 shadow-2xs"
          >
            <Play className="w-3.5 h-3.5 text-brand-600" />
            <span>Print Test Receipt</span>
          </button>

          <div className="flex items-center gap-2">
            {savedMsg && (
              <span className="text-emerald-700 font-bold text-xs">{savedMsg}</span>
            )}
            <button
              onClick={handleSave}
              className="px-6 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs shadow-md shadow-brand-600/20 transition-all"
            >
              Save Printer Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
