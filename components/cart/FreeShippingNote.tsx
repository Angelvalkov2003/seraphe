"use client";

import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

export function FreeShippingNote() {
  const { subtotal, freeShippingThreshold } = useCart();
  if (freeShippingThreshold <= 0) return null;
  const remaining = freeShippingThreshold - subtotal;
  const progress = Math.min(1, subtotal / freeShippingThreshold);

  return (
    <div>
      <p className="text-[0.8125rem] text-ink-soft">
        {remaining > 0 ? (
          <>
            Още <span className="font-medium text-plum-800">{formatPrice(remaining)}</span> до безплатна доставка
          </>
        ) : (
          <span className="text-plum-800">Доставката е безплатна</span>
        )}
      </p>
      <div className="mt-2 h-px bg-line" aria-hidden="true">
        <div
          className="h-px origin-left bg-gold-500 transition-transform duration-700 ease-soft"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </div>
  );
}
