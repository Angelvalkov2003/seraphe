"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const LINKS = [
  { href: "/admin", label: "Начало", exact: true },
  { href: "/admin/porachki", label: "Поръчки" },
  { href: "/admin/produkti", label: "Продукти" },
  { href: "/admin/kategorii", label: "Категории" },
  { href: "/admin/nastroyki", label: "Настройки" },
];

export function AdminNav({ newOrders }: { newOrders: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Админ" className="-mx-2 flex gap-1 overflow-x-auto lg:mx-0 lg:flex-col">
      {LINKS.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "nav-label flex min-h-11 shrink-0 items-center justify-between gap-3 px-3 transition-colors",
              active ? "bg-plum-800 text-cream-100" : "text-cream-200/80 hover:text-cream-100",
            )}
          >
            {label}
            {href === "/admin/porachki" && newOrders > 0 && (
              <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[0.6875rem] text-plum-950 tabular-nums">
                {newOrders}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
