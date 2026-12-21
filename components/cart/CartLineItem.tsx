"use client";

import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Price } from "@/components/ui/Price";
import type { CartLine } from "@/lib/cart/types";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";

export function CartLineItem({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const { setQty, remove } = useCart();
  const details = [
    ...Object.entries(line.options).map(([k, v]) => `${k}: ${v}`),
    line.customText && `Персонализация: ${line.customText}`,
  ].filter(Boolean);

  return (
    <li className="flex gap-4 py-6">
      <Link
        href={`/produkt/${line.slug}`}
        onClick={onNavigate}
        className="relative aspect-4/5 w-22 shrink-0 overflow-hidden bg-cream-100"
        tabIndex={-1}
        aria-hidden="true"
      >
        {line.image && (
          <ProductImage
            image={{ ...line.image, alt: "" }}
            fill
            sizes="88px"
            className="object-cover"
          />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/produkt/${line.slug}`}
            onClick={onNavigate}
            className="font-serif text-lg leading-snug text-plum-800 hover:text-gold-600"
          >
            {line.name}
          </Link>
          <Price amount={line.priceEur * line.qty} className="shrink-0 text-sm" />
        </div>
        {details.length > 0 && (
          <ul className="mt-1 space-y-0.5 text-[0.8125rem] text-ink-soft">
            {details.map((d) => (
              <li key={d as string}>{d}</li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <QuantityStepper value={line.qty} onChange={(qty) => setQty(line.key, qty)} label={line.name} />
          <button
            type="button"
            onClick={() => remove(line.key)}
            className="inline-flex min-h-10 items-center text-[0.8125rem] text-ink-soft underline-offset-4 hover:text-plum-800 hover:underline"
          >
            Премахни<span className="sr-only"> {line.name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
