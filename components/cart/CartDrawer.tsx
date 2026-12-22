"use client";

import { useEffect, useRef } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import { formatPrice, pluralizeItems } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CartLineItem } from "./CartLineItem";
import { useCart } from "./CartProvider";
import { FreeShippingNote } from "./FreeShippingNote";

export function CartDrawer() {
  const { lines, count, subtotal, isOpen, close } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.documentElement.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      previouslyFocused?.focus();
    };
  }, [isOpen, close]);

  return (
    <div className={cn("fixed inset-0 z-50", !isOpen && "pointer-events-none")} aria-hidden={!isOpen}>
      <div
        className={cn(
          "absolute inset-0 bg-plum-950/40 transition-opacity duration-500",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Количка"
        inert={!isOpen}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white transition-transform duration-500 ease-soft",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <p className="font-serif text-2xl text-plum-800">
            Количка {count > 0 && <span className="ml-1 font-sans text-sm text-ink-soft">({pluralizeItems(count)})</span>}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="-mr-2.5 inline-flex size-11 items-center justify-center text-ink hover:text-plum-800"
            aria-label="Затвори количката"
          >
            <CloseIcon />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <p className="font-serif text-3xl text-plum-800">Количката е празна</p>
            <p className="mt-3 max-w-xs text-ink-soft">Разгледай бижутата и избери нещо, което носи частица от теб.</p>
            <ButtonLink href="/bizhuta" variant="secondary" className="mt-8" onClick={close}>
              Разгледай бижутата
            </ButtonLink>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6">
              <ul data-drawer={isOpen ? "open" : "closed"} className="divide-y divide-line">
                {lines.map((line) => (
                  <CartLineItem key={line.key} line={line} onNavigate={close} />
                ))}
              </ul>
            </div>
            <div className="border-t border-line bg-cream-100 px-6 pt-5 pb-6">
              <FreeShippingNote />
              <div className="mt-5 flex items-baseline justify-between">
                <span className="nav-label text-ink-soft">Междинна сума</span>
                <span className="font-serif text-2xl text-plum-800 tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-[0.8125rem] text-ink-soft">Доставката се изчислява при поръчка. Плащане с наложен платеж.</p>
              <ButtonLink href="/porachka" className="mt-5 w-full" size="lg">
                Към поръчката
              </ButtonLink>
              <ButtonLink href="/kolichka" variant="ghost" className="mt-2 w-full">
                Виж количката
              </ButtonLink>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
