/**
 * AI-Powered Menu Digitizer Engine
 * Supports Multilingual OCR (English, Hindi, Punjabi) and Multimodal Vision extraction
 * Outputs structured categories, items, prices, dietary classifications, and review flags.
 */

export interface MediaPart {
  mimeType: string;
  data: string; // base64 without data: prefix
}

export interface ParsedMenuItem {
  id: string;
  name: string;
  originalText?: string;
  category: string;
  basePrice: number;
  description: string;
  foodType: "VEG" | "NON_VEG" | "VEGAN" | "CONTAINS_EGG";
  isSpicy?: boolean;
  confidenceScore: number;
  needsReview: boolean;
  reviewReason?: string;
}

export interface ParseMenuResult {
  languageDetected: string;
  categoriesDetected: string[];
  totalItems: number;
  items: ParsedMenuItem[];
  rawText?: string;
  engineUsed?: "gemini-vision" | "heuristic-ocr";
}

/**
 * Intelligent extraction from OCR text or Multimodal AI Vision (images, PDFs, video frames)
 */
export async function parseMenuContent(
  fileContent: string,
  fileType: string,
  fileName?: string,
  mediaParts?: MediaPart[]
): Promise<ParseMenuResult> {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  if (geminiApiKey && (fileContent.trim() || (mediaParts && mediaParts.length > 0))) {
    const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
    for (const model of models) {
      try {
        const parts: any[] = [
          {
            text: `You are an expert restaurant menu digitization AI.
Analyze the provided restaurant menu (${fileType}${fileName ? `, file: ${fileName}` : ""}) — it may be images, PDF pages, video frames, or raw OCR/pasted text in English, Hindi, or Punjabi.
Extract EVERY menu item accurately and return STRICT JSON matching this exact schema:
{
  "items": [
    {
      "name": "Clean Dish Name (without price or dietary tags)",
      "category": "Category Name (e.g. Tandoori Starters, Dal & Curries, Clay Oven Breads, Beverages)",
      "basePrice": 350,
      "description": "Short culinary description or ingredients if mentioned",
      "foodType": "VEG" | "NON_VEG" | "VEGAN" | "CONTAINS_EGG",
      "isSpicy": false,
      "confidenceScore": 0.95,
      "needsReview": false,
      "reviewReason": ""
    }
  ],
  "languageDetected": "English" | "Hindi & English" | "Punjabi & English" | "Multilingual",
  "categoriesDetected": ["Category1", "Category2"],
  "rawText": "Full transcribed menu text if extracted from image/video"
}
Rules:
- basePrice must be a pure number (e.g. 320, not "₹320"). If price is missing or unreadable, set basePrice to 0, needsReview to true, and explain in reviewReason.
- Deduplicate identical dishes if multiple video frames show overlapping sections.
- Classify Paneer/Tofu/Mushroom/Dal/Veg dishes accurately as VEG (not NON_VEG even if named Tikka/Masala).${fileContent.trim() ? `\n\nInput text:\n${fileContent}` : ""}`,
          },
        ];

        if (mediaParts && mediaParts.length > 0) {
          for (const media of mediaParts.slice(0, 8)) {
            parts.push({
              inlineData: {
                mimeType: media.mimeType,
                data: media.data,
              },
            });
          }
        }

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.1,
              },
            }),
          }
        );

        if (response.ok) {
          const json = await response.json();
          const candidateText = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (candidateText) {
            const cleanedJson = candidateText
              .replace(/^```json\s*/i, "")
              .replace(/^```\s*/i, "")
              .replace(/\s*```$/i, "")
              .trim();
            const parsed = JSON.parse(cleanedJson);
            const itemsWithIds: ParsedMenuItem[] = (parsed.items || []).map(
              (it: any, idx: number) => {
                const price = Number(it.basePrice) || 0;
                return {
                  id: `ai-item-${Date.now()}-${idx}`,
                  name: String(it.name || "Untitled Dish").trim(),
                  category: String(it.category || "Chef's Specials").trim(),
                  basePrice: price,
                  description: String(it.description || "").trim(),
                  foodType: normalizeFoodType(it.foodType),
                  isSpicy: Boolean(it.isSpicy),
                  confidenceScore: Number(it.confidenceScore) || 0.94,
                  needsReview: Boolean(it.needsReview) || price <= 0,
                  reviewReason:
                    it.reviewReason || (price <= 0 ? "Price missing or unreadable, please verify." : undefined),
                };
              }
            );

            if (itemsWithIds.length > 0) {
              const cats = Array.from(new Set(itemsWithIds.map((i) => i.category)));
              return {
                languageDetected: parsed.languageDetected || "Multilingual",
                categoriesDetected: parsed.categoriesDetected?.length ? parsed.categoriesDetected : cats,
                totalItems: itemsWithIds.length,
                items: itemsWithIds,
                rawText: parsed.rawText || fileContent,
                engineUsed: "gemini-vision",
              };
            }
          }
        }
      } catch (err) {
        console.warn(`Gemini (${model}) call failed, trying next/fallback:`, err);
      }
    }
  }

  // Robust Native Heuristic Parser (Supports Hindi, Punjabi, and English formats)
  return parseWithHeuristicEngine(fileContent);
}

function normalizeFoodType(val: any): "VEG" | "NON_VEG" | "VEGAN" | "CONTAINS_EGG" {
  const upper = String(val || "VEG").toUpperCase().replace(/[\s-]/g, "_");
  if (upper === "NON_VEG" || upper === "NONVEG") return "NON_VEG";
  if (upper === "VEGAN") return "VEGAN";
  if (upper === "CONTAINS_EGG" || upper === "EGG") return "CONTAINS_EGG";
  return "VEG";
}

const KNOWN_CATEGORY_KEYWORDS = [
  "starter", "appetizer", "tandoor", "soup", "salad", "main course", "curry", "curries",
  "dal", "daal", "bread", "roti", "naan", "paratha", "rice", "biryani", "pulao",
  "pizza", "pasta", "burger", "sandwich", "chinese", "asian", "noodle", "momo",
  "thali", "combo", "dessert", "sweet", "ice cream", "beverage", "drink", "mocktail",
  "cocktail", "shake", "smoothie", "coffee", "tea", "chai", "lassi", "breakfast",
  "snack", "chaat", "side", "special", "grill", "seafood", "platter", "kebab", "rolls",
];

const MEAT_KEYWORDS = [
  "chicken", "mutton", "fish", "prawn", "prawns", "shrimp", "lamb", "goat",
  "keema", "murgh", "murg", "gosht", "meat", "pepperoni", "bacon", "ham",
  "turkey", "duck", "crab", "lobster", "salmon", "tuna", "machli", "pomfret",
  "surmai", "tangdi", "seekh", "rogan josh",
];

const VEG_ANCHOR_KEYWORDS = [
  "paneer", "tofu", "mushroom", "aloo", "gobi", "palak", "dal", "daal",
  "chana", "rajma", "soya", "veg", "vegetable", "margherita", "cheese",
  "bhindi", "baingan", "matar", "corn", "broccoli", "kadhai paneer",
  "malai kofta", "gulab jamun", "phirni", "rasmalai", "naan", "roti", "paratha",
];

const SPICY_KEYWORDS = [
  "spicy", "chili", "chilli", "chilies", "chillies", "hot", "angara",
  "mirchi", "schezwan", "peri peri", "vindaloo", "kolhapuri", "teekha", "fiery",
];

function isBannerOrNoise(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length < 2) return true;
  // Purely decorative symbols
  if (/^[\*\=\-\_\~\#\.\|\s]+$/.test(trimmed)) return true;
  // Wrapped in *** ... *** or === ... ===
  if (/^[\*\=\-]{2,}.*[\*\=\-]{2,}$/.test(trimmed)) return true;
  // Restaurant header / page number / contact info
  if (/^(page\s*\d+|gstin|fssai|ph:|tel:|www\.|http)/i.test(trimmed)) return true;
  return false;
}

function extractPriceFromLine(line: string): { price: number; matchedToken: string } | null {
  // 1. Explicit currency symbol before number: ₹320, Rs. 320, INR 320, $12.50
  const prefixCurrency = line.match(/(?:₹|rs\.?|inr|\$)\s*([0-9]{1,5}(?:\.[0-9]{1,2})?)(?:\s*\/-)?/i);
  if (prefixCurrency) {
    return { price: parseFloat(prefixCurrency[1]), matchedToken: prefixCurrency[0] };
  }

  // 2. Explicit currency/suffix after number: 320/-, 320 INR, 320 Rs, 320₹
  const suffixCurrency = line.match(/([0-9]{1,5}(?:\.[0-9]{1,2})?)\s*(?:₹|rs\.?|inr|\/-)/i);
  if (suffixCurrency) {
    return { price: parseFloat(suffixCurrency[1]), matchedToken: suffixCurrency[0] };
  }

  // 3. Trailing price at end of line (e.g. "Paneer Tikka - 320" or "Butter Naan   60" or "Dosa .... 140")
  // Avoid matching "(2 pcs)" or "500ml" or "12 inch"
  const trailingPrice = line.match(/(?:[\s\-\–\—\:\.\|]{1,})([0-9]{2,5}(?:\.[0-9]{1,2})?)\s*$/);
  if (trailingPrice) {
    const before = line.slice(0, trailingPrice.index).trim();
    if (before.length >= 2 && !/\($/.test(before)) {
      return { price: parseFloat(trailingPrice[1]), matchedToken: trailingPrice[0] };
    }
  }

  return null;
}

function isLikelyCategoryHeader(line: string): boolean {
  const trimmed = line.trim();
  if (isBannerOrNoise(trimmed)) return false;
  if (extractPriceFromLine(trimmed)) return false;
  if (trimmed.length < 3 || trimmed.length > 45) return false;
  // Exclude parenthetical tags or sentences ending with period
  if (/^\(.*\)$/.test(trimmed)) return false;
  if (/[.!?]$/.test(trimmed)) return false;
  // Exclude lines with lots of digits
  if (/\d/.test(trimmed)) return false;

  const lower = trimmed.toLowerCase().replace(/[:\-]+$/, "").trim();

  // Matches known restaurant section keywords
  if (KNOWN_CATEGORY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return true;
  }

  // Ends with colon, e.g. "Chef Specials:"
  if (trimmed.endsWith(":")) return true;

  // Short ALL CAPS header (2-40 chars)
  const letters = trimmed.replace(/[^a-zA-Z]/g, "");
  if (letters.length >= 3 && trimmed === trimmed.toUpperCase()) {
    return true;
  }

  // Short Title Case phrase (1 to 4 words, no commas, e.g. "Dal & Curries")
  const words = trimmed.split(/\s+/);
  if (words.length >= 1 && words.length <= 4 && !trimmed.includes(",")) {
    const titleCaseWords = words.filter((w) => /^[A-Z&]/.test(w));
    if (titleCaseWords.length >= Math.ceil(words.length * 0.7)) {
      return true;
    }
  }

  return false;
}

function detectFoodType(
  name: string,
  description: string
): "VEG" | "NON_VEG" | "VEGAN" | "CONTAINS_EGG" {
  const combined = `${name} ${description}`.toLowerCase();

  // 1. Explicit tags take highest priority (check non-veg & vegan BEFORE veg!)
  if (/\b(non[\s-]?veg|nonveg)\b|\[nv\]/i.test(combined)) return "NON_VEG";
  if (/\b(vegan|plant[\s-]?based|dairy[\s-]?free)\b/i.test(combined)) return "VEGAN";
  if (/\b(contains?\s*egg|eggetarian)\b/i.test(combined)) return "CONTAINS_EGG";
  if (/\b(veg|vegetarian|pure\s*veg)\b|\[v\]/i.test(combined)) return "VEG";

  // 2. Meat keywords
  const hasMeat = MEAT_KEYWORDS.some((kw) => new RegExp(`\\b${kw}\\b`, "i").test(combined));
  if (hasMeat) return "NON_VEG";

  // 3. Egg keywords
  if (/\b(egg|eggs|omelette|omelet|anda|bhurji)\b/i.test(combined)) return "CONTAINS_EGG";

  // 4. Veg anchor keywords
  if (VEG_ANCHOR_KEYWORDS.some((kw) => combined.includes(kw))) return "VEG";

  return "VEG";
}

function cleanDishName(raw: string, priceToken: string): string {
  let cleaned = raw.replace(priceToken, " ");
  // Strip trailing dietary tags like (Veg), (Non-Veg), [V], [NV]
  cleaned = cleaned.replace(/\s*[\(\[]\s*(?:veg|non[\s-]?veg|vegan|egg|spicy|v|nv)\s*[\)\]]\s*/gi, " ");
  // Strip leading/trailing separators like -, –, —, :, ., |, •
  cleaned = cleaned.replace(/^[\s\-\–\—\:\.\|•]+|[\s\-\–\—\:\.\|•]+$/g, "");
  // Collapse multiple spaces
  return cleaned.replace(/\s{2,}/g, " ").trim();
}

/**
 * Built-in Rule-based Multilingual OCR Parser
 */
export function parseWithHeuristicEngine(text: string): ParseMenuResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: ParsedMenuItem[] = [];
  const categoriesDetected = new Set<string>();

  let currentCategory = "Chef's Specials";

  let lang = "English";
  const hasHindi = /[\u0900-\u097F]/.test(text);
  const hasPunjabi = /[\u0A00-\u0A7F]/.test(text);
  if (hasHindi && hasPunjabi) lang = "Hindi, Punjabi & English";
  else if (hasHindi) lang = "Hindi & English";
  else if (hasPunjabi) lang = "Punjabi & English";

  const seenDishKeys = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (isBannerOrNoise(line)) {
      continue;
    }

    if (isLikelyCategoryHeader(line)) {
      currentCategory = line.replace(/[:\-]+$/g, "").trim();
      categoriesDetected.add(currentCategory);
      continue;
    }

    const priceInfo = extractPriceFromLine(line);
    if (priceInfo) {
      let name = cleanDishName(line, priceInfo.matchedToken);
      let description = "";

      // If name is empty/too short, peek at previous line if it wasn't a price or category
      if (name.length < 2 && i > 0) {
        const prev = lines[i - 1];
        if (!extractPriceFromLine(prev) && !isLikelyCategoryHeader(prev) && !isBannerOrNoise(prev)) {
          name = cleanDishName(prev, "");
        }
      }

      // Check next line for culinary description (ONLY if it's not a price line, not a category, and not noise)
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (
          !extractPriceFromLine(nextLine) &&
          !isLikelyCategoryHeader(nextLine) &&
          !isBannerOrNoise(nextLine) &&
          nextLine.length >= 6
        ) {
          description = nextLine.trim();
          i++; // consume description line
        }
      }

      if (name.length >= 2) {
        const dedupeKey = `${currentCategory.toLowerCase()}::${name.toLowerCase()}::${priceInfo.price}`;
        if (seenDishKeys.has(dedupeKey)) continue;
        seenDishKeys.add(dedupeKey);

        categoriesDetected.add(currentCategory);

        const foodType = detectFoodType(name, description);
        const lowerCombined = `${name} ${description}`.toLowerCase();
        const isSpicy = SPICY_KEYWORDS.some((kw) => lowerCombined.includes(kw));

        const isUnusualPrice = priceInfo.price < 15 || priceInfo.price > 10000;
        const confidence = isUnusualPrice ? 0.68 : 0.94;

        items.push({
          id: `item-${Date.now()}-${items.length}`,
          name,
          originalText: line,
          category: currentCategory,
          basePrice: priceInfo.price,
          description: description || "Freshly prepared with authentic ingredients.",
          foodType,
          isSpicy,
          confidenceScore: confidence,
          needsReview: isUnusualPrice,
          reviewReason: isUnusualPrice ? "Unusual price detected, please verify." : undefined,
        });
      }
    }
  }

  return {
    languageDetected: lang,
    categoriesDetected: Array.from(categoriesDetected),
    totalItems: items.length,
    items,
    rawText: text,
    engineUsed: "heuristic-ocr",
  };
}
