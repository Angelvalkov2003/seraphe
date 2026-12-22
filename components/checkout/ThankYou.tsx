"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { OrderSummary } from "@/app/(site)/porachka/actions";
import { ButtonLink } from "@/components/ui/Button";
import { GoldRule } from "@/components/ui/Ornament";
import { LAST_ORDER_KEY } from "@/lib/orders/types";
import { formatPrice } from "@/lib/format";
import { SITE, telHref } from "@/lib/site";

const noopSubscribe = () => () => {};

function readSummary(): string | null {
  try {
    return sessionStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
}

/** The summary lives in sessionStorage, never in the URL: no personal data in links or logs. */
export function ThankYou({ orderNumber }: { orderNumber: string | null }) {
  const raw = useSyncExternalStore(noopSubscribe, readSummary, () => null);
  const summary = useMemo(() => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as OrderSummary;
      return !orderNumber || parsed.orderNumber === orderNumber ? parsed : null;
    } catch {
      return null;
    }
  }, [raw, orderNumber]);

  const number = summary?.orderNumber ?? orderNumber;

  // The visitor arrives from the bottom of the checkout form; the confirmation must be what they see.
  useEffect(() => window.scrollTo({ top: 0, behavior: "instant" }), []);

  return (
    <div className="mx-auto max-w-2xl text-center">
      <svg viewBox="0 0 96 96" aria-hidden="true" className="order-check mx-auto size-24 text-success md:size-28">
        <circle cx="48" cy="48" r="45" pathLength="1" />
        <path d="M30 49.5 43 62l24-27" pathLength="1" />
      </svg>
      <h1 className="mt-8 animate-reveal text-h1 [animation-delay:80ms]">Поръчката е приета</h1>
      {number && (
        <p className="mt-6 animate-reveal text-ink-soft [animation-delay:160ms]">
          Номер на поръчката: <span className="font-medium text-plum-800 tabular-nums">{number}</span>
        </p>
      )}
      <GoldRule className="mx-auto mt-10 w-24" />
      <p className="mx-auto mt-10 max-w-xl font-serif text-[1.5rem] leading-snug text-ink italic">
        Благодарим ти! Ще се свържем с теб, за да потвърдим детайлите.
      </p>
      <p className="mt-4 text-ink-soft">
        Бижуто ще бъде изработено с внимание {SITE.makingTime} и изпратено с Еконт.
      </p>

      {summary && (
        <div className="mt-14 bg-cream-50 p-6 text-left md:p-10">
          <ul className="divide-y divide-line">
            {summary.lines.map((line, i) => (
              <li key={i} className="flex justify-between gap-4 py-3">
                <span>
                  <span className="font-serif text-lg text-plum-800">{line.name}</span>
                  <span className="text-ink-soft"> × {line.qty}</span>
                  {(Object.keys(line.options).length > 0 || line.customText) && (
                    <span className="block text-[0.8125rem] text-ink-soft">
                      {[...Object.values(line.options), line.customText && `„${line.customText}“`].filter(Boolean).join(" · ")}
                    </span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">{formatPrice(line.unitPriceEur * line.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-[0.9375rem]">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">Доставка</dt>
              <dd className="tabular-nums">
                {summary.shippingEur === 0
                  ? "Безплатна"
                  : summary.shippingEur == null
                    ? "по тарифа на Еконт"
                    : formatPrice(summary.shippingEur)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 text-[0.8125rem] text-ink-soft">
              <dt>До</dt>
              <dd className="text-right">{summary.deliveryLabel}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 pt-2">
              <dt className="nav-label">За плащане при получаване</dt>
              <dd className="font-serif text-2xl text-plum-800 tabular-nums">{formatPrice(summary.totalEur)}</dd>
            </div>
          </dl>
        </div>
      )}

      <p className="mt-12 text-ink-soft">
        Въпрос? Обади ни се на{" "}
        <a href={telHref(SITE.phone)} className="text-plum-800 underline underline-offset-4">
          {SITE.phone}
        </a>
        .
      </p>
      <ButtonLink href="/bizhuta" variant="secondary" className="mt-10">
        Обратно към бижутата
      </ButtonLink>
    </div>
  );
}
