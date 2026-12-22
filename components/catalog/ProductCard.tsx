import Link from "next/link";
import { Price } from "@/components/ui/Price";
import { isAvailable, type Product } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { ProductImage } from "./ProductImage";

export const PRODUCT_GRID_SIZES = "(min-width: 1280px) 296px, (min-width: 768px) 30vw, 46vw";

export function ProductCard({
  product,
  sizes = PRODUCT_GRID_SIZES,
  priority = false,
}: {
  product: Product;
  sizes?: string;
  priority?: boolean;
}) {
  const [primary, secondary] = product.images;
  const available = isAvailable(product);
  const onSale = product.compareAtPriceEur != null && product.compareAtPriceEur > product.priceEur;

  return (
    <article className="group relative">
      <Link href={`/produkt/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative aspect-4/5 overflow-hidden bg-cream-100">
          {primary && (
            <ProductImage
              image={primary}
              fill
              sizes={sizes}
              preload={priority}
              fetchPriority={priority ? "high" : undefined}
              className={cn(
                "object-cover transition-[opacity,scale] duration-700 ease-soft group-hover:scale-[1.03]",
                secondary && "group-hover:opacity-0",
                !available && "opacity-70",
              )}
            />
          )}
          {secondary && (
            <ProductImage
              image={{ ...secondary, alt: "" }}
              fill
              sizes={sizes}
              className="scale-[1.03] object-cover opacity-0 transition-[opacity,scale] duration-700 ease-soft group-hover:scale-100 group-hover:opacity-100"
            />
          )}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gold-400 transition-[scale] duration-700 ease-soft group-hover:scale-x-100"
          />
          {(!available || onSale) && (
            <span className="eyebrow absolute top-3 left-3 bg-white/90 px-2.5 py-1 text-[0.625rem] text-plum-800">
              {available ? "Намаление" : "Изчерпан"}
            </span>
          )}
        </div>
        <h3 className="mt-4 font-serif text-[1.1875rem] leading-snug text-plum-800 md:text-xl">{product.name}</h3>
        <Price amount={product.priceEur} compareAt={product.compareAtPriceEur} className="mt-1 text-sm text-ink-soft" />
      </Link>
    </article>
  );
}
