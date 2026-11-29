"use client";

import { useEffect, useState, useRef } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Printer,
  Download,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Wifi,
  Utensils,
  Smartphone,
  Eye,
  RefreshCw,
  Palette,
  Layers,
  Settings2,
  Image as ImageIcon,
  Type,
  Link2,
  Hash,
  ShieldCheck,
  FileDown,
  Maximize2,
  ZoomIn,
  BookOpen,
  Receipt,
  Flame,
  Zap,
} from "lucide-react";

const PRESET_HOOK_BADGES = [
  "🍕 Hot Off the Oven • Zero Wait",
  "⚡ Skip the Counter • Order in Seconds",
  "🍷 Artisan Dining • Handcrafted Daily",
  "🔥 Freshly Baked • Table Service",
  "🌿 Farm-to-Fork • 100% Organic",
  "☕ Specialty Brews & Warm Bites",
];

const PRESET_CAPTIONS = [
  {
    emoji: "🍕",
    badge: "🍕 Hot Off the Oven • Zero Wait",
    headline: "Scan, Crave & Savor! ✨",
    subtitle: "Browse chef-crafted specials, customize your toppings, and order directly.",
  },
  {
    emoji: "⚡",
    badge: "⚡ Skip the Counter • Order in Seconds",
    headline: "Skip the Wait! Scan & Order 📱",
    subtitle: "Zero queues, 1-tap checkout. Instant kitchen preparation.",
  },
  {
    emoji: "💳",
    badge: "💳 Contactless Dining • Instant UPI & Cash",
    headline: "Browse, Customize & Order 🍽️",
    subtitle: "Explore live menu prices, add dietary notes, and track table prep live.",
  },
  {
    emoji: "🍷",
    badge: "🍷 Artisan Bistro • Handcrafted Flavors",
    headline: "Welcome! Fresh Flavors Await ✨",
    subtitle: "Point your camera to experience our award-winning seasonal delicacies.",
  },
  {
    emoji: "🌿",
    badge: "🌿 Chef's Special • Farm Fresh Table",
    headline: "Today's Chef Specials are Live 🔥",
    subtitle: "Discover authentic wood-fired delights and handcrafted beverages.",
  },
];

const SAMPLE_LOGOS = [
  { label: "Pizza & Bistro", url: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=160&auto=format&fit=crop&q=80" },
  { label: "Luxury Cafe", url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=160&auto=format&fit=crop&q=80" },
  { label: "Heritage Indian", url: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=160&auto=format&fit=crop&q=80" },
  { label: "Burger & Bar", url: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=160&auto=format&fit=crop&q=80" },
];

const THEMES = [
  {
    id: "emerald",
    name: "Emerald & Gold",
    badge: "Signature Luxury",
    cardBg: "bg-white",
    border: "border-[#167C5A]",
    headerBg: "bg-[#167C5A] text-white",
    accentBadge: "bg-[#F7F3E8] text-[#916E28] border-[#E8DEC3]",
    qrFrame: "border-[#167C5A]/20 bg-[#F8FAF9]",
    textColor: "text-[#17231E]",
    subtextColor: "text-[#586861]",
    wifiBg: "bg-[#F3F7F5] border-[#E0EBE6] text-[#167C5A]",
    // Canvas colors
    canvasCardBg: "#FFFFFF",
    canvasHeaderBg: "#167C5A",
    canvasBorder: "#167C5A",
    canvasText: "#17231E",
    canvasSubtext: "#586861",
    canvasWifiBg: "#F3F7F5",
    canvasWifiBorder: "#E0EBE6",
    canvasWifiText: "#167C5A",
    previewDot: "bg-[#167C5A]",
  },
  {
    id: "obsidian",
    name: "Obsidian Midnight",
    badge: "Modern Dark",
    cardBg: "bg-[#121815]",
    border: "border-[#2D3F37]",
    headerBg: "bg-[#1B2722] text-white",
    accentBadge: "bg-[#24352D] text-[#D6A85F] border-[#384F44]",
    qrFrame: "border-[#384F44] bg-white",
    textColor: "text-white",
    subtextColor: "text-[#97A8A0]",
    wifiBg: "bg-[#1B2722] border-[#2D3F37] text-[#D6A85F]",
    // Canvas colors
    canvasCardBg: "#121815",
    canvasHeaderBg: "#1B2722",
    canvasBorder: "#2D3F37",
    canvasText: "#FFFFFF",
    canvasSubtext: "#97A8A0",
    canvasWifiBg: "#1B2722",
    canvasWifiBorder: "#2D3F37",
    canvasWifiText: "#D6A85F",
    previewDot: "bg-[#121815]",
  },
  {
    id: "minimal",
    name: "Ivory Minimalist",
    badge: "Clean Slate",
    cardBg: "bg-white",
    border: "border-slate-300",
    headerBg: "bg-slate-900 text-white",
    accentBadge: "bg-slate-100 text-slate-800 border-slate-300",
    qrFrame: "border-slate-200 bg-white",
    textColor: "text-slate-900",
    subtextColor: "text-slate-500",
    wifiBg: "bg-slate-50 border-slate-200 text-slate-700",
    // Canvas colors
    canvasCardBg: "#FFFFFF",
    canvasHeaderBg: "#0F172A",
    canvasBorder: "#CBD5E1",
    canvasText: "#0F172A",
    canvasSubtext: "#64748B",
    canvasWifiBg: "#F8FAFC",
    canvasWifiBorder: "#E2E8F0",
    canvasWifiText: "#334155",
    previewDot: "bg-slate-900",
  },
  {
    id: "sunset",
    name: "Sunset Bistro",
    badge: "Warm Tuscan",
    cardBg: "bg-white",
    border: "border-amber-400",
    headerBg: "bg-gradient-to-r from-amber-600 to-rose-600 text-white",
    accentBadge: "bg-amber-50 text-amber-800 border-amber-200",
    qrFrame: "border-amber-200 bg-amber-50/40",
    textColor: "text-stone-900",
    subtextColor: "text-stone-600",
    wifiBg: "bg-amber-50/60 border-amber-200 text-amber-900",
    // Canvas colors
    canvasCardBg: "#FFFFFF",
    canvasHeaderBg: "gradient",
    canvasBorder: "#F59E0B",
    canvasText: "#1C1917",
    canvasSubtext: "#57534E",
    canvasWifiBg: "#FFFBEB",
    canvasWifiBorder: "#FDE68A",
    canvasWifiText: "#B45309",
    previewDot: "bg-gradient-to-r from-amber-500 to-rose-500",
  },
];

export default function CustomerQrStudioPage() {
  const [data, setData] = useState<any>(null);
  const [selectedTarget, setSelectedTarget] = useState<"MASTER" | "TABLE">("MASTER");
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [selectedThemeId, setSelectedThemeId] = useState<string>("emerald");

  // Customizable Cafe Metadata & Hook Badge
  const [cafeName, setCafeName] = useState("Bella Italia Pizzeria & Trattoria");
  const [cafeTagline, setCafeTagline] = useState("Authentic Wood-Fired Neapolitan Pizza & Artisan Pasta");
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [hookBadge, setHookBadge] = useState("🍕 Hot Off the Oven • Zero Wait");

  // Customer-friendly line
  const [headline, setHeadline] = useState("Scan, Crave & Savor! ✨");
  const [subtitle, setSubtitle] = useState("Browse our chef's handcrafted menu & order right from your phone.");

  // Visibility & Motion Toggles
  const [showTableNumber, setShowTableNumber] = useState(false);
  const [showWifi, setShowWifi] = useState(false);
  const [showSteps, setShowSteps] = useState(true);
  const [enableMotion, setEnableMotion] = useState(true);
  const [wifiSsid, setWifiSsid] = useState("BellaItalia_Guest");
  const [wifiPass, setWifiPass] = useState("Pasta123");

  // Custom QR Destination URL Override
  const [useCustomUrl, setUseCustomUrl] = useState(false);
  const [customUrl, setCustomUrl] = useState("");

  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [generatingCard, setGeneratingCard] = useState(false);
  const [renderedCardImageUrl, setRenderedCardImageUrl] = useState<string>("");
  const [previewTab, setPreviewTab] = useState<"LIVE" | "GRAPHIC">("LIVE");
  const [activeTab, setActiveTab] = useState<"SPLIT" | "CUSTOMIZE" | "PREVIEW">("SPLIT");
  const [showFullImageModal, setShowFullImageModal] = useState(false);

  const standeeRef = useRef<HTMLDivElement>(null);

  // Fetch initial restaurant & tables data
  const fetchQrData = async () => {
    try {
      const res = await fetch("/api/admin/qr");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.restaurant?.name) setCafeName(json.restaurant.name);
        if (json.restaurant?.tagline) setCafeTagline(json.restaurant.tagline);
        if (json.restaurant?.logoUrl) setLogoUrl(json.restaurant.logoUrl);
        if (json.tables?.length > 0 && !selectedTableId) {
          setSelectedTableId(json.tables[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to fetch QR metadata", e);
    }
  };

  useEffect(() => {
    fetchQrData();
  }, []);

  const currentTheme = THEMES.find((t) => t.id === selectedThemeId) || THEMES[0];
  const selectedTable = data?.tables?.find((t: any) => t.id === selectedTableId) || data?.tables?.[0];

  // Resolve active URL using live Vercel/production domain
  const slug = data?.restaurant?.slug || "bella-italia";
  const getBaseOrigin = () => {
    if (typeof window !== "undefined" && window.location?.origin && !window.location.origin.includes("localhost")) {
      return window.location.origin;
    }
    if (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("localhost")) {
      return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    }
    if (typeof window !== "undefined" && window.location?.origin) {
      return window.location.origin;
    }
    return "http://localhost:3000";
  };

  const baseOrigin = getBaseOrigin();
  const defaultMasterUrl = `${baseOrigin}/r/${slug}/menu`;
  const defaultTableUrl = `${baseOrigin}/r/${slug}/menu?table=${selectedTable?.qrSlug || "table-01"}`;

  const activeUrl = useCustomUrl && customUrl.trim()
    ? customUrl.trim()
    : selectedTarget === "MASTER"
    ? defaultMasterUrl
    : defaultTableUrl;

  // Instant Client-Side QR Generation
  useEffect(() => {
    if (!activeUrl) return;
    QRCode.toDataURL(activeUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: "#17231E",
        light: "#FFFFFF",
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error("Client QR generation error", err));
  }, [activeUrl, selectedTarget, selectedTableId, useCustomUrl, customUrl]);

  // MASTER CANVAS RENDERER: Generates 1200x1800 300 DPI COMPLETE Standee Card
  const renderStandeeCardToCanvas = async (): Promise<string | null> => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1800;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      const theme = THEMES.find((t) => t.id === selectedThemeId) || THEMES[0];

      // Outer Card Frame with Rounded Corners
      const r = 50;
      ctx.fillStyle = theme.canvasCardBg;
      ctx.strokeStyle = theme.canvasBorder;
      ctx.lineWidth = 14;

      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(1200 - r, 0);
      ctx.quadraticCurveTo(1200, 0, 1200, r);
      ctx.lineTo(1200, 1800 - r);
      ctx.quadraticCurveTo(1200, 1800, 1200 - r, 1800);
      ctx.lineTo(r, 1800);
      ctx.quadraticCurveTo(0, 1800, 0, 1800 - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.clip();

      // Top Header
      if (theme.id === "sunset") {
        const grad = ctx.createLinearGradient(0, 0, 1200, 410);
        grad.addColorStop(0, "#D97706");
        grad.addColorStop(1, "#E11D48");
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = theme.canvasHeaderBg;
      }
      ctx.fillRect(0, 0, 1200, 410);

      // Top Eye-Catching Hook Badge
      if (hookBadge) {
        ctx.save();
        ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
        const badgeW = Math.min(ctx.measureText(hookBadge).width + 50, 960);
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(600 - badgeW / 2, 24, badgeW, 40, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(hookBadge, 600, 44);
        ctx.restore();
      }

      // Logo or Crest
      let logoDrawn = false;
      if (logoUrl) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
            img.src = logoUrl;
          });
          ctx.save();
          ctx.beginPath();
          ctx.arc(600, 130, 46, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, 554, 84, 92, 92);
          ctx.restore();
          ctx.lineWidth = 5;
          ctx.strokeStyle = "rgba(255,255,255,0.4)";
          ctx.stroke();
          logoDrawn = true;
        } catch {
          logoDrawn = false;
        }
      }

      if (!logoDrawn) {
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath();
        ctx.arc(600, 130, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 40px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cafeName.charAt(0) || "🍽️", 600, 130);
      }

      // Cafe Name
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 44px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cafeName.toUpperCase(), 600, 225, 1080);

      // Tagline
      if (cafeTagline) {
        ctx.font = "bold 21px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fillText(cafeTagline.toUpperCase(), 600, 278, 1080);
      }

      // Optional Table Pill
      if (showTableNumber && selectedTarget === "TABLE") {
        const tableText = `TABLE ${selectedTable?.tableNumber || "01"} • ${selectedTable?.sectionName || "DINING"}`;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(400, 328, 400, 46, 23);
        ctx.fill();
        ctx.fillStyle = "#17231E";
        ctx.font = "bold 20px system-ui, sans-serif";
        ctx.fillText(tableText, 600, 351);
      }

      // Headline & Subtitle
      ctx.fillStyle = theme.canvasText;
      ctx.font = "900 46px system-ui, -apple-system, sans-serif";
      ctx.fillText(headline, 600, 485, 1080);

      ctx.fillStyle = theme.canvasSubtext;
      ctx.font = "500 24px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, 600, 542, 1080);

      // QR Code
      if (qrDataUrl) {
        const qrImg = new Image();
        await new Promise((res) => {
          qrImg.onload = res;
          qrImg.src = qrDataUrl;
        });

        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "rgba(0,0,0,0.08)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(310, 595, 580, 580, 40);
        ctx.fill();
        ctx.stroke();

        ctx.drawImage(qrImg, 340, 625, 520, 520);

        // Corner Scan Brackets
        ctx.strokeStyle = theme.id === "obsidian" ? "#D6A85F" : "#167C5A";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        // top-left
        ctx.beginPath();
        ctx.moveTo(330, 650);
        ctx.lineTo(330, 620);
        ctx.lineTo(360, 620);
        ctx.stroke();
        // top-right
        ctx.beginPath();
        ctx.moveTo(840, 620);
        ctx.lineTo(870, 620);
        ctx.lineTo(870, 650);
        ctx.stroke();
        // bottom-left
        ctx.beginPath();
        ctx.moveTo(330, 1120);
        ctx.lineTo(330, 1150);
        ctx.lineTo(360, 1150);
        ctx.stroke();
        // bottom-right
        ctx.beginPath();
        ctx.moveTo(840, 1150);
        ctx.lineTo(870, 1150);
        ctx.lineTo(870, 1120);
        ctx.stroke();

        ctx.fillStyle = "#17231E";
        ctx.beginPath();
        ctx.roundRect(450, 1150, 300, 44, 22);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 18px system-ui, sans-serif";
        ctx.fillText("⚡ SCAN WITH CAMERA", 600, 1173);
      }

      // Animated Scan-to-Order Flow Diagram (if enabled)
      if (showSteps) {
        ctx.strokeStyle = "rgba(0,0,0,0.08)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(80, 1245);
        ctx.lineTo(1120, 1245);
        ctx.stroke();

        const stepY = 1300;
        // Step 1: Scan QR
        ctx.font = "bold 23px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasText;
        ctx.fillText("📱 Scan QR", 200, stepY);
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("Open camera", 200, stepY + 30);

        // Arrow 1
        ctx.font = "bold 22px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("──▶", 355, stepY + 6);

        // Step 2: Pick & Customize
        ctx.font = "bold 23px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasText;
        ctx.fillText("📖 Customize", 500, stepY);
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("Add-ons & spice", 500, stepY + 30);

        // Arrow 2
        ctx.font = "bold 22px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("──▶", 655, stepY + 6);

        // Step 3: Instant Cart & GST
        ctx.font = "bold 23px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasText;
        ctx.fillText("🧾 Instant Cart", 800, stepY);
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("UPI & GST bill", 800, stepY + 30);

        // Arrow 3
        ctx.font = "bold 22px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("──▶", 945, stepY + 6);

        // Step 4: Served Fresh
        ctx.font = "bold 23px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasText;
        ctx.fillText("🍽️ Served Fresh", 1060, stepY);
        ctx.font = "18px system-ui, sans-serif";
        ctx.fillStyle = theme.canvasSubtext;
        ctx.fillText("Kitchen prep", 1060, stepY + 30);
      }

      // Optional Wi-Fi Section
      if (showWifi) {
        ctx.fillStyle = theme.canvasWifiBg;
        ctx.strokeStyle = theme.canvasWifiBorder;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(200, 1450, 800, 90, 30);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.canvasWifiText;
        ctx.font = "bold 24px system-ui, sans-serif";
        ctx.fillText("📶 Free Guest Wi-Fi", 600, 1485);

        ctx.font = "600 20px monospace";
        ctx.fillText(`SSID: ${wifiSsid}   •   Password: ${wifiPass}`, 600, 1518);
      }

      // Footer
      ctx.fillStyle = "rgba(100, 116, 139, 0.7)";
      ctx.font = "600 20px system-ui, sans-serif";
      ctx.fillText("Contactless Dining • Powered by RestaurantOS", 600, 1720);

      return canvas.toDataURL("image/png");
    } catch (err) {
      console.error("Canvas render error", err);
      return null;
    }
  };

  // Re-generate complete standee preview image whenever options change
  useEffect(() => {
    if (!qrDataUrl) return;
    const timeout = setTimeout(async () => {
      const url = await renderStandeeCardToCanvas();
      if (url) setRenderedCardImageUrl(url);
    }, 200);
    return () => clearTimeout(timeout);
  }, [
    qrDataUrl,
    selectedThemeId,
    cafeName,
    cafeTagline,
    logoUrl,
    hookBadge,
    headline,
    subtitle,
    showTableNumber,
    showWifi,
    showSteps,
    wifiSsid,
    wifiPass,
    selectedTarget,
    selectedTableId,
  ]);

  const handleCopyLink = () => {
    if (!activeUrl) return;
    navigator.clipboard.writeText(activeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // 1. DOWNLOAD COMPLETE STANDEE CARD IMAGE (PNG)
  const downloadCompleteCardPng = async () => {
    try {
      setGeneratingCard(true);
      const dataUrl = await renderStandeeCardToCanvas();
      if (!dataUrl) throw new Error("Could not render standee canvas");

      const downloadLink = document.createElement("a");
      downloadLink.download = `${cafeName.toLowerCase().replace(/[^a-z0-9]/g, "-")}-complete-standee.png`;
      downloadLink.href = dataUrl;
      downloadLink.click();
    } catch (err) {
      console.error(err);
      alert("Failed to export complete standee. Please try Print Complete Card instead.");
    } finally {
      setGeneratingCard(false);
    }
  };

  // 2. PRINT COMPLETE STANDEE CARD IMAGE (NOT JUST QR)
  const handlePrintCompleteImage = async () => {
    try {
      setGeneratingCard(true);
      const dataUrl = renderedCardImageUrl || (await renderStandeeCardToCanvas());
      if (!dataUrl) {
        window.print();
        return;
      }

      // Open a dedicated clean print window with the COMPLETE image centered
      const printWindow = window.open("", "_blank");
      if (!printWindow) {
        window.print();
        return;
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Print Complete Standee - ${cafeName}</title>
            <style>
              @page {
                size: auto;
                margin: 8mm;
              }
              body {
                margin: 0;
                padding: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 100vh;
                background-color: #ffffff;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              .standee-container {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 100%;
                height: 100%;
              }
              img {
                max-width: 100%;
                max-height: 96vh;
                width: auto;
                height: auto;
                object-fit: contain;
                border-radius: 20px;
                box-shadow: 0 10px 25px rgba(0,0,0,0.08);
              }
            </style>
          </head>
          <body>
            <div class="standee-container">
              <img src="${dataUrl}" alt="Complete Customer Standee Card" onload="window.focus(); window.print(); window.close();" />
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
    } catch (e) {
      console.error(e);
      window.print();
    } finally {
      setGeneratingCard(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="print:hidden bg-white p-5 rounded-3xl border border-borderline shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-brand-100 text-brand-700">
                <QrCode className="w-4 h-4" />
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                Customer QR Studio & Standee Generator
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
              Customer QR Menu & Complete Standee Studio
            </h1>
            <p className="text-xs text-muted max-w-2xl mt-0.5">
              Generates and prints the <strong>complete themed graphic standee card</strong> with cafe logo, custom menu QR, catchy emoji lines, and guest Wi-Fi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex bg-surface p-1 rounded-xl border border-borderline text-xs font-bold">
              <button
                onClick={() => setActiveTab("SPLIT")}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  activeTab === "SPLIT" ? "bg-white text-brand-700 shadow-xs" : "text-muted hover:text-charcoal"
                }`}
              >
                <span>🖼️ Split View</span>
              </button>
              <button
                onClick={() => setActiveTab("CUSTOMIZE")}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  activeTab === "CUSTOMIZE" ? "bg-white text-brand-700 shadow-xs" : "text-muted hover:text-charcoal"
                }`}
              >
                <span>⚙️ Controls</span>
              </button>
              <button
                onClick={() => setActiveTab("PREVIEW")}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  activeTab === "PREVIEW" ? "bg-white text-brand-700 shadow-xs" : "text-muted hover:text-charcoal"
                }`}
              >
                <span>📱 Card Only</span>
              </button>
            </div>

            {/* Complete Card Download Button */}
            <button
              onClick={downloadCompleteCardPng}
              disabled={generatingCard}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
              title="Download high-resolution 1200x1800 300 DPI complete card PNG"
            >
              <FileDown className="w-4 h-4 text-emerald-400" />
              <span>{generatingCard ? "Generating..." : "Download Complete Standee (PNG)"}</span>
            </button>

            {/* Complete Card Print Button */}
            <button
              onClick={handlePrintCompleteImage}
              disabled={generatingCard}
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors"
              title="Prints the complete standee graphic card (not just the QR square)"
            >
              <Printer className="w-4 h-4" />
              <span>Print Complete Card</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Controls */}
        <div
          className={`space-y-5 print:hidden ${
            activeTab === "PREVIEW" ? "hidden" : activeTab === "SPLIT" ? "md:col-span-7" : "md:col-span-12"
          }`}
        >
          {/* Section A: Visual Themes Gallery (Requested by user) */}
          <div className="bg-white p-5 rounded-3xl border border-borderline shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-brand-600" />
                <h3 className="text-sm font-bold text-charcoal">Select Standee Theme & Style</h3>
              </div>
              <span className="text-[10px] font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full">
                4 Luxury Themes
              </span>
            </div>
            <p className="text-[11px] text-muted">
              Click a theme to preview how the entire standee card, colors, frame, and accents change:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {THEMES.map((theme) => {
                const isSelected = selectedThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedThemeId(theme.id)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? "border-brand-600 bg-brand-50/50 shadow-md ring-2 ring-brand-500/20"
                        : "border-borderline hover:border-slate-300 bg-surface/40 hover:bg-white"
                    }`}
                  >
                    {/* Visual Color Swatch Header */}
                    <div className="w-full h-8 rounded-lg overflow-hidden border border-black/10 mb-2 relative flex items-center justify-center">
                      {theme.id === "emerald" && <div className="w-full h-full bg-[#167C5A]" />}
                      {theme.id === "obsidian" && <div className="w-full h-full bg-[#1B2722]" />}
                      {theme.id === "minimal" && <div className="w-full h-full bg-slate-900" />}
                      {theme.id === "sunset" && <div className="w-full h-full bg-gradient-to-r from-amber-600 to-rose-600" />}
                      <span className="absolute text-[10px] font-black text-white tracking-wider">
                        {theme.id === "emerald" ? "EMERALD" : theme.id === "obsidian" ? "OBSIDIAN" : theme.id === "minimal" ? "IVORY" : "SUNSET"}
                      </span>
                    </div>

                    <div>
                      <div className="font-extrabold text-xs text-charcoal flex items-center justify-between">
                        <span>{theme.name.split(" ")[0]}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-600" />}
                      </div>
                      <div className="text-[9px] font-semibold text-muted mt-0.5">{theme.badge}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section B: Cafe Logo & Branding */}
          <div className="bg-white p-5 rounded-3xl border border-borderline shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-brand-600" />
                <h3 className="text-sm font-bold text-charcoal">Cafe Logo & Branding</h3>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                Custom Logo Enabled
              </span>
            </div>

            {/* Logo URL Input & Live Thumbnail */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-charcoal block">
                Cafe / Restaurant Logo Image:
              </label>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-surface border-2 border-borderline flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                  {logoUrl ? (
                    <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl">🍽️</span>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Enter image URL or pick sample below"
                    className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-mono"
                  />
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-muted">Quick Sample Logos:</span>
                    {SAMPLE_LOGOS.map((sm, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLogoUrl(sm.url)}
                        className="text-[10px] font-semibold text-brand-700 hover:underline bg-brand-50 px-1.5 py-0.5 rounded"
                      >
                        {sm.label}
                      </button>
                    ))}
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl("")}
                        className="text-[10px] text-red-600 hover:underline"
                      >
                        Clear (Use Default)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Cafe Name & Tagline Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-borderline">
              <div>
                <label className="text-[11px] font-semibold text-charcoal block mb-1">
                  Cafe / Restaurant Name:
                </label>
                <input
                  type="text"
                  value={cafeName}
                  onChange={(e) => setCafeName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-bold"
                  placeholder="e.g. Bella Italia Pizzeria"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-charcoal block mb-1">
                  Tagline / Subtitle:
                </label>
                <input
                  type="text"
                  value={cafeTagline}
                  onChange={(e) => setCafeTagline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs text-muted"
                  placeholder="e.g. Authentic Wood-Fired Neapolitan Pizza"
                />
              </div>
            </div>
          </div>

          {/* Section C: QR Destination & Custom URL */}
          <div className="bg-white p-5 rounded-3xl border border-borderline shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-purple-600" />
                <h3 className="text-sm font-bold text-charcoal">QR Destination URL</h3>
              </div>
              <span className="text-[11px] font-semibold text-muted">Where customers land on scan</span>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setUseCustomUrl(false)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all ${
                    !useCustomUrl
                      ? "border-brand-600 bg-brand-50/50 shadow-xs"
                      : "border-borderline hover:border-slate-300 bg-surface/50"
                  }`}
                >
                  <div className="font-bold text-xs text-charcoal flex items-center justify-between">
                    <span>🌟 Official Customer Menu</span>
                    {!useCustomUrl && <span className="w-2 h-2 rounded-full bg-brand-600"></span>}
                  </div>
                  <p className="text-[10px] text-muted mt-1 leading-snug">
                    Auto routes to live menu /r/{slug}/menu
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUseCustomUrl(true);
                    if (!customUrl) setCustomUrl(defaultMasterUrl);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition-all ${
                    useCustomUrl
                      ? "border-brand-600 bg-brand-50/50 shadow-xs"
                      : "border-borderline hover:border-slate-300 bg-surface/50"
                  }`}
                >
                  <div className="font-bold text-xs text-charcoal flex items-center justify-between">
                    <span>🔗 Custom Destination URL</span>
                    {useCustomUrl && <span className="w-2 h-2 rounded-full bg-brand-600"></span>}
                  </div>
                  <p className="text-[10px] text-muted mt-1 leading-snug">
                    Enter custom website or landing page.
                  </p>
                </button>
              </div>

              {useCustomUrl ? (
                <div>
                  <label className="text-[11px] font-semibold text-charcoal block mb-1">
                    Enter Custom URL for QR:
                  </label>
                  <input
                    type="url"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="https://yourcafe.com/special-menu or https://instagram.com/yourcafe"
                    className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-mono bg-purple-50/30"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-3 pt-2 border-t border-borderline">
                  <span className="text-xs font-bold text-charcoal">Target:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedTarget("MASTER")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        selectedTarget === "MASTER"
                          ? "bg-brand-600 text-white"
                          : "bg-surface hover:bg-slate-200 text-charcoal"
                      }`}
                    >
                      General Menu (Entrance / Takeout)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTarget("TABLE")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        selectedTarget === "TABLE"
                          ? "bg-brand-600 text-white"
                          : "bg-surface hover:bg-slate-200 text-charcoal"
                      }`}
                    >
                      Dining Table Specific
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section D: Standee Elements & Visibility Toggles */}
          <div className="bg-white p-5 rounded-3xl border border-borderline shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-charcoal">Standee Elements & Optional Add-ons</h3>
            </div>

            <div className="space-y-3">
              {/* Toggle 1: Table Number */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-borderline">
                <div>
                  <div className="text-xs font-bold text-charcoal">Show Table Number Pill</div>
                  <p className="text-[10px] text-muted">
                    When off, the standee displays a clean luxury card without table identifiers.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTableNumber}
                    onChange={(e) => setShowTableNumber(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>

              {/* Toggle 2: Guest Wi-Fi */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-borderline">
                <div>
                  <div className="text-xs font-bold text-charcoal">Include Free Guest Wi-Fi Section</div>
                  <p className="text-[10px] text-muted">
                    Displays your restaurant Wi-Fi network & password at the bottom.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showWifi}
                    onChange={(e) => setShowWifi(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>

              {showWifi && (
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-brand-50/60 border border-brand-200 animate-in fade-in">
                  <div>
                    <label className="text-[10px] font-bold text-brand-900 block mb-1">
                      Wi-Fi Network Name (SSID):
                    </label>
                    <input
                      type="text"
                      value={wifiSsid}
                      onChange={(e) => setWifiSsid(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-brand-200 text-xs font-mono bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-brand-900 block mb-1">
                      Wi-Fi Password:
                    </label>
                    <input
                      type="text"
                      value={wifiPass}
                      onChange={(e) => setWifiPass(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-brand-200 text-xs font-mono bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Toggle 3: Scan-to-Order Visual Flow Diagram */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-borderline">
                <div>
                  <div className="text-xs font-bold text-charcoal flex items-center gap-1.5">
                    <span>Scan-to-Order Visual Flow Diagram</span>
                    <span className="text-[9px] font-extrabold bg-brand-50 text-brand-700 px-1.5 py-0.5 rounded border border-brand-200">
                      4 Steps
                    </span>
                  </div>
                  <p className="text-[10px] text-muted mt-0.5">
                    📱 Scan QR ──▶ 📖 Customize ──▶ 🧾 Instant Cart ──▶ 🍽️ Served Fresh
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSteps}
                    onChange={(e) => setShowSteps(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>

              {/* Toggle 4: Live Motion Preview */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-borderline">
                <div>
                  <div className="text-xs font-bold text-charcoal flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>Live Motion & Scan Animation</span>
                  </div>
                  <p className="text-[10px] text-muted mt-0.5">
                    Pulsing camera brackets around QR & flowing animated step connectors in live preview.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableMotion}
                    onChange={(e) => setEnableMotion(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Section E: Richer Hook Badges & Appetizing Copy */}
          <div className="bg-white p-5 rounded-3xl border border-borderline shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <h3 className="text-sm font-bold text-charcoal">Richer Hook Badges & Appetizing Copy</h3>
              </div>
              <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full">
                Appetite Hooks
              </span>
            </div>

            {/* Hook Badge Input & Presets */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-charcoal block">
                Top Hook Badge (Header Callout):
              </label>
              <input
                type="text"
                value={hookBadge}
                onChange={(e) => setHookBadge(e.target.value)}
                placeholder="e.g. 🍕 Hot Off the Oven • Zero Wait"
                className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-bold"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[10px] text-muted">Quick Badges:</span>
                {PRESET_HOOK_BADGES.map((b, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setHookBadge(b)}
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-all ${
                      hookBadge === b
                        ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                        : "bg-surface hover:bg-slate-200 text-charcoal border-borderline"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Headline & Subtitle Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-borderline">
              <div>
                <label className="text-[11px] font-semibold text-charcoal block mb-1">
                  Card Headline:
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-charcoal block mb-1">
                  Appetizing Subtitle:
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-borderline text-xs text-muted"
                />
              </div>
            </div>

            {/* Complete Preset Combinations */}
            <div className="space-y-1.5 pt-2 border-t border-borderline">
              <label className="text-[11px] font-semibold text-muted block">
                Recommended 1-Click Appetite Presets:
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {PRESET_CAPTIONS.map((cap, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (cap.badge) setHookBadge(cap.badge);
                      setHeadline(cap.headline);
                      setSubtitle(cap.subtitle);
                    }}
                    className={`text-left px-3 py-2 rounded-xl text-xs transition-all border ${
                      headline === cap.headline
                        ? "border-brand-500 bg-brand-50/60 font-semibold text-brand-900 shadow-xs"
                        : "border-borderline hover:bg-surface text-charcoal"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">
                        <span className="mr-1">{cap.emoji}</span> {cap.headline}
                      </span>
                      {cap.badge && (
                        <span className="text-[9px] font-medium text-brand-700 bg-brand-100/60 px-1.5 py-0.2 rounded-full">
                          {cap.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-muted mt-0.5 truncate">{cap.subtitle}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Authentic Standee Card Preview */}
        <div
          className={`sticky top-24 ${
            activeTab === "CUSTOMIZE" ? "hidden" : activeTab === "SPLIT" ? "md:col-span-5 block" : "md:col-span-12 block"
          }`}
        >
          {/* Action Header on Preview */}
          <div className="print:hidden flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-brand-600" />
                Standee Preview (4x6" Tent)
              </span>
              {/* Toggle between Live Card & High-Res Graphic */}
              <div className="flex bg-surface p-0.5 rounded-lg border border-borderline text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewTab("LIVE")}
                  className={`px-2 py-0.5 rounded ${
                    previewTab === "LIVE" ? "bg-white text-brand-700 shadow-xs" : "text-muted"
                  }`}
                >
                  Live Card
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("GRAPHIC")}
                  className={`px-2 py-0.5 rounded ${
                    previewTab === "GRAPHIC" ? "bg-white text-brand-700 shadow-xs" : "text-muted"
                  }`}
                >
                  High-Res Image
                </button>
              </div>

              {/* Quick Motion Toggle */}
              {previewTab === "LIVE" && (
                <button
                  type="button"
                  onClick={() => setEnableMotion(!enableMotion)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition-all ${
                    enableMotion
                      ? "bg-amber-50 text-amber-800 border-amber-300 shadow-xs"
                      : "bg-surface text-muted border-borderline hover:bg-slate-200"
                  }`}
                  title="Toggle live animated scan brackets and step flow"
                >
                  <Zap className={`w-3 h-3 ${enableMotion ? "text-amber-500 fill-amber-500" : "text-muted"}`} />
                  <span>{enableMotion ? "Motion ON" : "Motion OFF"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={downloadCompleteCardPng}
                disabled={generatingCard}
                className="text-[10px] font-bold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors"
                title="Download complete standee card PNG image"
              >
                <Download className="w-3 h-3" />
                <span>PNG</span>
              </button>
              <button
                onClick={handlePrintCompleteImage}
                disabled={generatingCard}
                className="text-[10px] font-bold text-white bg-brand-600 hover:bg-brand-700 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
                title="Print complete standee graphic"
              >
                <Printer className="w-3 h-3" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* TAB 1: LIVE INTERACTIVE CSS CARD */}
          {previewTab === "LIVE" ? (
            <div
              ref={standeeRef}
              id="printable-standee"
              className={`w-full max-w-sm mx-auto rounded-3xl border-4 ${currentTheme.border} ${currentTheme.cardBg} shadow-2xl overflow-hidden transition-all duration-300 relative print:fixed print:inset-0 print:m-auto print:border-2 print:border-black print:shadow-none print:w-[380px] print:max-w-[380px]`}
            >
              {/* Top Brand Header */}
              <div className={`py-5 px-6 text-center ${currentTheme.headerBg} relative`}>
                {/* Eye-Catching Top Hook Badge */}
                {hookBadge && (
                  <div className="mb-2.5 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-white/20 backdrop-blur border border-white/30 text-white text-[10px] font-extrabold tracking-wide uppercase shadow-xs">
                    <span>{hookBadge}</span>
                  </div>
                )}

                <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center overflow-hidden shadow-sm">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={cafeName}
                      className="w-full h-full object-cover"
                      onError={() => setLogoUrl("")}
                    />
                  ) : (
                    <span className="text-xl">🍽️</span>
                  )}
                </div>

                <h2 className="text-lg font-black tracking-tight uppercase leading-snug">
                  {cafeName}
                </h2>

                {cafeTagline && (
                  <p className="text-[10px] uppercase tracking-widest opacity-85 mt-0.5 font-medium px-2 leading-relaxed">
                    {cafeTagline}
                  </p>
                )}

                {showTableNumber && selectedTarget === "TABLE" && (
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-charcoal text-xs font-black shadow-md">
                    <span>TABLE {selectedTable?.tableNumber || "01"}</span>
                    <span className="text-muted text-[10px] font-normal">
                      • {selectedTable?.sectionName || "Dining Area"}
                    </span>
                  </div>
                )}
              </div>

              {/* Standee Body */}
              <div className="p-6 flex flex-col items-center text-center space-y-4">
                <div>
                  <h3 className={`text-base font-extrabold ${currentTheme.textColor} leading-tight`}>
                    {headline}
                  </h3>
                  <p className={`text-xs ${currentTheme.subtextColor} mt-1 max-w-[260px]`}>
                    {subtitle}
                  </p>
                </div>

                {/* High-Resolution QR Code with Pulsing Corner Brackets */}
                <div className={`p-4 rounded-3xl border-2 ${currentTheme.qrFrame} shadow-inner bg-white relative group`}>
                  {/* Pulsing Corner Brackets in Live Mode */}
                  {enableMotion && (
                    <>
                      <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-brand-500 rounded-tl-lg animate-pulse" />
                      <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-brand-500 rounded-tr-lg animate-pulse" />
                      <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-brand-500 rounded-bl-lg animate-pulse" />
                      <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-brand-500 rounded-br-lg animate-pulse" />
                    </>
                  )}

                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Digital Menu QR"
                      className="w-48 h-48 rounded-xl object-contain"
                    />
                  ) : (
                    <div className="w-48 h-48 flex items-center justify-center text-muted text-xs animate-pulse">
                      Rendering QR...
                    </div>
                  )}
                  <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 bg-charcoal text-white text-[9px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-md whitespace-nowrap flex items-center gap-1">
                    <span className="text-[10px]">⚡</span>
                    <span>Scan with Camera</span>
                  </div>
                </div>

                {/* Animated Scan-to-Order Visual Flow Diagram (4 Steps) */}
                {showSteps && (
                  <div className="w-full pt-3 pb-1 border-t border-black/5">
                    <div className="flex items-center justify-between text-[8px] sm:text-[9px]">
                      {/* Step 1: Scan QR */}
                      <div className="flex flex-col items-center flex-1 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-xs mb-1 transition-transform ${
                            enableMotion ? "hover:scale-110" : ""
                          } bg-brand-50 border border-brand-200`}
                        >
                          📱
                        </div>
                        <span className="font-extrabold text-charcoal truncate w-full text-center">Scan QR</span>
                        <span className="text-[8px] text-muted truncate">Open camera</span>
                      </div>

                      {/* Animated Connector 1 */}
                      <div className="flex items-center justify-center shrink-0 w-3.5 -mt-3">
                        {enableMotion ? (
                          <div className="flex items-center">
                            <span className="w-1 h-1 rounded-full bg-brand-500 animate-ping"></span>
                            <span className="text-[10px] text-brand-600 font-bold ml-0.5">›</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted font-bold">›</span>
                        )}
                      </div>

                      {/* Step 2: Pick & Customize */}
                      <div className="flex flex-col items-center flex-1 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-xs mb-1 transition-transform ${
                            enableMotion ? "hover:scale-110" : ""
                          } bg-amber-50 border border-amber-200`}
                        >
                          📖
                        </div>
                        <span className="font-extrabold text-charcoal truncate w-full text-center">Customize</span>
                        <span className="text-[8px] text-muted truncate">Pick add-ons</span>
                      </div>

                      {/* Animated Connector 2 */}
                      <div className="flex items-center justify-center shrink-0 w-3.5 -mt-3">
                        {enableMotion ? (
                          <div className="flex items-center">
                            <span className="w-1 h-1 rounded-full bg-amber-500 animate-ping"></span>
                            <span className="text-[10px] text-amber-600 font-bold ml-0.5">›</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted font-bold">›</span>
                        )}
                      </div>

                      {/* Step 3: Instant Cart & GST */}
                      <div className="flex flex-col items-center flex-1 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-xs mb-1 transition-transform ${
                            enableMotion ? "hover:scale-110" : ""
                          } bg-purple-50 border border-purple-200`}
                        >
                          🧾
                        </div>
                        <span className="font-extrabold text-charcoal truncate w-full text-center">Instant Cart</span>
                        <span className="text-[8px] text-muted truncate">UPI & GST</span>
                      </div>

                      {/* Animated Connector 3 */}
                      <div className="flex items-center justify-center shrink-0 w-3.5 -mt-3">
                        {enableMotion ? (
                          <div className="flex items-center">
                            <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping"></span>
                            <span className="text-[10px] text-emerald-600 font-bold ml-0.5">›</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted font-bold">›</span>
                        )}
                      </div>

                      {/* Step 4: Served Fresh */}
                      <div className="flex flex-col items-center flex-1 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm shadow-xs mb-1 transition-transform ${
                            enableMotion ? "hover:scale-110" : ""
                          } bg-emerald-50 border border-emerald-200`}
                        >
                          🍽️
                        </div>
                        <span className="font-extrabold text-charcoal truncate w-full text-center">Served Fresh</span>
                        <span className="text-[8px] text-muted truncate">Kitchen prep</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Wi-Fi Section */}
                {showWifi && (
                  <div
                    className={`w-full py-2.5 px-3 rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-center ${currentTheme.wifiBg}`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-[10px]">
                      <Wifi className="w-3.5 h-3.5 shrink-0" />
                      <span>Free Guest Wi-Fi</span>
                    </div>
                    <div className="font-mono text-[9px] font-medium opacity-90 mt-0.5">
                      <span>SSID: <strong>{wifiSsid}</strong></span>
                      <span className="mx-1.5 opacity-40">•</span>
                      <span>Pass: <strong>{wifiPass}</strong></span>
                    </div>
                  </div>
                )}

                <div className="text-[9px] text-muted/60 font-medium">
                  Contactless Dining • Powered by RestaurantOS
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: HIGH-RES RENDERED STANDALONE GRAPHIC IMAGE */
            <div className="w-full max-w-sm mx-auto flex flex-col items-center bg-white p-3 rounded-3xl border border-borderline shadow-xl">
              <div className="relative group cursor-pointer w-full" onClick={() => setShowFullImageModal(true)}>
                {renderedCardImageUrl ? (
                  <img
                    src={renderedCardImageUrl}
                    alt="High-Res Complete Standee Graphic"
                    className="w-full rounded-2xl shadow-md border border-slate-200 object-contain hover:scale-[1.01] transition-transform"
                  />
                ) : (
                  <div className="w-full h-96 rounded-2xl bg-slate-100 flex items-center justify-center text-muted text-xs animate-pulse">
                    Generating Standee Image...
                  </div>
                )}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex items-center justify-center">
                  <span className="bg-black/80 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                    <ZoomIn className="w-3.5 h-3.5" /> Click to Zoom
                  </span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between w-full px-1 text-[11px] text-muted">
                <span>1200 × 1800 px • 300 DPI</span>
                <span className="font-bold text-emerald-600">Print-Ready Graphic</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Zoom Modal for Complete Standee Image */}
      {showFullImageModal && renderedCardImageUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur flex items-center justify-center p-4">
          <div className="relative max-w-md w-full max-h-[90vh] flex flex-col items-center bg-transparent">
            <button
              onClick={() => setShowFullImageModal(false)}
              className="absolute -top-10 right-0 text-white hover:text-slate-200 text-sm font-bold bg-white/20 px-3 py-1 rounded-full"
            >
              ✕ Close
            </button>
            <img
              src={renderedCardImageUrl}
              alt="Complete Standee Full Preview"
              className="max-h-[80vh] w-auto rounded-3xl shadow-2xl object-contain border-2 border-white/30"
            />
            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={downloadCompleteCardPng}
                className="px-4 py-2 rounded-xl bg-white text-charcoal font-bold text-xs shadow flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Download PNG
              </button>
              <button
                onClick={handlePrintCompleteImage}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs shadow flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Standee
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global CSS for Print */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          *, *::before, *::after {
            animation: none !important;
            transition: none !important;
          }
          #printable-standee {
            position: fixed !important;
            inset: 0 !important;
            margin: auto !important;
            box-shadow: none !important;
            border: 2px solid #167c5a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
