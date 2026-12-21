const priceFormatter = new Intl.NumberFormat("bg-BG", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 25.9 → "25,90 €" */
export function formatPrice(amount: number): string {
  // Intl in some runtimes uses a narrow no-break space; normalise for consistent rendering.
  return priceFormatter.format(amount).replace(/\u202f/g, "\u00a0");
}

const dateFormatter = new Intl.DateTimeFormat("bg-BG", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Sofia",
});

export function formatDateTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** Money is kept in euro with two decimals; do arithmetic in cents to avoid float drift. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function pluralizeItems(count: number): string {
  return count === 1 ? "1 бижу" : `${count} бижута`;
}
