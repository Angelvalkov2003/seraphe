export type StockStatus = "in_stock" | "out_of_stock";

export interface ProductImage {
  url: string;
  /** Present once the image lives in Cloudinary; enables the Cloudinary loader. */
  publicId: string | null;
  alt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  description: string;
  imageUrl: string | null;
  imagePublicId: string | null;
  sortOrder: number;
  isVisible: boolean;
}

/** A choice the customer makes before adding to cart, e.g. necklace length. Same price for every value. */
export interface ProductOption {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  slug: string;
  /** Slug on the old WordPress site, kept for 301 redirects. */
  legacySlug: string | null;
  name: string;
  shortDescription: string;
  description: string;
  materials: string;
  size: string;
  options: ProductOption[];
  priceEur: number;
  compareAtPriceEur: number | null;
  stockStatus: StockStatus;
  stockQty: number | null;
  isCustom: boolean;
  isVisible: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt: string;
  categoryIds: string[];
  images: ProductImage[];
}

export type ProductSort = "new" | "price-asc" | "price-desc";

export interface Catalog {
  categories: Category[];
  products: Product[];
}

export function isAvailable(product: Pick<Product, "stockStatus" | "stockQty">): boolean {
  if (product.stockStatus === "out_of_stock") return false;
  return product.stockQty === null || product.stockQty > 0;
}
