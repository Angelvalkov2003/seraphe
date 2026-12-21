"use client";

import { MAX_QTY_PER_LINE, type CartLine } from "./types";

/**
 * A tiny external store over localStorage, consumed with useSyncExternalStore.
 * No cookies, no tracking: the cart never leaves the browser until checkout.
 */
const STORAGE_KEY = "seraphe.cart.v1";
const EMPTY: CartLine[] = [];

let lines: CartLine[] = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function isLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.key === "string" &&
    typeof v.productId === "string" &&
    typeof v.name === "string" &&
    typeof v.priceEur === "number" &&
    typeof v.qty === "number"
  );
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    lines = Array.isArray(parsed) ? parsed.filter(isLine) : EMPTY;
  } catch {
    lines = EMPTY;
  }
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    hydrated = false;
    hydrate();
    emit();
  });
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or quota: the cart still works for this tab.
  }
  emit();
}

export const cartStore = {
  subscribe(listener: () => void) {
    hydrate();
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): CartLine[] {
    hydrate();
    return lines;
  },
  getServerSnapshot(): CartLine[] {
    return EMPTY;
  },
  add(line: CartLine) {
    const existing = lines.find((l) => l.key === line.key);
    commit(
      existing
        ? lines.map((l) =>
            l.key === line.key ? { ...l, qty: Math.min(MAX_QTY_PER_LINE, l.qty + line.qty), priceEur: line.priceEur } : l,
          )
        : [...lines, { ...line, qty: Math.min(MAX_QTY_PER_LINE, line.qty) }],
    );
  },
  setQty(key: string, qty: number) {
    if (qty < 1) return cartStore.remove(key);
    commit(lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY_PER_LINE, qty) } : l)));
  },
  remove(key: string) {
    commit(lines.filter((l) => l.key !== key));
  },
  /** Replace prices/availability after the server has re-checked the cart. */
  replace(next: CartLine[]) {
    commit(next);
  },
  clear() {
    commit(EMPTY);
  },
};
