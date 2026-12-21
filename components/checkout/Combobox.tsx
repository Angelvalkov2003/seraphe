"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface ComboOption {
  value: string;
  label: string;
  hint?: string;
}

/**
 * Accessible combobox (WAI-ARIA 1.2 list autocomplete). The parent owns the options,
 * typically fetched for `query`; selection is reported through `onSelect`.
 */
export function Combobox({
  id,
  label,
  placeholder,
  query,
  onQueryChange,
  options,
  onSelect,
  loading,
  error,
  emptyText = "Няма резултати",
  required,
  autoComplete = "off",
}: {
  id: string;
  label: string;
  placeholder?: string;
  query: string;
  onQueryChange: (q: string) => void;
  options: ComboOption[];
  onSelect: (option: ComboOption) => void;
  loading?: boolean;
  error?: string;
  emptyText?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const choose = (option: ComboOption) => {
    onSelect(option);
    setOpen(false);
  };

  const showList = open && query.trim().length >= 2;

  return (
    <div ref={wrapRef} className="relative">
      <label htmlFor={id} className="nav-label block text-ink">
        {label}
        {required && (
          <span className="text-gold-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          onQueryChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(options.length - 1, i + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(0, i - 1));
          } else if (e.key === "Enter" && options[active]) {
            e.preventDefault();
            choose(options[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className="mt-2.5 block h-12 w-full rounded-none border border-line bg-cream-50 px-4 text-ink outline-none transition-colors placeholder:text-ink-soft/60 focus:border-plum-800 focus:bg-white aria-invalid:border-danger"
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto border border-line bg-white shadow-float"
        >
          {loading && options.length === 0 && <li className="px-4 py-3 text-sm text-ink-soft">Търсене…</li>}
          {!loading && options.length === 0 && <li className="px-4 py-3 text-sm text-ink-soft">{emptyText}</li>}
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(option)}
              onMouseEnter={() => setActive(index)}
              className={cn("cursor-pointer px-4 py-2.5", index === active && "bg-cream-100")}
            >
              <span className="block text-[0.9375rem] text-ink">{option.label}</span>
              {option.hint && <span className="block text-[0.75rem] text-ink-soft">{option.hint}</span>}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
