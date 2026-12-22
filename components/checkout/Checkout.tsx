"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { ProductImage } from "@/components/catalog/ProductImage";
import { FormAlert, Honeypot, TextArea, TextField } from "@/components/forms/Field";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ChevronDownIcon } from "@/components/ui/icons";
import { placeOrder } from "@/app/(site)/porachka/actions";
import type { CartLine } from "@/lib/cart/types";
import { orderSchema, type CartItemInput } from "@/lib/checkout/schema";
import { cn } from "@/lib/cn";
import { formatPrice, pluralizeItems } from "@/lib/format";
import { HONEYPOT_NAME } from "@/lib/honeypot";
import { LAST_ORDER_KEY } from "@/lib/orders/types";
import { SITE } from "@/lib/site";
import { fieldErrors, type FieldErrors } from "@/lib/validation";
import { DeliveryFields, EMPTY_DELIVERY, toDeliveryInput, type DeliveryDraft } from "./DeliveryFields";
import { useQuote, type QuoteResponse } from "./useQuote";

const noopSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

const PROBLEM_TEXT = {
  missing: "Вече не се предлага.",
  unavailable: "Изчерпано в момента.",
  options: "Избраният размер вече не е наличен.",
} as const;

function toItems(lines: CartLine[]): CartItemInput[] {
  return lines.map((l) => ({ productId: l.productId, qty: l.qty, options: l.options, customText: l.customText }));
}

function deliveryPayload(draft: DeliveryDraft) {
  const { type, cityId, cityName, postCode } = draft;
  return type === "address"
    ? { type, cityId, cityName, postCode, street: draft.street, num: draft.num, other: draft.other }
    : { type, cityId, cityName, postCode, officeCode: draft.officeCode, officeName: draft.officeName };
}

function Step({ index, title, children }: { index: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-8 first:border-t-0 first:pt-0">
      <legend className="flex items-baseline gap-4">
        <span className="font-serif text-2xl text-gold-600 tabular-nums" aria-hidden="true">
          0{index}
        </span>
        <span className="font-serif text-h3 text-plum-800">{title}</span>
      </legend>
      <div className="mt-7 space-y-7">{children}</div>
    </fieldset>
  );
}

function SummaryLines({ lines, problems }: { lines: CartLine[]; problems: Map<string, string> }) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((line) => {
        const problem = problems.get(line.productId);
        const details = [...Object.values(line.options), line.customText && `„${line.customText}“`].filter(Boolean);
        return (
          <li key={line.key} className="flex gap-4 py-4">
            <div className="relative aspect-4/5 w-16 shrink-0 overflow-hidden bg-cream-200">
              {line.image && <ProductImage image={{ ...line.image, alt: "" }} fill sizes="64px" className="object-cover" />}
              <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-plum-800 text-[0.6875rem] text-cream-100 tabular-nums">
                {line.qty}
                <span className="sr-only"> бр.</span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-[1.0625rem] leading-snug text-plum-800">{line.name}</p>
              {details.length > 0 && <p className="mt-0.5 text-[0.8125rem] text-ink-soft">{details.join(" · ")}</p>}
              {problem && <p className="mt-1 text-[0.8125rem] text-danger">{problem}</p>}
            </div>
            <p className={cn("shrink-0 text-sm tabular-nums", problem && "text-ink-soft line-through")}>
              {formatPrice(line.priceEur * line.qty)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Totals({
  subtotal,
  quote,
  loading,
  hasDestination,
}: {
  subtotal: number;
  quote: QuoteResponse | null;
  loading: boolean;
  hasDestination: boolean;
}) {
  const subtotalEur = quote?.subtotalEur ?? subtotal;
  let shipping: ReactNode;
  if (quote?.freeShipping) shipping = <span className="text-plum-800">Безплатна</span>;
  else if (!hasDestination) shipping = <span className="text-ink-soft">избери адрес</span>;
  else if (loading && !quote) shipping = <span className="text-ink-soft">изчисляване…</span>;
  else if (quote?.shippingEur != null) shipping = formatPrice(quote.shippingEur);
  else shipping = <span className="text-ink-soft">по тарифа на Еконт</span>;

  const total = quote && hasDestination ? quote.totalEur : subtotalEur;

  return (
    <dl className={cn("space-y-3 text-[0.9375rem] transition-opacity", loading && "opacity-70")} aria-live="polite">
      <div className="flex justify-between gap-4">
        <dt className="text-ink-soft">Бижута</dt>
        <dd className="tabular-nums">{formatPrice(subtotalEur)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-ink-soft">Доставка</dt>
        <dd className="text-right tabular-nums">{shipping}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
        <dt className="nav-label text-ink">Общо</dt>
        <dd className="font-serif text-[1.75rem] leading-none text-plum-800 tabular-nums">{formatPrice(total)}</dd>
      </div>
      {quote?.shippingNote && hasDestination && <p className="text-[0.8125rem] text-ink-soft">{quote.shippingNote}</p>}
      {!quote?.freeShipping && quote && quote.freeShippingThresholdEur > 0 && (
        <p className="text-[0.8125rem] text-ink-soft">
          Безплатна доставка при поръчка над {formatPrice(quote.freeShippingThresholdEur)}.
        </p>
      )}
    </dl>
  );
}

export function Checkout({ econtEnabled }: { econtEnabled: boolean }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { lines, subtotal, count, replace, remove, clear } = useCart();
  const [draft, setDraft] = useState<DeliveryDraft>(EMPTY_DELIVERY);
  const [contact, setContact] = useState({ name: "", phone: "", email: "", note: "" });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const items = useMemo(() => toItems(lines), [lines]);
  const delivery = toDeliveryInput(draft, econtEnabled);
  const { quote, loading, error: quoteError } = useQuote(items, delivery);

  const officeProblem = (!loading && delivery && quote?.officeProblem) || null;

  // Keep the displayed prices in step with the server (prices are not part of the request, so no loop).
  useEffect(() => {
    if (!quote) return;
    let changed = false;
    const next = lines.map((line) => {
      const fresh = quote.lines.find(
        (q) => q.productId === line.productId && JSON.stringify(q.options) === JSON.stringify(line.options),
      );
      if (fresh && fresh.unitPriceEur !== line.priceEur) {
        changed = true;
        return { ...line, priceEur: fresh.unitPriceEur };
      }
      return line;
    });
    if (changed) replace(next);
  }, [quote, lines, replace]);

  const problems = useMemo(
    () => new Map((quote?.problems ?? []).map((p) => [p.productId, PROBLEM_TEXT[p.reason]])),
    [quote],
  );

  const update = (patch: Partial<typeof contact>) => setContact((c) => ({ ...c, ...patch }));
  const updateDelivery = (patch: Partial<DeliveryDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const focusFirstError = () =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    const honeypot = String(new FormData(event.currentTarget).get(HONEYPOT_NAME) ?? "");
    const payload = { ...contact, delivery: deliveryPayload(draft), acceptTerms, items };

    const parsed = orderSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setMessage("Провери отбелязаните полета.");
      focusFirstError();
      return;
    }
    if (problems.size > 0) {
      setMessage("Премахни бижутата, които вече не са налични, и опитай отново.");
      return;
    }
    setErrors({});
    if (officeProblem) {
      setMessage(officeProblem);
      focusFirstError();
      return;
    }

    startTransition(async () => {
      const result = await placeOrder(payload, honeypot);
      if (!result.ok) {
        setErrors(result.errors ?? {});
        setMessage(result.message);
        if (result.errors) focusFirstError();
        return;
      }
      try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(result.summary));
      } catch {
        // The thank-you page still shows the order number from the URL.
      }
      setPlaced(true);
      clear();
      router.replace(`/porachka/blagodarim?no=${encodeURIComponent(result.summary.orderNumber)}`);
    });
  };

  if (!hydrated || placed) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-ink-soft" role="status">
        {placed ? "Поръчката е приета. Пренасочване…" : "Зареждане…"}
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <p className="font-serif text-h2 text-plum-800">Количката е празна</p>
        <p className="mt-4 text-ink-soft">Добави бижу, за да направиш поръчка.</p>
        <ButtonLink href="/bizhuta" variant="secondary" className="mt-10">
          Разгледай бижутата
        </ButtonLink>
      </div>
    );
  }

  const hasDestination = delivery !== null;
  const summary = (
    <>
      <SummaryLines lines={lines} problems={problems} />
      {problems.size > 0 && (
        <button
          type="button"
          onClick={() => lines.filter((l) => problems.has(l.productId)).forEach((l) => remove(l.key))}
          className="mt-2 min-h-11 text-[0.8125rem] text-plum-800 underline underline-offset-4"
        >
          Премахни неналичните
        </button>
      )}
      <div className="mt-5 border-t border-line pt-5">
        <Totals subtotal={subtotal} quote={quote} loading={loading} hasDestination={hasDestination} />
        {quoteError && <p className="mt-3 text-[0.8125rem] text-danger">{quoteError}</p>}
      </div>
    </>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      {/* Mobile: the order sits above the form, folded. */}
      <details className="group border-y border-line bg-cream-50 lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 [&::-webkit-details-marker]:hidden">
          <span className="nav-label flex items-center gap-2 text-plum-800">
            Поръчка · {pluralizeItems(count)}
            <ChevronDownIcon size={16} className="transition-transform group-open:rotate-180" />
          </span>
          <span className="font-serif text-xl text-plum-800 tabular-nums">
            {formatPrice(quote && hasDestination ? quote.totalEur : (quote?.subtotalEur ?? subtotal))}
          </span>
        </summary>
        <div className="px-4 pb-6">{summary}</div>
      </details>

      <form ref={formRef} onSubmit={onSubmit} noValidate className="relative space-y-12 lg:col-span-7">
        <Honeypot />
        <Step index={1} title="Твоите данни">
          <TextField
            id="name"
            label="Име и фамилия"
            required
            autoComplete="name"
            value={contact.name}
            onChange={(e) => update({ name: e.target.value })}
            error={errors.name}
          />
          <div className="grid gap-7 sm:grid-cols-2">
            <TextField
              id="phone"
              label="Телефон"
              required
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0888 123 456"
              hint="Куриерът ще се обади преди доставка."
              value={contact.phone}
              onChange={(e) => update({ phone: e.target.value })}
              error={errors.phone}
            />
            <TextField
              id="email"
              label="Имейл"
              type="email"
              autoComplete="email"
              hint="По желание."
              value={contact.email}
              onChange={(e) => update({ email: e.target.value })}
              error={errors.email}
            />
          </div>
        </Step>

        <Step index={2} title="Доставка с Еконт">
          <DeliveryFields draft={draft} onChange={updateDelivery} econtEnabled={econtEnabled} errors={officeProblem ? { ...errors, "delivery.officeName": officeProblem } : errors} />
          <TextArea
            id="note"
            label="Бележка към поръчката"
            hint="По желание: удобен час, пожелание за подаръчна опаковка, картичка."
            value={contact.note}
            onChange={(e) => update({ note: e.target.value })}
            error={errors.note}
          />
        </Step>

        <Step index={3} title="Плащане">
          <div className="border border-plum-800 bg-cream-50 px-5 py-4">
            <p className="font-medium text-plum-800">Наложен платеж</p>
            <p className="mt-1 text-[0.9375rem] text-ink-soft">
              Плащаш в брой или с карта на куриера, когато получиш пратката. Можеш да я прегледаш преди плащане.
            </p>
          </div>
          <div>
            <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem] leading-relaxed">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                aria-invalid={errors.acceptTerms ? true : undefined}
                aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined}
                className="mt-1 size-5 shrink-0 accent-plum-800"
              />
              <span>
                Прочетох и приемам{" "}
                <Link href="/obshti-usloviya" target="_blank" className="text-plum-800 underline underline-offset-4">
                  Общите условия
                </Link>{" "}
                и{" "}
                <Link href="/poveritelnost" target="_blank" className="text-plum-800 underline underline-offset-4">
                  Политиката за поверителност
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms && (
              <p id="acceptTerms-error" className="mt-2 pl-8 text-[0.8125rem] text-danger">
                {errors.acceptTerms}
              </p>
            )}
          </div>
        </Step>

        <div className="space-y-5 border-t border-line pt-8">
          {message && <FormAlert tone="error">{message}</FormAlert>}
          <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>
            {pending ? "Изпращане…" : "Потвърди поръчката"}
          </Button>
          <p className="text-[0.8125rem] text-ink-soft">
            След потвърждението ще ти се обадим, за да уточним поръчката. Изработката е {SITE.makingTime}.
          </p>
        </div>
      </form>

      <aside className="hidden lg:col-span-5 lg:block" aria-label="Твоята поръчка">
        <div className="sticky top-28 bg-cream-50 p-8">
          <p className="eyebrow text-lavender-500">Твоята поръчка</p>
          <div className="mt-4">{summary}</div>
        </div>
      </aside>
    </div>
  );
}
