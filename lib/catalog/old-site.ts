/**
 * Normalises the export of the old WordPress shop (docs/old-site) into the new catalogue model.
 * Used by the import script and, until Supabase is configured, as the read-only catalogue source.
 *
 * Clean-up rules (TASK.md §10.3):
 * - collapse double spaces, capitalise the product type, drop emoji and "Seraphè –" prefixes from names;
 * - the two uncategorised necklaces go to "Колиета";
 * - the bracelet called only "Black Gold Elegance" becomes "Гривна Black Gold Elegance";
 * - size options come from the WooCommerce variations in products-raw.json.
 */
import rawProducts from "@/docs/old-site/products-raw.json";
import oldProducts from "@/docs/old-site/products.json";
import { slugify } from "@/lib/slug";
import type { Catalog, Category, Product, ProductOption } from "./types";

interface OldProduct {
  name: string;
  slug: string;
  price_eur: number;
  regular_price_eur: number;
  on_sale: boolean;
  in_stock: boolean;
  categories: string[];
  short_description: string;
  description: string;
  images: string[];
}

interface RawAttribute {
  name: string;
  terms: { name: string }[];
}

interface RawProduct {
  slug: string;
  attributes: RawAttribute[];
}

type CategoryKey = "kolieta" | "grivni" | "obetsi" | "komplekti" | "kolie-i-grivna" | "kolie-i-obetsi";

const CATEGORY_SEED: (Omit<Category, "id" | "parentId" | "imageUrl" | "imagePublicId"> & {
  key: CategoryKey;
  parent: CategoryKey | null;
  legacySlug: string;
})[] = [
  { key: "kolieta", slug: "kolieta", name: "Колиета", parent: null, legacySlug: "колиета", description: "", sortOrder: 1, isVisible: true },
  { key: "grivni", slug: "grivni", name: "Гривни", parent: null, legacySlug: "гривни", description: "", sortOrder: 2, isVisible: true },
  { key: "obetsi", slug: "obetsi", name: "Обеци", parent: null, legacySlug: "обеци", description: "", sortOrder: 3, isVisible: true },
  { key: "komplekti", slug: "komplekti", name: "Комплекти", parent: null, legacySlug: "комплекти", description: "", sortOrder: 4, isVisible: true },
  { key: "kolie-i-grivna", slug: "kolie-i-grivna", name: "Колие и гривна", parent: "komplekti", legacySlug: "комплект-колие-и-гривна", description: "", sortOrder: 1, isVisible: true },
  { key: "kolie-i-obetsi", slug: "kolie-i-obetsi", name: "Колие и обеци", parent: "komplekti", legacySlug: "комплект-колие-и-обеци", description: "", sortOrder: 2, isVisible: true },
];

const OLD_CATEGORY_TO_KEY: Record<string, CategoryKey> = {
  Колиета: "kolieta",
  Гривни: "grivni",
  Обеци: "obetsi",
  "Комплект-колие и гривна": "kolie-i-grivna",
  "Комплект-колие и обеци": "kolie-i-obetsi",
};

/** Names that need more than the generic clean-up. Keyed by the old slug. */
const NAME_OVERRIDES: Record<string, string> = {
  "black-gold-elegance": "Гривна Black Gold Elegance",
  "seraphe-комплект-labradorite-butterfly-🤍🦋": "Комплект „Labradorite Butterfly“",
  "seraphe-колие-моята-буква-🖤": "Колие „Моята буква“",
  "seraphe-колие-вярвам-🤍": "Колие „Вярвам“",
  "seraphe-golden-energy": "Комплект Golden Energy",
};

const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu;

export function cleanProductName(name: string): string {
  const cleaned = name
    .replace(EMOJI, "")
    .replace(/\s+/g, " ")
    .replace(/Seraphè\s+–\s+/g, "")
    .trim();
  return cleaned.charAt(0).toLocaleUpperCase("bg-BG") + cleaned.slice(1);
}

function normaliseSize(value: string): string {
  return value.replace(/(\d)\s*см/i, "$1 см").trim();
}

function optionLabel(attributeName: string, keys: CategoryKey[]): string {
  const name = attributeName.toLowerCase();
  if (name.includes("гривна")) return "Дължина на гривната";
  if (name.includes("колие")) return "Дължина на колието";
  return keys.includes("grivni") ? "Дължина на гривната" : "Дължина на колието";
}

function optionsFor(raw: RawProduct | undefined, keys: CategoryKey[]): ProductOption[] {
  // Earrings carried a copy-pasted necklace size on the old site; it is meaningless.
  if (!raw || keys.includes("obetsi")) return [];
  return raw.attributes
    .filter((a) => a.terms.length > 0)
    .map((a) => ({
      name: optionLabel(a.name, keys),
      values: a.terms.map((t) => normaliseSize(t.name)),
    }))
    // Necklace before bracelet, the order a set is worn and described in.
    .sort((a, b) => Number(a.name.includes("гривната")) - Number(b.name.includes("гривната")));
}

function stableId(prefix: string, key: string): string {
  return `${prefix}_${key}`;
}

const FEATURED_COUNT = 8;

export function loadOldSiteCatalog(): Catalog & {
  legacyCategorySlugs: Record<string, string>;
} {
  const categoryIdByKey = new Map<CategoryKey, string>();
  for (const seed of CATEGORY_SEED) categoryIdByKey.set(seed.key, stableId("cat", seed.key));

  const categories: Category[] = CATEGORY_SEED.map((seed) => ({
    id: categoryIdByKey.get(seed.key)!,
    slug: seed.slug,
    name: seed.name,
    parentId: seed.parent ? categoryIdByKey.get(seed.parent)! : null,
    description: seed.description,
    imageUrl: null,
    imagePublicId: null,
    sortOrder: seed.sortOrder,
    isVisible: seed.isVisible,
  }));

  const rawBySlug = new Map<string, RawProduct>(
    (rawProducts as RawProduct[]).map((r) => [decodeURIComponent(r.slug).trim(), r]),
  );

  const usedSlugs = new Set<string>();
  let featured = 0;
  const now = Date.now();

  const products: Product[] = (oldProducts as OldProduct[]).map((old, index) => {
    const name = NAME_OVERRIDES[old.slug] ?? cleanProductName(old.name);
    let slug = slugify(name);
    for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(name)}-${n}`;
    usedSlugs.add(slug);

    const keys = old.categories.length
      ? old.categories.map((c) => OLD_CATEGORY_TO_KEY[c]).filter(Boolean)
      : (["kolieta"] satisfies CategoryKey[]);

    const isFeatured = featured < FEATURED_COUNT && old.images.length > 1 && old.in_stock;
    if (isFeatured) featured++;

    const onSale = old.on_sale && old.regular_price_eur > old.price_eur;

    return {
      id: stableId("prd", slug),
      slug,
      legacySlug: old.slug,
      name,
      shortDescription: old.short_description.trim(),
      description: old.description.trim(),
      materials: "",
      size: "",
      options: optionsFor(rawBySlug.get(old.slug), keys),
      priceEur: old.price_eur,
      compareAtPriceEur: onSale ? old.regular_price_eur : null,
      stockStatus: old.in_stock ? "in_stock" : "out_of_stock",
      stockQty: null,
      isCustom: /initial|буква|zodia|zodiak|зодия/i.test(name),
      isVisible: true,
      isFeatured,
      sortOrder: index,
      // The export is newest-first; keep that order for "Ново".
      createdAt: new Date(now - index * 60_000).toISOString(),
      categoryIds: keys.map((k) => categoryIdByKey.get(k)!),
      images: old.images.map((url, i) => ({
        url: encodeURI(decodeURI(url)),
        publicId: null,
        alt: i === 0 ? name : `${name}, изглед ${i + 1}`,
      })),
    };
  });

  const legacyCategorySlugs = Object.fromEntries(CATEGORY_SEED.map((c) => [c.legacySlug, c.slug]));

  return { categories, products, legacyCategorySlugs };
}
