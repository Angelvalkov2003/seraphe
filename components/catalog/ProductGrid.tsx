import type { Product } from "@/lib/catalog/types";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 md:gap-y-16 xl:grid-cols-4 xl:gap-x-8">
      {products.map((product, index) => (
        <Reveal as="li" key={product.id} delay={(index % 4) * 90}>
          <ProductCard product={product} priority={index < priorityCount} />
        </Reveal>
      ))}
    </ul>
  );
}
