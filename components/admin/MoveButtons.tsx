"use client";

import { useTransition } from "react";
import { moveCategory } from "@/lib/admin/actions/categories";

export function MoveButtons({ id, first, last, disabled }: { id: string; first: boolean; last: boolean; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const btn = "inline-flex size-10 items-center justify-center text-ink-soft hover:text-plum-800 disabled:opacity-30";
  return (
    <span className="inline-flex">
      <button type="button" className={btn} disabled={disabled || first || pending} onClick={() => start(async () => void (await moveCategory(id, "up")))} aria-label="Нагоре">
        ↑
      </button>
      <button type="button" className={btn} disabled={disabled || last || pending} onClick={() => start(async () => void (await moveCategory(id, "down")))} aria-label="Надолу">
        ↓
      </button>
    </span>
  );
}
