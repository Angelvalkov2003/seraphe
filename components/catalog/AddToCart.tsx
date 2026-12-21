"use client";

import { useId, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { Button } from "@/components/ui/Button";
import { lineKey } from "@/lib/cart/types";
import type { ProductImage, ProductOption } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";

export interface AddToCartProduct {
  id: string;
  slug: string;
  name: string;
  priceEur: number;
  image: ProductImage | null;
  options: ProductOption[];
  isCustom: boolean;
  available: boolean;
}

export function AddToCart({ product }: { product: AddToCartProduct }) {
  const { add } = useCart();
  const id = useId();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [customText, setCustomText] = useState("");
  const [qty, setQty] = useState(1);
  const [showErrors, setShowErrors] = useState(false);

  const missing = product.options.filter((o) => !selected[o.name]);

  function submit() {
    if (missing.length > 0) {
      setShowErrors(true);
      return;
    }
    add({
      key: lineKey(product.id, selected, customText),
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image ? { url: product.image.url, publicId: product.image.publicId } : null,
      priceEur: product.priceEur,
      options: selected,
      customText: customText.trim(),
      qty,
    });
  }

  if (!product.available) {
    return (
      <div className="border-t border-line pt-8">
        <p className="nav-label text-ink-soft">Изчерпан</p>
        <p className="mt-3 text-ink-soft">Това бижу в момента е изчерпано. Пиши ми, ако искаш да го изработя отново.</p>
      </div>
    );
  }

  return (
    <form
      className="space-y-8 border-t border-line pt-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      {product.options.map((option) => {
        const error = showErrors && !selected[option.name];
        const errorId = `${id}-${option.name}-error`;
        return (
          <fieldset key={option.name} aria-describedby={error ? errorId : undefined}>
            <legend className="nav-label text-ink">
              {option.name}
              {selected[option.name] && <span className="ml-2 font-normal tracking-normal text-ink-soft normal-case">{selected[option.name]}</span>}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {option.values.map((value) => {
                const checked = selected[option.name] === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      "relative inline-flex min-h-11 min-w-16 cursor-pointer items-center justify-center border px-4 text-sm transition-colors duration-300 has-focus-visible:outline has-focus-visible:outline-offset-2 has-focus-visible:outline-plum-800",
                      checked ? "border-plum-800 bg-plum-800 text-cream-100" : "border-line text-ink hover:border-plum-800",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}-${option.name}`}
                      value={value}
                      checked={checked}
                      onChange={() => setSelected((s) => ({ ...s, [option.name]: value }))}
                      className="sr-only"
                    />
                    {value}
                  </label>
                );
              })}
            </div>
            {error && (
              <p id={errorId} className="mt-2 text-sm text-danger" role="alert">
                Моля, избери {option.name.toLocaleLowerCase("bg-BG")}.
              </p>
            )}
          </fieldset>
        );
      })}

      {product.isCustom && (
        <div>
          <label htmlFor={`${id}-custom`} className="nav-label text-ink">
            Персонализация <span className="font-normal tracking-normal text-ink-soft normal-case">(буква, зодия и др.)</span>
          </label>
          <input
            id={`${id}-custom`}
            type="text"
            maxLength={60}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            className="mt-3 block h-12 w-full border border-line bg-cream-50 px-4 text-ink outline-none transition-colors focus:border-plum-800"
            placeholder="напр. буква М"
          />
        </div>
      )}

      <div className="flex items-stretch gap-3">
        <QuantityStepper value={qty} onChange={(n) => setQty(Math.max(1, n))} label={product.name} className="h-14" />
        <Button type="submit" size="lg" className="flex-1">
          Добави в количката
        </Button>
      </div>
    </form>
  );
}
