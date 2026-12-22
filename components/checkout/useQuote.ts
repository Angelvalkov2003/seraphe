"use client";

import { useEffect, useState } from "react";
import type { CartItemInput, DeliveryInput } from "@/lib/checkout/schema";
import { useDebounced } from "@/lib/use-debounced";

/** The JSON the quote endpoint returns (mirrors lib/checkout/pricing Quote). */
export interface QuoteResponse {
  lines: { productId: string; unitPriceEur: number; qty: number; options: Record<string, string>; customText: string }[];
  problems: { productId: string; reason: "missing" | "unavailable" | "options" }[];
  subtotalEur: number;
  shippingEur: number | null;
  freeShipping: boolean;
  freeShippingThresholdEur: number;
  totalEur: number;
  shippingNote: string | null;
  officeProblem: string | null;
}

interface State {
  key: string;
  data: QuoteResponse | null;
  error: string | null;
}

/**
 * Re-prices the cart on the server and asks Econt for the delivery price whenever the
 * items or the destination change (debounced). Prices never come from the browser.
 */
export function useQuote(items: CartItemInput[], delivery: DeliveryInput | null) {
  const body = JSON.stringify({ items, delivery });
  const key = useDebounced(body, 350);
  const [state, setState] = useState<State>({ key: "", data: null, error: null });
  const [last, setLast] = useState<QuoteResponse | null>(null);

  useEffect(() => {
    if (items.length === 0) return;
    const controller = new AbortController();
    fetch("/api/checkout/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: key,
      signal: controller.signal,
    })
      .then(async (res) => {
        const json = (await res.json()) as QuoteResponse & { error?: string };
        if (res.ok) {
          setState({ key, data: json, error: null });
          setLast(json);
        } else {
          setState({ key, data: null, error: json.error ?? "Цената не можа да бъде изчислена." });
        }
      })
      .catch((e: unknown) => {
        if ((e as Error).name !== "AbortError") setState({ key, data: null, error: "Няма връзка. Провери интернета." });
      });
    return () => controller.abort();
    // `key` carries everything the request depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const settled = state.key === body;
  return {
    /** The latest successful quote, kept while a newer one loads so totals don't flicker. */
    quote: settled ? state.data : last,
    loading: !settled && items.length > 0,
    error: settled ? state.error : null,
  };
}
