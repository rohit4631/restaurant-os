"use client";

/**
 * Browser-side Menu Media Extractor
 * - Image OCR via Tesseract.js (with canvas preprocessing)
 * - PDF text extraction + scanned PDF page rendering via pdfjs-dist
 * - Video keyframe extraction + frame deduplication via HTML5 <video> & <canvas>
 */

export type OcrLanguage = "eng" | "eng+hin" | "eng+pan";

export interface ProgressCallback {
  (percent: number, statusMessage: string): void;
}

/**
 * Upscale/normalize image on canvas for sharper OCR when needed
 */
async function preprocessImageForOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 2200;
      const minWidth = 1000;
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width < minWidth && width > 0) {
        const scale = Math.min(2, minWidth / width);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      } else if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Run Tesseract OCR on one or more image data URLs, reusing a single worker.
 */
export async function ocrImagesWithTesseract(
  imageDataUrls: string[],
  lang: OcrLanguage = "eng",
  onProgress?: ProgressCallback
): Promise<string> {
  if (imageDataUrls.length === 0) return "";

  const { createWorker } = await import("tesseract.js");
  onProgress?.(5, `Initializing OCR engine (${lang})...`);

  const worker = await createWorker(lang, 1, {
    logger: (m: any) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(m.progress * 100), "Reading text from menu image...");
      }
    },
  });

  try {
    const allLines: string[] = [];
    const seenLines = new Set<string>();

    for (let i = 0; i < imageDataUrls.length; i++) {
      onProgress?.(
        Math.round(((i + 0.1) / imageDataUrls.length) * 100),
        `Running OCR on ${imageDataUrls.length > 1 ? `frame/page ${i + 1} of ${imageDataUrls.length}` : "image"}...`
      );
      const prepared = await preprocessImageForOcr(imageDataUrls[i]);
      const {
        data: { text },
      } = await worker.recognize(prepared);

      const lines = text
        .split(/\r?\n/)
        .map((l: string) => l.trim())
        .filter((l: string) => l.length > 0);

      for (const line of lines) {
        const key = line.toLowerCase().replace(/\s+/g, " ");
        if (!seenLines.has(key)) {
          seenLines.add(key);
          allLines.push(line);
        }
      }
    }

    onProgress?.(100, "OCR extraction complete.");
    return allLines.join("\n");
  } finally {
    await worker.terminate();
  }
}

/**
 * Extract text (or rendered page images for scanned PDFs) from a PDF file.
 */
export async function extractFromPdfFile(
  file: File,
  onProgress?: ProgressCallback
): Promise<{ text: string; pageImages: string[]; isScanned: boolean }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  onProgress?.(10, "Loading PDF document...");
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;

  const maxPages = Math.min(pdf.numPages, 6);
  const textPages: string[] = [];
  const pageImages: string[] = [];

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    onProgress?.(
      Math.round((pageNum / maxPages) * 80),
      `Reading PDF page ${pageNum} of ${maxPages}...`
    );
    const page = await pdf.getPage(pageNum);

    // 1. Extract digital text grouped by Y-coordinate to preserve rows (Dish Name + Price)
    const content = await page.getTextContent();
    const rows = new Map<number, Array<{ x: number; str: string }>>();

    for (const item of content.items as any[]) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round((item.transform?.[5] || 0) / 4) * 4;
      const x = item.transform?.[4] || 0;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y)!.push({ x, str: item.str });
    }

    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    const pageLines = sortedYs.map((y) => {
      const cols = rows.get(y)!.sort((a, b) => a.x - b.x);
      return cols.map((c) => c.str).join(" ").replace(/\s{2,}/g, " ").trim();
    });
    textPages.push(pageLines.join("\n"));

    // 2. Render page to canvas for preview / Vision / OCR fallback
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
      pageImages.push(canvas.toDataURL("image/jpeg", 0.9));
    }
  }

  const combinedText = textPages.join("\n").trim();
  const isScanned = combinedText.replace(/\s+/g, "").length < 25;
  onProgress?.(100, isScanned ? "Scanned PDF detected, ready for OCR." : "PDF text extracted.");

  return {
    text: combinedText,
    pageImages,
    isScanned,
  };
}

/**
 * Compute a compact 16x16 grayscale signature to deduplicate near-identical video frames.
 */
function getFrameSignature(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): number[] {
  const small = document.createElement("canvas");
  small.width = 16;
  small.height = 16;
  const sCtx = small.getContext("2d");
  if (!sCtx) return [];
  sCtx.drawImage(ctx.canvas, 0, 0, width, height, 0, 0, 16, 16);
  const data = sCtx.getImageData(0, 0, 16, 16).data;
  const sig: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    sig.push(Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]));
  }
  return sig;
}

function isNearDuplicateFrame(sigA: number[], sigB: number[]): boolean {
  if (sigA.length === 0 || sigA.length !== sigB.length) return false;
  let diff = 0;
  for (let i = 0; i < sigA.length; i++) {
    diff += Math.abs(sigA[i] - sigB[i]);
  }
  const avgDiff = diff / sigA.length;
  return avgDiff < 8; // less than 8/255 average brightness change
}

/**
 * Extract distinct keyframes from an uploaded MP4/MOV/WEBM video file.
 */
export async function extractFramesFromVideoFile(
  file: File,
  maxFrames = 6,
  onProgress?: ProgressCallback
): Promise<string[]> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Timed out loading video metadata.")), 15000);
      video.onloadedmetadata = () => {
        clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("Could not decode video file. Try MP4 or WebM format."));
      };
      video.src = objectUrl;
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
    const sampleCount = Math.min(maxFrames + 2, Math.max(2, Math.ceil(duration / 1.5)));
    const timestamps: number[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const t =
        sampleCount === 1
          ? 0
          : Math.min(duration - 0.1, 0.15 + (i * (duration - 0.3)) / (sampleCount - 1));
      timestamps.push(Math.max(0, t));
    }

    const scale = Math.min(1, 1440 / Math.max(video.videoWidth || 1280, 1));
    const width = Math.max(320, Math.round((video.videoWidth || 1280) * scale));
    const height = Math.max(240, Math.round((video.videoHeight || 720) * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");

    const frames: string[] = [];
    let lastSig: number[] = [];

    for (let i = 0; i < timestamps.length && frames.length < maxFrames; i++) {
      onProgress?.(
        Math.round(((i + 1) / timestamps.length) * 100),
        `Extracting video frame ${i + 1} of ${timestamps.length}...`
      );

      await new Promise<void>((resolve) => {
        const seekTimeout = setTimeout(resolve, 3000);
        video.onseeked = () => {
          clearTimeout(seekTimeout);
          resolve();
        };
        video.currentTime = timestamps[i];
      });

      ctx.drawImage(video, 0, 0, width, height);
      const sig = getFrameSignature(ctx, width, height);
      if (lastSig.length === 0 || !isNearDuplicateFrame(lastSig, sig)) {
        frames.push(canvas.toDataURL("image/jpeg", 0.9));
        lastSig = sig;
      }
    }

    if (frames.length === 0) {
      ctx.drawImage(video, 0, 0, width, height);
      frames.push(canvas.toDataURL("image/jpeg", 0.9));
    }

    return frames;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Convert a File (image) to a data URL
 */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}
