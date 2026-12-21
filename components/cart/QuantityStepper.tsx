"use client";

import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { MAX_QTY_PER_LINE } from "@/lib/cart/types";
import { cn } from "@/lib/cn";

export function QuantityStepper({
  value,
  onChange,
  label,
  className,
}: {
  value: number;
  onChange: (qty: number) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex h-10 items-center border border-line", className)} role="group" aria-label={`Брой: ${label}`}>
      <button
        type="button"
        className="inline-flex size-10 items-center justify-center text-ink-soft transition-colors hover:text-plum-800 disabled:opacity-40"
        onClick={() => onChange(value - 1)}
        aria-label="Намали броя"
      >
        <MinusIcon size={14} />
      </button>
      <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="inline-flex size-10 items-center justify-center text-ink-soft transition-colors hover:text-plum-800 disabled:opacity-40"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QTY_PER_LINE}
        aria-label="Увеличи броя"
      >
        <PlusIcon size={14} />
      </button>
    </div>
  );
}
