import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/orders/types";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <h1 className="font-serif text-[2.25rem] leading-tight text-plum-800">{title}</h1>
        {description && <p className="mt-1 text-[0.9375rem] text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

const NOTICE_TONE = {
  info: "border-lavender-400 bg-cream-100 text-ink",
  warning: "border-gold-500 bg-cream-100 text-ink",
  success: "border-success bg-success/10 text-success",
} as const;

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warning" | "success" }) {
  return (
    <div
      role={tone === "success" ? "status" : undefined}
      className={cn("mb-8 border-l-2 px-4 py-3 text-[0.9375rem]", NOTICE_TONE[tone])}
    >
      {children}
    </div>
  );
}

const STATUS_TONE: Record<OrderStatus, string> = {
  new: "bg-gold-200 text-plum-950",
  confirmed: "bg-lavender-300/50 text-plum-900",
  shipped: "bg-plum-800 text-cream-100",
  delivered: "bg-success/15 text-success",
  returned: "bg-danger/10 text-danger",
  cancelled: "bg-cream-200 text-ink-soft",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[0.75rem] whitespace-nowrap", STATUS_TONE[status])}>
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

export function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border border-line p-5 md:p-6", className)}>
      {title && <h2 className="nav-label mb-4 text-ink-soft">{title}</h2>}
      {children}
    </section>
  );
}

export const selectClass =
  "block h-12 w-full rounded-none border border-line bg-cream-50 px-3 text-ink outline-none focus:border-plum-800 focus:bg-white";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(selectClass, className)} {...props} />;
}

export function Checkbox({ label, hint, ...props }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-plum-800" {...props} />
      <span>
        <span className="block text-[0.9375rem] text-ink">{label}</span>
        {hint && <span className="block text-[0.8125rem] text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return <th className={cn("nav-label px-3 py-3 text-left font-normal text-ink-soft", className)}>{children}</th>;
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-3 py-3 align-middle", className)}>{children}</td>;
}
