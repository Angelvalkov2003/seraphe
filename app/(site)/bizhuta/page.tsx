import type { Metadata } from "next";
import { CatalogView, parseSort } from "@/components/catalog/CatalogView";
import { getCategoryTree, getProducts } from "@/lib/catalog";
import { HOME } from "@/lib/content";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Бижута",
  description: "Всички ръчно изработени бижута Seraphè: колиета, гривни, обеци и комплекти от естествени камъни, перли и кристали.",
  alternates: { canonical: "/bizhuta" },
};

export default async function JewelleryPage({ searchParams }: PageProps<"/bizhuta">) {
  const sort = parseSort((await searchParams).sort);
  const [tree, products] = await Promise.all([getCategoryTree(), getProducts({ sort })]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Начало", path: "/" }, { name: "Бижута", path: "/bizhuta" }])} />
      <CatalogView
        title={HOME.collectionTitle}
        intro={HOME.collectionSubtitle}
        crumbs={[{ name: "Начало", href: "/" }, { name: "Бижута" }]}
        tree={tree}
        activeTop={null}
        basePath="/bizhuta"
        sort={sort}
        products={products}
      />
    </>
  );
}
