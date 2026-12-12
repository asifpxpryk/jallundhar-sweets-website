import { orderUnit } from "@/lib/priceUnit";

const SMALL_WORDS = new Set(["a", "an", "and", "of", "in", "the", "or", "with"]);

function isHouseMenu(categoryId: string): boolean {
  return categoryId
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .some(
      (part) =>
        part === "sweets" ||
        part === "bakery" ||
        part.includes("sweet") ||
        part.includes("bakery") ||
        part.includes("rusk")
    );
}

/** Drop a trailing variant such as "(Full)" so the pack size can be read from the product name. */
function splitVariant(name: string): { body: string; variant: string } {
  const match = name.match(/^(.*?)\s*(\([^()\n]+\))\s*$/);
  if (!match) return { body: name, variant: "" };
  return { body: match[1].trim(), variant: match[2] };
}

function stripPackUnits(value: string): string {
  let current = value;
  const tails = [
    /\s*\/\s*(?:kgs?|lbs?)\b\s*$/i,
    /\s+per\s+kg\b\s*$/i,
    /\s+\d+(?:\.\d+)?\s*(?:kgs?|gms?|grams?|g|ml|ltrs?|litres?|liters?|lbs?|pounds?|pieces?|pcs|pc)\b\s*$/i,
  ];
  for (let pass = 0; pass < 6; pass += 1) {
    const next = tails
      .reduce((text, pattern) => text.replace(pattern, ""), current)
      .replace(/\s+/g, " ")
      .trim();
    if (next === current) break;
    current = next;
  }
  return current.replace(/[\s|/—-]+$/g, "").trim();
}

function titleCaseShouting(value: string): string {
  let wordIndex = 0;
  return value
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part)) return part;
      const hasLetter = /[A-Za-z]/.test(part);
      const next = part
        .split(/([^A-Za-z']+)/)
        .map((token) => {
          if (!/[A-Z]/.test(token) || /[a-z]/.test(token)) return token;
          const lower = token.toLowerCase();
          if (wordIndex > 0 && SMALL_WORDS.has(lower)) return lower;
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join("");
      if (hasLetter) wordIndex += 1;
      return next;
    })
    .join("");
}

/** Short brand names and units that stay in capitals in general-store names ("LU Prince", "TUC"). */
const KEEP_UPPER = new Set(["LU", "TUC", "KFC", "BBQ", "UHT", "HP", "PK", "UK", "USA", "UAE", "ML", "KG", "KGS", "GM", "GMS", "LTR", "PCS", "PC", "XL", "XXL", "MDH", "ARY"]);

/**
 * General-store names arrive from the POS in mixed casing ("FERRY ROSE COLLECTION Chocolate t-12").
 * Words written in capitals become Title Case; words that already have lowercase letters, words with
 * digits ("500ML", "7UP", "T-12"), single letters and the short brands/units above are left as they are.
 */
export function titleCaseStoreName(value: string): string {
  let wordIndex = 0;
  return value
    .split(/(\s+)/)
    .map((part) => {
      if (/^\s+$/.test(part) || !part) return part;
      const isWord = /[A-Za-z]/.test(part);
      const index = wordIndex;
      if (isWord) wordIndex += 1;
      if (/\d/.test(part)) return part;
      return part
        .split(/([^A-Za-z']+)/)
        .map((token) => {
          if (!/[A-Z]/.test(token) || /[a-z]/.test(token)) return token;
          const letters = token.replace(/'/g, "");
          if (letters.length < 2 || KEEP_UPPER.has(letters)) return token;
          const lower = token.toLowerCase();
          if (index > 0 && SMALL_WORDS.has(lower)) return lower;
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join("");
    })
    .join("");
}

const SPELLING_FIXES: [RegExp, string][] = [
  [/\bmarbel\b/gi, "marble"],
  [/\bladu\b/gi, "laddu"],
  [/\bladus\b/gi, "laddus"],
  [/\bfavorite(s?)\b/gi, "favourite$1"],
];

/** Keep the casing of the word being replaced: "MARBEL" -> "MARBLE", "Marbel" -> "Marble". */
function matchCase(found: string, replacement: string): string {
  if (found === found.toUpperCase()) return replacement.toUpperCase();
  if (found.charAt(0) === found.charAt(0).toUpperCase()) return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  return replacement;
}

/** Fixes the shop's common misspellings in text shown to shoppers ("Marbel Cake" -> "Marble Cake", "Ladu" -> "Laddu"). */
export function fixProductSpelling(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SPELLING_FIXES) {
    out = out.replace(pattern, (found: string, ...groups: unknown[]) => {
      const plain = typeof groups[0] === "string" ? replacement.replace("$1", groups[0]) : replacement;
      return matchCase(found, plain);
    });
  }
  return out;
}

/**
 * Shopper-facing name for mithai and bakery.
 * "BADAM BARFI /kg" and "ROLL BARFI /kg /Kg" both become "Badam Barfi — 1 kg".
 * General-store names are left as stored.
 */
export function customerProductName(name: string, categoryId = ""): string {
  return fixProductSpelling(productNameBeforeSpelling(name, categoryId));
}

/**
 * The shopper-facing name before spelling fixes. Product URLs are built from this, so fixing a spelling
 * on screen ("Marbel" -> "Marble") does not move a product's address.
 */
export function productNameBeforeSpelling(name: string, categoryId = ""): string {
  const raw = name.replace(/\r\n/g, "\n").trim();
  if (!raw) return raw;
  const [first, ...rest] = raw.split("\n");
  const english = first.replace(/\s+/g, " ").trim();
  const { body, variant } = splitVariant(english);
  const slashUnit = /\/\s*(?:kgs?|lbs?)\b/i.test(body);
  if (!isHouseMenu(categoryId) && !slashUnit) {
    const flat = raw.replace(/\s*\n\s*/g, " ").replace(/\s+/g, " ").trim();
    return titleCaseStoreName(flat);
  }

  const unit = orderUnit(body);
  if (body.includes(" — ")) {
    const ready = variant ? `${body} ${variant}` : body;
    const extra = rest.map((line) => line.trim()).filter(Boolean);
    return extra.length ? `${ready} ${extra.join(" ")}` : ready;
  }
  let base = unit ? stripPackUnits(body) : body;
  base = base.replace(/\s+/g, " ").trim();
  if (!base) base = body;
  base = titleCaseShouting(base);
  const titled = unit ? `${base} — ${unit}` : base;
  const withVariant = variant ? `${titled} ${variant}` : titled;
  const extra = rest.map((line) => line.trim()).filter(Boolean);
  return extra.length ? `${withVariant} ${extra.join(" ")}` : withVariant;
}
