"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { BagIcon, ChevronDownIcon, CloseIcon, MenuIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { NAV_PAGES, SITE } from "@/lib/site";
import { Logo } from "./Logo";

export interface NavCategory {
  slug: string;
  name: string;
  children: { slug: string; name: string }[];
}

const [about, why, reviews, contacts] = NAV_PAGES;

function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return scrolled;
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "nav-label relative inline-flex min-h-11 items-center text-cream-100/85 transition-colors duration-300 hover:text-cream-100",
        "after:absolute after:inset-x-0 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-gold-300 after:transition-transform after:duration-500 after:ease-soft",
        "hover:after:scale-x-100",
        active && "text-cream-100 after:scale-x-100",
      )}
    >
      {label}
    </Link>
  );
}

function CartButton() {
  const { count, open } = useCart();
  return (
    <button
      type="button"
      onClick={open}
      className="relative inline-flex size-11 items-center justify-center text-cream-100 transition-opacity hover:opacity-80"
      aria-label={count ? `Количка, ${count} в нея` : "Количка, празна"}
    >
      <BagIcon />
      {count > 0 && (
        <span
          key={count}
          className="badge-pop absolute top-1 right-0.5 flex min-w-4.5 items-center justify-center rounded-full bg-gold-300 px-1 text-[0.625rem] leading-4.5 font-semibold text-plum-900 tabular-nums"
        >
          {count}
        </span>
      )}
    </button>
  );
}

function JewelleryMenu({ categories, active }: { categories: NavCategory[]; active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="group relative flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <NavLink href="/bizhuta" label="Бижута" active={active} />
      <button
        type="button"
        className="-mr-2 inline-flex size-9 items-center justify-center text-cream-100/70 hover:text-cream-100"
        aria-expanded={open}
        aria-controls="jewellery-menu"
        aria-label="Категории бижута"
        onClick={() => setOpen((v) => !v)}
      >
        <ChevronDownIcon size={14} className={cn("transition-transform duration-300", open && "rotate-180")} />
      </button>

      <div
        id="jewellery-menu"
        className={cn(
          "absolute top-full -left-6 pt-3 transition-[opacity,translate] duration-300 ease-soft",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <ul className="min-w-64 border-t border-gold-300/60 bg-white px-6 py-5 text-ink shadow-float">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/bizhuta/${c.slug}`}
                className="block py-2 font-serif text-xl text-plum-800 transition-colors hover:text-gold-600"
              >
                {c.name}
              </Link>
              {c.children.length > 0 && (
                <ul className="mb-1 border-l border-line pl-4">
                  {c.children.map((child) => (
                    <li key={child.slug}>
                      <Link
                        href={`/bizhuta/${child.slug}`}
                        className="block py-1.5 text-sm text-ink-soft transition-colors hover:text-plum-800"
                      >
                        {child.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li className="mt-3 border-t border-line pt-3">
            <Link href="/bizhuta" className="nav-label inline-flex min-h-11 items-center text-plum-800 link-underline">
              Всички бижута
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}

function MobileMenu({ categories, onClose }: { categories: NavCategory[]; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Меню"
      className="fixed inset-0 z-50 flex animate-fade flex-col overflow-y-auto bg-plum-900 text-cream-100 lg:hidden"
    >
      <div className="flex h-18 shrink-0 items-center justify-between px-5">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="-ml-2.5 inline-flex size-11 items-center justify-center"
          aria-label="Затвори менюто"
        >
          <CloseIcon />
        </button>
        <Logo className="w-32" />
        <span className="size-11" aria-hidden="true" />
      </div>

      <nav aria-label="Основна" className="flex flex-1 flex-col px-8 pt-8 pb-10">
        <p className="eyebrow text-gold-300">Бижута</p>
        <ul className="cascade-in mt-4 space-y-1">
          <li>
            <Link href="/bizhuta" onClick={onClose} className="block py-1.5 font-serif text-[2.125rem] leading-tight">
              Всички бижута
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/bizhuta/${c.slug}`} onClick={onClose} className="block py-1.5 font-serif text-[2.125rem] leading-tight">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>

        <span className="gold-rule my-8 block w-16" aria-hidden="true" />

        <ul className="cascade-in space-y-1 [--reveal-delay:300ms]">
          {NAV_PAGES.map((page) => (
            <li key={page.href}>
              <Link href={page.href} onClick={onClose} className="nav-label flex min-h-11 items-center text-cream-100/85">
                {page.label}
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-auto pt-10 font-serif text-xl text-gold-200 italic">{SITE.tagline}</p>
      </nav>
    </div>
  );
}

export function HeaderClient({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const is = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-plum-800 transition-colors duration-500",
        scrolled ? "border-gold-300/30" : "border-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto grid max-w-page grid-cols-[1fr_auto_1fr] items-center px-3 transition-[height] duration-500 ease-soft sm:px-6 lg:px-12",
          scrolled ? "h-16 lg:h-18" : "h-18 lg:h-24",
        )}
      >
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="inline-flex size-11 items-center justify-center text-cream-100 lg:hidden"
            aria-label="Отвори менюто"
            aria-expanded={menuOpen}
          >
            <MenuIcon />
          </button>
          <nav aria-label="Основна" className="hidden items-center gap-9 lg:flex">
            <JewelleryMenu categories={categories} active={is("/bizhuta") || is("/produkt")} />
            <NavLink href={about.href} label={about.label} active={is(about.href)} />
            <NavLink href={why.href} label={why.label} active={is(why.href)} />
          </nav>
        </div>

        <Logo
          priority
          className={cn(
            "transition-[width] duration-500 ease-soft",
            scrolled ? "w-28 lg:w-36" : "w-32 lg:w-48",
          )}
        />

        <div className="flex items-center justify-end gap-9">
          <nav aria-label="Допълнителна" className="hidden items-center gap-9 lg:flex">
            <NavLink href={reviews.href} label={reviews.label} active={is(reviews.href)} />
            <NavLink href={contacts.href} label={contacts.label} active={is(contacts.href)} />
          </nav>
          <CartButton />
        </div>
      </div>

      {menuOpen && <MobileMenu categories={categories} onClose={() => setMenuOpen(false)} />}
    </header>
  );
}
