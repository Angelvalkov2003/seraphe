import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { adminCatalog } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Продукт" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/produkti/[id]">) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const { categories, products, readOnly } = await adminCatalog();
  const product = products.find((p) => p.id === id);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/produkti" className="nav-label inline-flex min-h-11 items-center text-ink-soft hover:text-plum-800">
        ← Продукти
      </Link>
      <PageHeader
        title={product.name}
        description={product.isVisible ? undefined : "Скрит (чернова)"}
        actions={
          <ButtonLink href={`/produkt/${product.slug}`} target="_blank" variant="secondary">
            Виж в сайта ↗
          </ButtonLink>
        }
      />
      <ProductForm key={product.id} product={product} categories={categories} readOnly={readOnly} saved={saved === "1"} />
    </>
  );
}
