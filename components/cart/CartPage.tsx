"use client";

import { useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { CartLineItem } from "./CartLineItem";
import { useCart } from "./CartProvider";
import { FreeShippingNote } from "./FreeShippingNote";

const noopSubscribe = () => () => {};

export function CartPage() {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const { lines, subtotal } = useCart();

  if (!hydrated) return <div className="min-h-[30vh]" role="status" aria-label="Зареждане" />;

  if (lines.length === 0) {
    return (
      <div className="max-w-lg py-8">
        <p className="font-serif text-h2 text-plum-800">Количката е празна</p>
        <p className="mt-4 text-ink-soft">Разгледай бижутата и избери нещо, което носи частица от теб.</p>
        <ButtonLink href="/bizhuta" variant="secondary" className="mt-10">
          Разгледай бижутата
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      <ul className="divide-y divide-line border-y border-line lg:col-span-7">
        {lines.map((line) => (
          <CartLineItem key={line.key} line={line} />
        ))}
      </ul>
      <aside className="lg:col-span-5">
        <div className="bg-cream-50 p-6 md:p-8 lg:sticky lg:top-28">
          <FreeShippingNote />
          <div className="mt-6 flex items-baseline justify-between">
            <span className="nav-label text-ink-soft">Междинна сума</span>
            <span className="font-serif text-[1.75rem] text-plum-800 tabular-nums">{formatPrice(subtotal)}</span>
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-soft">
            Доставката с Еконт се изчислява в следващата стъпка. Плащане с наложен платеж.
          </p>
          <ButtonLink href="/porachka" size="lg" className="mt-6 w-full">
            Към поръчката
          </ButtonLink>
          <ButtonLink href="/bizhuta" variant="ghost" className="mt-3 w-full">
            Продължи да разглеждаш
          </ButtonLink>
        </div>
      </aside>
    </div>
  );
}
