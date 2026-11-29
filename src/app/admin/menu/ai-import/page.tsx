"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Upload,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowRight,
  Loader2,
  HelpCircle,
  Eye,
  Check,
} from "lucide-react";

export default function AiMenuImportPage() {
  const [fileType, setFileType] = useState("IMAGE");
  const [rawText, setRawText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [jobResult, setJobResult] = useState<any>(null);
  const [extractedItems, setExtractedItems] = useState<any[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Preset sample menu text for quick realistic demonstration
  const loadSampleHindiEnglishMenu = () => {
    setRawText(`
*** THE HERITAGE PUNJABI DHABA & BISTRO MENU ***
Tandoori Starters
Paneer Malai Tikka - ₹320
Creamy charcoal grilled paneer cubes marinated in hung curd and cardamom. (Veg)

Murgh Tikka Angara - ₹420
Spicy boneless chicken thighs roasted in charcoal clay tandoor. (Non-Veg, Spicy)

Mushroom Kurkure - ₹290
Crispy fried wild mushrooms stuffed with cheese and jalapeños. (Veg)

Dal & Curries
Dhaba Dal Tadka - ₹240
Yellow arhar dal tempered with heeng, jeera, garlic and red whole chilies. (Vegan)

Kadhai Paneer Shahi - ₹360
Cottage cheese wok-tossed with fresh bell peppers, onion petals and pounded coriander. (Veg)

Butter Chicken Masala - ₹490
Tender smoked chicken in rich satin tomato gravy with dairy butter. (Non-Veg)

Clay Oven Breads
Butter Naan - ₹60
Lachha Paratha - ₹70
Garlic Cheese Naan - ₹110

Traditional Desserts
Gulab Jamun (2 pcs) - ₹120
Kesari Phirni in Clay Pot - ₹150
`);
  };

  const handleStartAnalysis = async () => {
    if (!rawText.trim()) return;
    setAnalyzing(true);
    setFeedbackMsg("");

    try {
      const res = await fetch("/api/admin/menu/ai-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText,
          fileType,
          fileName: "scanned_menu_sample.png",
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI parsing failed");

      setJobResult(data);
      setExtractedItems(data.items || []);
    } catch (err: any) {
      setFeedbackMsg(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const updated = [...extractedItems];
    updated[index] = { ...updated[index], [field]: value };
    // If owner updated uncertain price, clear review warning
    if (field === "basePrice" && Number(value) > 0) {
      updated[index].needsReview = false;
    }
    setExtractedItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    const updated = [...extractedItems];
    updated.splice(index, 1);
    setExtractedItems(updated);
  };

  const handleAddNewItem = () => {
    setExtractedItems([
      ...extractedItems,
      {
        id: `manual-${Date.now()}`,
        name: "New Handcrafted Dish",
        category: extractedItems[0]?.category || "Chef Specials",
        basePrice: 199,
        description: "Freshly prepared dish",
        foodType: "VEG",
        confidenceScore: 1.0,
        needsReview: false,
      },
    ]);
  };

  const handlePublishMenu = async () => {
    if (extractedItems.length === 0) return;
    setPublishing(true);
    setFeedbackMsg("");

    try {
      const res = await fetch("/api/admin/menu/ai-import", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: jobResult?.jobId,
          confirmedItems: extractedItems,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish");

      setFeedbackMsg(data.message || "Menu successfully published to live database!");
      // Reset after success
      setTimeout(() => {
        window.location.href = "/admin/menu";
      }, 1500);
    } catch (err: any) {
      setFeedbackMsg(err.message);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-brand-900 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-purple-200 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-gold-300" />
            <span>AI Physical Menu Digitization Engine</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Turn Paper Menus & Video Recordings into Digital Menus
          </h1>
          <p className="mt-1 text-xs text-purple-100/90 leading-relaxed">
            Upload images, PDF scans, or video captures. Our multilingual AI extracts categories, dish names, Indian rupee prices, descriptions, and dietary tags.
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Workflow Step 1: Input / Upload */}
      {!jobResult && (
        <div className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-charcoal">Step 1: Upload or Paste Menu</h2>
              <p className="text-xs text-muted">
                Accepts JPG, PNG, PDF, and video transcriptions with multilingual text support (English, Hindi, Punjabi)
              </p>
            </div>

            <button
              type="button"
              onClick={loadSampleHindiEnglishMenu}
              className="px-3 py-1.5 rounded-xl bg-gold-100 hover:bg-gold-200 text-gold-800 font-bold text-xs border border-gold-300 transition-colors"
            >
              ⚡ Load Sample Printed Menu
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setFileType("IMAGE")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "IMAGE"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <Upload className="w-5 h-5 text-brand-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Menu Photo or Scan</div>
              <div className="text-[11px] text-muted">JPG, PNG, WEBP, Scanned PDF</div>
            </button>

            <button
              type="button"
              onClick={() => setFileType("VIDEO")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "VIDEO"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <FileText className="w-5 h-5 text-purple-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Video Recording</div>
              <div className="text-[11px] text-muted">MP4, MOV frame extraction</div>
            </button>

            <button
              type="button"
              onClick={() => setFileType("TEXT")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "TEXT"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <FileText className="w-5 h-5 text-blue-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Raw OCR / Text Paste</div>
              <div className="text-[11px] text-muted">Direct unstructured input</div>
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-charcoal mb-1">
              Menu Content / OCR Transcription
            </label>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste raw text, OCR dump, or click 'Load Sample Printed Menu' above..."
              className="w-full p-4 rounded-xl border border-borderline font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <button
            onClick={handleStartAnalysis}
            disabled={analyzing || !rawText.trim()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-md shadow-brand-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {analyzing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{analyzing ? "AI Vision Engine Extracting Menu Items..." : "Process with AI Vision & OCR"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workflow Step 2 & 3: Human Verification Preview Table */}
      {jobResult && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-borderline p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-charcoal">
                  Step 2: Review & Confirm AI-Extracted Items
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                  {extractedItems.length} Dishes Extracted
                </span>
              </div>
              <p className="text-xs text-muted mt-0.5">
                Language Detected: <span className="font-semibold text-charcoal">{jobResult.languageDetected}</span> • Owner confirmation required before publishing.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddNewItem}
                className="px-3 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal text-xs font-semibold flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>

              <button
                type="button"
                onClick={handlePublishMenu}
                disabled={publishing}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-md shadow-brand-600/20 flex items-center gap-2 disabled:opacity-50"
              >
                {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                <span>{publishing ? "Publishing to Live Menu..." : "Approve & Publish to Menu"}</span>
              </button>
            </div>
          </div>

          {/* Editable Items Table */}
          <div className="bg-white rounded-2xl border border-borderline shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-muted uppercase font-bold text-[10px] tracking-wider border-b border-borderline">
                  <tr>
                    <th className="py-3 px-4">Dish Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Dietary</th>
                    <th className="py-3 px-4">Price (₹)</th>
                    <th className="py-3 px-4">Culinary Description</th>
                    <th className="py-3 px-4">AI Confidence</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderline">
                  {extractedItems.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      className={`hover:bg-surface/50 transition-colors ${
                        item.needsReview ? "bg-amber-50/40" : ""
                      }`}
                    >
                      {/* Name */}
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(idx, "name", e.target.value)}
                          className="w-full px-2 py-1 rounded-lg border border-borderline font-bold text-charcoal focus:bg-white"
                        />
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => handleUpdateItem(idx, "category", e.target.value)}
                          className="w-32 px-2 py-1 rounded-lg border border-borderline text-charcoal focus:bg-white"
                        />
                      </td>

                      {/* Dietary */}
                      <td className="py-2.5 px-4">
                        <select
                          value={item.foodType}
                          onChange={(e) => handleUpdateItem(idx, "foodType", e.target.value)}
                          className="px-2 py-1 rounded-lg border border-borderline text-[11px] font-semibold bg-white"
                        >
                          <option value="VEG">🟢 Veg</option>
                          <option value="NON_VEG">🔴 Non-Veg</option>
                          <option value="VEGAN">🌱 Vegan</option>
                        </select>
                      </td>

                      {/* Price with review badge */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted font-bold">₹</span>
                          <input
                            type="number"
                            value={item.basePrice}
                            onChange={(e) => handleUpdateItem(idx, "basePrice", e.target.value)}
                            className={`w-20 px-2 py-1 rounded-lg border font-extrabold text-charcoal focus:bg-white ${
                              item.needsReview
                                ? "border-amber-400 bg-amber-50 text-amber-900"
                                : "border-borderline"
                            }`}
                          />
                        </div>
                        {item.needsReview && (
                          <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-700 font-medium">
                            <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>Verify price</span>
                          </div>
                        )}
                      </td>

                      {/* Description */}
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleUpdateItem(idx, "description", e.target.value)}
                          className="w-full min-w-[200px] px-2 py-1 rounded-lg border border-borderline text-muted focus:text-charcoal focus:bg-white"
                        />
                      </td>

                      {/* AI Confidence */}
                      <td className="py-2.5 px-4">
                        <span className="font-mono text-[11px] font-bold text-brand-700">
                          {Math.round((item.confidenceScore || 0.9) * 100)}%
                        </span>
                      </td>

                      {/* Delete */}
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
