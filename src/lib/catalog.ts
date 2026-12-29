import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import {
  categories as fallbackCategories,
  products as fallbackProducts,
  type Category,
  type CategoryId,
  type Product,
  type Spec,
} from "@/data/products";

export type CatalogData = {
  categories: Category[];
  products: Product[];
  source: "google-sheets" | "fallback";
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isTruthy(value: string | undefined): boolean {
  const v = (value ?? "").trim().toLowerCase();
  return v === "true" || v === "yes" || v === "1" || v === "y";
}

function isRowActive(value: string | undefined): boolean {
  const v = (value ?? "").trim().toLowerCase();
  if (!v) return true;
  return !["false", "no", "0", "n", "hidden", "inactive", "draft"].includes(v);
}

/**
 * Extracts a Google Drive file ID from common share/view/open/uc URLs.
 */
export function extractDriveFileId(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url) return null;

  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  const lh3Match = url.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
  if (lh3Match) return lh3Match[1];

  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("drive.google.com")) {
      const id = parsed.searchParams.get("id");
      if (id) return id;
    }
  } catch {
    // Relative path or malformed URL; return null below
  }

  return null;
}

/**
 * Converts Google Drive sharing links into direct image URLs usable in <img> / next/image.
 * Local paths (/images/...) and regular URLs are returned unchanged.
 */
export function normalizeDriveImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  const id = extractDriveFileId(trimmed);
  return id ? `https://lh3.googleusercontent.com/d/${id}` : trimmed;
}

/**
 * Normalizes Google Drive file/PDF links for viewing/downloading.
 */
export function normalizeDriveFileUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  const id = extractDriveFileId(trimmed);
  return id ? `https://drive.google.com/file/d/${id}/view` : trimmed;
}

export function extractGoogleSheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * RFC-4180 CSV parser supporting quoted commas, escaped quotes (""), and multiline cells.
 */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

type RowMap = Record<string, string>;

function rowsToObjects(grid: string[][]): { headers: Set<string>; rows: RowMap[] } {
  if (grid.length === 0) return { headers: new Set(), rows: [] };
  const rawHeaders = grid[0].map(normKey);
  const headers = new Set(rawHeaders.filter(Boolean));
  const rows: RowMap[] = [];

  for (let i = 1; i < grid.length; i++) {
    const line = grid[i];
    const obj: RowMap = {};
    let hasValue = false;
    for (let c = 0; c < rawHeaders.length; c++) {
      const key = rawHeaders[c];
      if (!key) continue;
      const val = (line[c] ?? "").trim();
      if (val) hasValue = true;
      obj[key] = val;
    }
    if (hasValue) rows.push(obj);
  }

  return { headers, rows };
}

function pick(row: RowMap, ...keys: string[]): string {
  for (const k of keys) {
    const val = row[normKey(k)];
    if (val !== undefined && val !== "") return val;
  }
  return "";
}

function parseList(raw: string): string[] {
  if (!raw.trim()) return [];
  const lines = raw.includes("\n") ? raw.split(/\r?\n/) : raw.split(/\s*\|\s*/);
  return lines
    .map((line) => line.replace(/^[\s•\-*]+/, "").trim())
    .filter(Boolean);
}

function parseSpecs(raw: string): Spec[] {
  if (!raw.trim()) return [];
  const lines = raw.includes("\n") ? raw.split(/\r?\n/) : raw.split(/\s*\|\s*/);
  const specs: Spec[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx > 0) {
      const label = trimmed.slice(0, colonIdx).trim();
      const value = trimmed.slice(colonIdx + 1).trim();
      if (label && value) specs.push({ label, value });
    }
  }
  return specs;
}

function parseImages(rawImages: string, rawCaptions: string): { src: string; caption?: string }[] {
  if (!rawImages.trim()) return [];

  // Split by newlines first; if a line has comma-separated URLs/paths, split those too.
  const entries = rawImages
    .split(/\r?\n/)
    .flatMap((line) => line.split(/,\s*(?=https?:\/\/|\/)/))
    .map((s) => s.trim())
    .filter(Boolean);

  const captions = rawCaptions
    ? rawCaptions.split(/\r?\n/).map((c) => c.trim())
    : [];

  return entries
    .map((entry, idx) => {
      const pipeIdx = entry.indexOf("|");
      const rawUrl = pipeIdx > 0 ? entry.slice(0, pipeIdx).trim() : entry;
      const inlineCaption = pipeIdx > 0 ? entry.slice(pipeIdx + 1).trim() : "";
      const caption = inlineCaption || captions[idx] || undefined;
      const src = normalizeDriveImageUrl(rawUrl);
      return src ? (caption ? { src, caption } : { src }) : null;
    })
    .filter((x): x is { src: string; caption?: string } => x !== null);
}

function parseCategories(grid: string[][]): Category[] | null {
  const { headers, rows } = rowsToObjects(grid);
  // Guard against Google GViz falling back to the Products tab if Categories tab is missing
  if (!headers.has("name") && !headers.has("categoryname")) return null;
  if (headers.has("specs") || headers.has("highlights") || headers.has("highlight1label")) return null;

  const list: Category[] = [];
  for (const row of rows) {
    if (!isRowActive(pick(row, "active", "status", "visible"))) continue;
    const name = pick(row, "name", "category_name", "title");
    if (!name) continue;
    const id = slugify(pick(row, "id", "slug", "category_id") || name);
    if (!id) continue;

    const short = pick(row, "short", "short_name") || name;
    const description = pick(row, "description", "desc") || name;
    const tagline = pick(row, "tagline", "subtitle", "line") || undefined;
    const cover =
      normalizeDriveImageUrl(pick(row, "cover_image", "cover", "image")) ||
      "/images/site/products-hero.webp";
    const cutout =
      normalizeDriveImageUrl(pick(row, "cutout_image", "cutout", "tile_image")) || cover;
    const features = parseList(pick(row, "features"));

    list.push({
      id,
      name,
      short,
      tagline,
      description,
      features,
      cover,
      cutout,
    });
  }

  return list.length > 0 ? list : null;
}

function parseProducts(grid: string[][], categories: Category[]): Product[] | null {
  const { headers, rows } = rowsToObjects(grid);
  if (!headers.has("name") && !headers.has("productname")) return null;

  const resolveCategory = (rawCategory: string): CategoryId => {
    const trimmed = rawCategory.trim();
    if (!trimmed) return categories[0]?.id ?? "forklifts";
    const lower = trimmed.toLowerCase();
    const matched = categories.find(
      (c) =>
        c.id.toLowerCase() === lower ||
        c.name.toLowerCase() === lower ||
        c.short.toLowerCase() === lower,
    );
    return matched ? matched.id : slugify(trimmed);
  };

  const list: Product[] = [];
  const seenSlugs = new Set<string>();

  for (const row of rows) {
    if (!isRowActive(pick(row, "active", "status", "visible"))) continue;
    const name = pick(row, "name", "product_name", "title");
    if (!name) continue;

    let slug = slugify(pick(row, "slug", "id") || name);
    if (!slug) continue;
    if (seenSlugs.has(slug)) {
      let suffix = 2;
      while (seenSlugs.has(`${slug}-${suffix}`)) suffix++;
      slug = `${slug}-${suffix}`;
    }
    seenSlugs.add(slug);

    const category = resolveCategory(pick(row, "category", "category_id"));
    const catObj = categories.find((c) => c.id === category);
    const type = pick(row, "type", "subtitle", "power_type") || catObj?.short || "Industrial Equipment";
    const model = pick(row, "model", "model_code") || undefined;
    // slugify: "Forklift Blue" and "forklift-blue" count as the same group
    const modelGroup = slugify(pick(row, "model_group")) || undefined;
    const description = pick(row, "description", "desc") || name;

    let images = parseImages(
      pick(row, "images", "image", "image_url", "pdp_images"),
      pick(row, "image_captions", "captions"),
    ).filter((img, i, all) => all.findIndex((o) => o.src === img.src) === i); // same photo pasted twice → show once
    if (images.length === 0) {
      images = [{ src: catObj?.cover || "/images/site/products-hero.webp" }];
    }

    const specs = parseSpecs(pick(row, "specs", "specifications"));
    const features = parseList(pick(row, "features"));
    const onRequest = isTruthy(pick(row, "on_request", "onrequest"));
    const photo = isTruthy(pick(row, "photo", "is_photo"));
    const brochureRaw = pick(row, "brochure_url", "brochure", "pdf_url", "pdf");
    const brochureUrl = brochureRaw ? normalizeDriveFileUrl(brochureRaw) : undefined;

    const h1Label = pick(row, "highlight_1_label", "highlight1_label") || specs[0]?.label || "Type";
    const h1Value = pick(row, "highlight_1_value", "highlight1_value") || specs[0]?.value || type;
    const h2Label =
      pick(row, "highlight_2_label", "highlight2_label") || specs[1]?.label || "Specs";
    const h2Value =
      pick(row, "highlight_2_value", "highlight2_value") ||
      specs[1]?.value ||
      (onRequest ? "On request" : "Available");

    list.push({
      slug,
      category,
      name,
      type,
      model,
      modelGroup,
      description,
      images,
      highlights: [
        { label: h1Label, value: h1Value },
        { label: h2Label, value: h2Value },
      ],
      specs,
      features: features.length > 0 ? features : undefined,
      onRequest: onRequest || undefined,
      photo: photo || undefined,
      brochureUrl,
    });
  }

  return list.length > 0 ? list : null;
}

async function fetchSheetTabCsv(sheetId: string, tabName: string): Promise<string[][] | null> {
  // Dev preview: read <dir>/<Tab>.csv instead of Google (set GOOGLE_SHEET_LOCAL_DIR in .env.local only).
  const localDir = process.env.GOOGLE_SHEET_LOCAL_DIR;
  if (localDir) {
    try {
      return parseCsv(await readFile(path.join(localDir, `${tabName}.csv`), "utf8"));
    } catch {
      return null;
    }
  }

  // headers=1: without it Google guesses the header rows and can merge data rows into it when every column is text.
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tabName)}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("text/html")) {
    // Google returns an HTML sign-in page if the sheet isn't shared publicly.
    return null;
  }

  const text = await res.text();
  return parseCsv(text);
}

/**
 * Loads categories and products from Google Sheets when configured,
 * falling back to the built-in catalog when no Sheet env var is set or unreachable.
 */
export async function getCatalog(): Promise<CatalogData> {
  "use cache";
  // stale must be >= 300s (Next's MIN_SHELL_STALE): shorter values keep the catalog out of every page's
  // prerendered shell and flood the dev console with "URL data during prerendering" insights.
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag("catalog");

  const sheetInput =
    process.env.GOOGLE_SHEET_URL ||
    process.env.GOOGLE_SHEET_ID ||
    "";
  const sheetId = process.env.GOOGLE_SHEET_LOCAL_DIR ? "local" : extractGoogleSheetId(sheetInput);

  if (!sheetId) {
    return {
      categories: fallbackCategories,
      products: fallbackProducts,
      source: "fallback",
    };
  }

  const categoriesTab = process.env.GOOGLE_SHEET_CATEGORIES_TAB || "Categories";
  const productsTab = process.env.GOOGLE_SHEET_PRODUCTS_TAB || "Products";

  try {
    const [categoriesCsv, productsCsv] = await Promise.all([
      fetchSheetTabCsv(sheetId, categoriesTab),
      fetchSheetTabCsv(sheetId, productsTab),
    ]);

    const parsedCategories = categoriesCsv ? parseCategories(categoriesCsv) : null;
    const categories = parsedCategories ?? fallbackCategories;
    const parsedProducts = productsCsv ? parseProducts(productsCsv, categories) : null;

    if (!parsedProducts) {
      console.warn(
        `[catalog] Could not load valid rows from Google Sheet (${sheetId}, tab "${productsTab}"). Using fallback catalog.`,
      );
      return {
        categories: fallbackCategories,
        products: fallbackProducts,
        source: "fallback",
      };
    }

    return {
      categories,
      products: parsedProducts,
      source: "google-sheets",
    };
  } catch (err) {
    console.error("[catalog] Failed to fetch Google Sheet:", err);
    return {
      categories: fallbackCategories,
      products: fallbackProducts,
      source: "fallback",
    };
  }
}

export function filterProductsByCategory(products: Product[], categoryId: CategoryId): Product[] {
  return products.filter((p) => p.category === categoryId);
}
