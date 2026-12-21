import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, parseSort } from "@/components/catalog/CatalogView";
import { getCategories, getCategoryBySlug, getCategoryTree, getProducts } from "@/lib/catalog";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/bizhuta/[category]">): Promise<Metadata> {
  const category = await getCategoryBySlug((await params).category);
  if (!category) return {};
  return {
    title: category.name,
    description: category.description || `${category.name}, ръчно изработени от Seraphè.`,
    alternates: { canonical: `/bizhuta/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/bizhuta/[category]">) {
  const [{ category: slug }, query] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const sort = parseSort(query.sort);
  const [tree, products] = await Promise.all([getCategoryTree(), getProducts({ categorySlug: slug, sort })]);
  const top = tree.find((c) => c.id === category.id || c.id === category.parentId) ?? null;

  const tabs = top && top.children.length > 0
    ? [
        { href: `/bizhuta/${top.slug}`, label: "Всички", active: category.id === top.id },
        ...top.children.map((child) => ({ href: `/bizhuta/${child.slug}`, label: child.name, active: child.id === category.id })),
      ]
    : undefined;

  const crumbs = [
    { name: "Начало", href: "/" },
    { name: "Бижута", href: "/bizhuta" },
    ...(top && top.id !== category.id ? [{ name: top.name, href: `/bizhuta/${top.slug}` }] : []),
    { name: category.name },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(
          crumbs.map((c) => ({ name: c.name, path: c.href ?? `/bizhuta/${category.slug}` })),
        )}
      />
      <CatalogView
        title={top && top.id !== category.id ? `${top.name}: ${category.name.toLocaleLowerCase("bg-BG")}` : category.name}
        intro={category.description || undefined}
        crumbs={crumbs}
        tree={tree}
        activeTop={top?.slug ?? null}
        tabs={tabs}
        activeTab={category.name}
        basePath={`/bizhuta/${category.slug}`}
        sort={sort}
        products={products}
      />
    </>
  );
}
