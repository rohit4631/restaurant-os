"use client";

import { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Upload,
  FileText,
  Video,
  Image as ImageIcon,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  ArrowRight,
  Loader2,
  Check,
  X,
  RotateCcw,
} from "lucide-react";
import {
  extractFromPdfFile,
  extractFramesFromVideoFile,
  ocrImagesWithTesseract,
  readFileAsDataUrl,
  OcrLanguage,
} from "@/lib/client-menu-extractor";

type InputMode = "IMAGE" | "VIDEO" | "TEXT";

export default function AiMenuImportPage() {
  const [fileType, setFileType] = useState<InputMode>("IMAGE");
  const [ocrLang, setOcrLang] = useState<OcrLanguage>("eng");
  const [hasVisionKey, setHasVisionKey] = useState(false);

  // Selected file & previews
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>("");
  const [extractedFrames, setExtractedFrames] = useState<string[]>([]);
  const [rawText, setRawText] = useState("");

  // Processing state
  const [analyzing, setAnalyzing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressMsg, setProgressMsg] = useState("");
  const [publishing, setPublishing] = useState(false);

  // Results & feedback
  const [jobResult, setJobResult] = useState<any>(null);
  const [extractedItems, setExtractedItems] = useState<any[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/admin/menu/ai-import")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.hasVisionKey === "boolean") {
          setHasVisionKey(data.hasVisionKey);
        }
      })
      .catch(() => {});
  }, []);

  // Clean up object URL on unmount or video change
  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    };
  }, [videoPreviewUrl]);

  const clearMediaSelection = () => {
    setSelectedFile(null);
    setImagePreviews([]);
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoPreviewUrl("");
    setExtractedFrames([]);
    setErrorMsg("");
    setFeedbackMsg("");
    setProgressPct(0);
    setProgressMsg("");
  };

  const handleModeSwitch = (mode: InputMode) => {
    setFileType(mode);
    setErrorMsg("");
    setFeedbackMsg("");
  };

  // Preset sample menu text for quick realistic demonstration
  const loadSampleHindiEnglishMenu = () => {
    setFileType("TEXT");
    clearMediaSelection();
    setRawText(`*** THE HERITAGE PUNJABI DHABA & BISTRO MENU ***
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
Kesari Phirni in Clay Pot - ₹150`);
  };

  const handleImageOrPdfSelect = async (file: File) => {
    clearMediaSelection();
    setSelectedFile(file);
    setErrorMsg("");

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (isPdf) {
      try {
        setProgressMsg("Rendering PDF preview...");
        const pdfData = await extractFromPdfFile(file, (pct, msg) => {
          setProgressPct(pct);
          setProgressMsg(msg);
        });
        setImagePreviews(pdfData.pageImages);
        if (!pdfData.isScanned && pdfData.text.trim()) {
          setRawText(pdfData.text);
        }
        setProgressPct(0);
        setProgressMsg("");
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to read PDF file.");
        setProgressPct(0);
        setProgressMsg("");
      }
    } else {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        setImagePreviews([dataUrl]);
      } catch (err: any) {
        setErrorMsg(err.message || "Failed to load image preview.");
      }
    }
  };

  const handleVideoSelect = async (file: File) => {
    clearMediaSelection();
    setSelectedFile(file);
    setErrorMsg("");
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);

    try {
      setProgressMsg("Extracting keyframes from video...");
      const frames = await extractFramesFromVideoFile(file, 6, (pct, msg) => {
        setProgressPct(pct);
        setProgressMsg(msg);
      });
      setExtractedFrames(frames);
      setProgressPct(0);
      setProgressMsg("");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to extract frames from video.");
      setProgressPct(0);
      setProgressMsg("");
    }
  };

  const dataUrlToMediaPart = (dataUrl: string) => {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    return { mimeType: match[1], data: match[2] };
  };

  const handleStartAnalysis = async () => {
    setAnalyzing(true);
    setErrorMsg("");
    setFeedbackMsg("");
    setProgressPct(5);
    setProgressMsg("Preparing menu input...");

    try {
      let textToSend = rawText.trim();
      let mediaParts: Array<{ mimeType: string; data: string }> = [];

      if (fileType === "IMAGE") {
        if (!selectedFile && !textToSend) {
          throw new Error("Please upload a menu photo or PDF scan first.");
        }

        const imagesToProcess = imagePreviews;

        // If server has Gemini Vision key, send images directly; otherwise run local Tesseract OCR
        if (hasVisionKey && imagesToProcess.length > 0 && !textToSend) {
          setProgressPct(40);
          setProgressMsg("Sending menu image(s) to AI Vision...");
          mediaParts = imagesToProcess
            .map(dataUrlToMediaPart)
            .filter((x): x is { mimeType: string; data: string } => x !== null);
        } else if (!textToSend && imagesToProcess.length > 0) {
          textToSend = await ocrImagesWithTesseract(imagesToProcess, ocrLang, (pct, msg) => {
            setProgressPct(Math.max(10, Math.min(85, pct)));
            setProgressMsg(msg);
          });
          setRawText(textToSend);
        }
      } else if (fileType === "VIDEO") {
        if (!selectedFile && extractedFrames.length === 0 && !textToSend) {
          throw new Error("Please upload a menu video recording first.");
        }

        let frames = extractedFrames;
        if (frames.length === 0 && selectedFile) {
          frames = await extractFramesFromVideoFile(selectedFile, 6, (pct, msg) => {
            setProgressPct(Math.round(pct * 0.4));
            setProgressMsg(msg);
          });
          setExtractedFrames(frames);
        }

        if (hasVisionKey && frames.length > 0 && !textToSend) {
          setProgressPct(50);
          setProgressMsg(`Analyzing ${frames.length} video keyframes with AI Vision...`);
          mediaParts = frames
            .map(dataUrlToMediaPart)
            .filter((x): x is { mimeType: string; data: string } => x !== null);
        } else if (!textToSend && frames.length > 0) {
          textToSend = await ocrImagesWithTesseract(frames, ocrLang, (pct, msg) => {
            setProgressPct(40 + Math.round(pct * 0.45));
            setProgressMsg(msg);
          });
          setRawText(textToSend);
        }
      } else {
        // TEXT mode
        if (!textToSend) {
          throw new Error("Please paste menu text or click 'Load Sample Printed Menu'.");
        }
      }

      if (!textToSend && mediaParts.length === 0) {
        throw new Error(
          "Could not extract any readable text from this file. Try a sharper, well-lit photo or paste the text directly."
        );
      }

      setProgressPct(90);
      setProgressMsg("Structuring dishes, categories & prices...");

      const res = await fetch("/api/admin/menu/ai-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: textToSend,
          fileType,
          fileName: selectedFile?.name || (fileType === "TEXT" ? "pasted-menu.txt" : "menu-upload"),
          mediaParts: mediaParts.length > 0 ? mediaParts : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.rawText && !rawText) setRawText(data.rawText);
        throw new Error(data.error || "AI parsing failed");
      }

      setJobResult(data);
      setExtractedItems(data.items || []);
      if (data.rawText && !rawText) setRawText(data.rawText);
      setProgressPct(100);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process menu.");
    } finally {
      setAnalyzing(false);
      setProgressPct(0);
      setProgressMsg("");
    }
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const updated = [...extractedItems];
    updated[index] = { ...updated[index], [field]: value };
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
    setErrorMsg("");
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
      setTimeout(() => {
        window.location.href = "/admin/menu";
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const canSubmit =
    !analyzing &&
    ((fileType === "IMAGE" && (Boolean(selectedFile) || imagePreviews.length > 0 || Boolean(rawText.trim()))) ||
      (fileType === "VIDEO" && (Boolean(selectedFile) || extractedFrames.length > 0 || Boolean(rawText.trim()))) ||
      (fileType === "TEXT" && Boolean(rawText.trim())));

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
            Upload images, PDF scans, or video captures. Our multilingual AI & OCR engine extracts categories, dish names, Indian rupee prices, descriptions, and dietary tags.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {feedbackMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Workflow Step 1: Input / Upload */}
      {!jobResult && (
        <div className="bg-white rounded-2xl border border-borderline p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-charcoal">Step 1: Upload or Paste Menu</h2>
              <p className="text-xs text-muted">
                Accepts JPG, PNG, WEBP, PDF, MP4/MOV videos, and raw text with multilingual support (English, Hindi, Punjabi)
              </p>
            </div>

            <div className="flex items-center gap-2">
              {fileType !== "TEXT" && (
                <select
                  value={ocrLang}
                  onChange={(e) => setOcrLang(e.target.value as OcrLanguage)}
                  aria-label="OCR Language"
                  className="px-3 py-1.5 rounded-xl bg-surface border border-borderline text-xs font-semibold text-charcoal"
                >
                  <option value="eng">OCR: English</option>
                  <option value="eng+hin">OCR: English + Hindi</option>
                  <option value="eng+pan">OCR: English + Punjabi</option>
                </select>
              )}

              <button
                type="button"
                onClick={loadSampleHindiEnglishMenu}
                className="px-3 py-1.5 rounded-xl bg-gold-100 hover:bg-gold-200 text-gold-800 font-bold text-xs border border-gold-300 transition-colors"
              >
                ⚡ Load Sample Printed Menu
              </button>
            </div>
          </div>

          {/* 3 Input Mode Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => handleModeSwitch("IMAGE")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "IMAGE"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs ring-1 ring-brand-600/20"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <ImageIcon className="w-5 h-5 text-brand-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Menu Photo or Scan</div>
              <div className="text-[11px] text-muted">JPG, PNG, WEBP, Scanned PDF</div>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch("VIDEO")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "VIDEO"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs ring-1 ring-brand-600/20"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <Video className="w-5 h-5 text-purple-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Video Recording</div>
              <div className="text-[11px] text-muted">MP4, MOV, WEBM frame extraction</div>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch("TEXT")}
              className={`p-4 rounded-xl border text-left transition-all ${
                fileType === "TEXT"
                  ? "border-brand-600 bg-brand-50/50 shadow-xs ring-1 ring-brand-600/20"
                  : "border-borderline hover:bg-surface"
              }`}
            >
              <FileText className="w-5 h-5 text-blue-600 mb-2" />
              <div className="font-bold text-xs text-charcoal">Raw OCR / Text Paste</div>
              <div className="text-[11px] text-muted">Direct unstructured input</div>
            </button>
          </div>

          {/* Mode 1: Photo / PDF Upload */}
          {fileType === "IMAGE" && (
            <div className="space-y-4">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageOrPdfSelect(file);
                }}
              />

              {!selectedFile ? (
                <div
                  onClick={() => imageInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageOrPdfSelect(file);
                  }}
                  className="border-2 border-dashed border-borderline hover:border-brand-500 rounded-2xl p-8 text-center cursor-pointer bg-surface/50 hover:bg-brand-50/20 transition-all"
                >
                  <Upload className="w-8 h-8 text-brand-600 mx-auto mb-2" />
                  <p className="text-sm font-bold text-charcoal">
                    Click to upload or drag & drop a Menu Photo or PDF
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Supports JPG, PNG, WEBP images and digital or scanned PDF menus
                  </p>
                </div>
              ) : (
                <div className="border border-borderline rounded-2xl p-4 bg-surface/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-charcoal">
                      <ImageIcon className="w-4 h-4 text-brand-600" />
                      <span>{selectedFile.name}</span>
                      <span className="text-muted font-normal">
                        ({(selectedFile.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearMediaSelection();
                        setRawText("");
                        if (imageInputRef.current) imageInputRef.current.value = "";
                      }}
                      className="text-xs text-red-600 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="flex gap-3 overflow-x-auto pb-1">
                      {imagePreviews.map((src, idx) => (
                        <img
                          key={idx}
                          src={src}
                          alt={`Menu preview ${idx + 1}`}
                          className="h-44 w-auto rounded-xl border border-borderline object-contain bg-white shadow-xs"
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Video Recording Upload */}
          {fileType === "VIDEO" && (
            <div className="space-y-4">
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleVideoSelect(file);
                }}
              />

              {!selectedFile ? (
                <div
                  onClick={() => videoInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleVideoSelect(file);
                  }}
                  className="border-2 border-dashed border-borderline hover:border-purple-500 rounded-2xl p-8 text-center cursor-pointer bg-surface/50 hover:bg-purple-50/20 transition-all"
                >
                  <Video className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-sm font-bold text-charcoal">
                    Click to upload or drag & drop a Menu Video Recording
                  </p>
                  <p className="text-xs text-muted mt-1">
                    Supports MP4, MOV, WEBM — automatically extracts distinct frames and runs OCR
                  </p>
                </div>
              ) : (
                <div className="border border-borderline rounded-2xl p-4 bg-surface/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-charcoal">
                      <Video className="w-4 h-4 text-purple-600" />
                      <span>{selectedFile.name}</span>
                      <span className="text-muted font-normal">
                        ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearMediaSelection();
                        setRawText("");
                        if (videoInputRef.current) videoInputRef.current.value = "";
                      }}
                      className="text-xs text-red-600 hover:underline flex items-center gap-1 font-semibold"
                    >
                      <X className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  {videoPreviewUrl && (
                    <video
                      src={videoPreviewUrl}
                      controls
                      className="w-full max-h-56 rounded-xl border border-borderline bg-black"
                    />
                  )}

                  {extractedFrames.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold text-muted uppercase tracking-wider mb-1.5">
                        Extracted Keyframes ({extractedFrames.length})
                      </p>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {extractedFrames.map((src, idx) => (
                          <img
                            key={idx}
                            src={src}
                            alt={`Keyframe ${idx + 1}`}
                            className="h-24 w-auto rounded-lg border border-borderline object-cover shrink-0"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mode 3: Raw Textarea (also shown as optional OCR preview/override when rawText is populated) */}
          {(fileType === "TEXT" || rawText.trim().length > 0) && (
            <div>
              <label className="block text-xs font-bold text-charcoal mb-1">
                {fileType === "TEXT"
                  ? "Menu Content / OCR Transcription"
                  : "Extracted Text (Editable before parsing)"}
              </label>
              <textarea
                rows={fileType === "TEXT" ? 8 : 5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste raw text, OCR dump, or click 'Load Sample Printed Menu' above..."
                className="w-full p-4 rounded-xl border border-borderline font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          )}

          {/* Progress bar */}
          {(analyzing || progressMsg) && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-brand-700">
                <span>{progressMsg || "Processing..."}</span>
                <span>{progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleStartAnalysis}
            disabled={!canSubmit}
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
              <div className="flex items-center gap-2 flex-wrap">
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

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setJobResult(null);
                  setExtractedItems([]);
                  setErrorMsg("");
                }}
                className="px-3 py-2 rounded-xl bg-surface hover:bg-slate-200 text-charcoal text-xs font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Re-scan</span>
              </button>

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
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateItem(idx, "name", e.target.value)}
                          className="w-full px-2 py-1 rounded-lg border border-borderline font-bold text-charcoal focus:bg-white"
                        />
                      </td>

                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.category}
                          onChange={(e) => handleUpdateItem(idx, "category", e.target.value)}
                          className="w-36 px-2 py-1 rounded-lg border border-borderline text-charcoal focus:bg-white"
                        />
                      </td>

                      <td className="py-2.5 px-4">
                        <select
                          value={item.foodType}
                          onChange={(e) => handleUpdateItem(idx, "foodType", e.target.value)}
                          className="px-2 py-1 rounded-lg border border-borderline text-[11px] font-semibold bg-white"
                        >
                          <option value="VEG">🟢 Veg</option>
                          <option value="NON_VEG">🔴 Non-Veg</option>
                          <option value="VEGAN">🌱 Vegan</option>
                          <option value="CONTAINS_EGG">🥚 Egg</option>
                        </select>
                      </td>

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

                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => handleUpdateItem(idx, "description", e.target.value)}
                          className="w-full min-w-[200px] px-2 py-1 rounded-lg border border-borderline text-muted focus:text-charcoal focus:bg-white"
                        />
                      </td>

                      <td className="py-2.5 px-4">
                        <span className="font-mono text-[11px] font-bold text-brand-700">
                          {Math.round((item.confidenceScore || 0.9) * 100)}%
                        </span>
                      </td>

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
