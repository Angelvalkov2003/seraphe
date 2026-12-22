import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import type { CategoryNode } from "@/lib/catalog";
import type { Product, ProductSort } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { pluralizeItems } from "@/lib/format";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";
import { ProductGrid } from "./ProductGrid";

const SORTS: { value: ProductSort; label: string }[] = [
  { value: "new", label: "Ново" },
  { value: "price-asc", label: "Цена ↑" },
  { value: "price-desc", label: "Цена ↓" },
];

export function parseSort(value: string | string[] | undefined): ProductSort {
  return SORTS.some((s) => s.value === value) ? (value as ProductSort) : "new";
}

function Chip({ href, active, children }: { href: string; active: boolean; children: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      scroll={false}
      className={cn(
        "nav-label inline-flex min-h-11 shrink-0 items-center border px-5 transition-colors duration-300",
        active ? "border-plum-800 bg-plum-800 text-cream-100" : "border-line text-ink-soft hover:border-plum-800 hover:text-plum-800",
      )}
    >
      {children}
    </Link>
  );
}

export function CatalogView({
  title,
  intro,
  crumbs,
  tree,
  activeTop,
  tabs,
  activeTab,
  basePath,
  sort,
  products,
}: {
  title: string;
  intro?: string;
  crumbs: Crumb[];
  tree: CategoryNode[];
  /** Slug of the active top-level category, or null for "all". */
  activeTop: string | null;
  /** Sub-category tabs of the active top-level category. */
  tabs?: { href: string; label: string; active: boolean }[];
  activeTab?: string;
  basePath: string;
  sort: ProductSort;
  products: Product[];
}) {
  const sortHref = (value: ProductSort) => (value === "new" ? basePath : `${basePath}?sort=${value}`);
  const withSort = (href: string) => (sort === "new" ? href : `${href}?sort=${sort}`);

  return (
    <>
      <Container className="pt-8 md:pt-12">
        <Breadcrumbs items={crumbs} />
        <header className="mt-10 max-w-2xl md:mt-14">
          <h1 className="text-h1">{title}</h1>
          {intro && <p className="mt-5 text-ink-soft">{intro}</p>}
        </header>
      </Container>

      <div className="sticky top-16 z-20 mt-10 border-y border-line bg-white/95 backdrop-blur-sm lg:top-18">
        <Container className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Категории" className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0 [scrollbar-width:none]">
            <ul className="flex gap-2">
              <li>
                <Chip href={withSort("/bizhuta")} active={activeTop === null}>
                  Всички
                </Chip>
              </li>
              {tree.map((c) => (
                <li key={c.slug}>
                  <Chip href={withSort(`/bizhuta/${c.slug}`)} active={activeTop === c.slug}>
                    {c.name}
                  </Chip>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center justify-between gap-6 lg:justify-end">
            <p className="text-[0.8125rem] whitespace-nowrap text-ink-soft" aria-live="polite">
              {pluralizeItems(products.length)}
            </p>
            <nav aria-label="Подреждане" className="flex items-center gap-1">
              <span className="mr-1 hidden text-[0.8125rem] text-ink-soft sm:inline">Подреди:</span>
              {SORTS.map((s) => (
                <Link
                  key={s.value}
                  href={sortHref(s.value)}
                  scroll={false}
                  aria-current={sort === s.value ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center px-2 text-[0.8125rem] whitespace-nowrap transition-colors",
                    sort === s.value ? "text-plum-800 underline decoration-gold-400 underline-offset-6" : "text-ink-soft hover:text-plum-800",
                  )}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>
        </Container>
      </div>

      <Container className="pt-10 pb-24 md:pt-14 md:pb-36">
        {tabs && tabs.length > 1 && (
          <nav aria-label="Подкатегории" className="mb-10 flex flex-wrap gap-x-8 gap-y-2 border-b border-line">
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={withSort(tab.href)}
                scroll={false}
                aria-current={tab.active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-flex min-h-12 items-center border-b font-serif text-xl transition-colors",
                  tab.active ? "border-plum-800 text-plum-800" : "border-transparent text-ink-soft hover:text-plum-800",
                )}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        )}
        <h2 className="sr-only">{activeTab ?? "Всички бижута"}</h2>

        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={2} />
        ) : (
          <div className="mx-auto max-w-md py-16 text-center">
            <p className="font-serif text-3xl text-plum-800">Скоро тук</p>
            <p className="mt-4 text-ink-soft">В момента няма бижута в тази категория. Разгледай останалите.</p>
            <ButtonLink href="/bizhuta" variant="secondary" className="mt-8">
              Всички бижута
            </ButtonLink>
          </div>
        )}
      </Container>
    </>
  );
}
