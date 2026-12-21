import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { adminCatalog } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Нов продукт" };

export default async function NewProductPage() {
  const { categories, readOnly } = await adminCatalog();
  return (
    <>
      <Link href="/admin/produkti" className="nav-label inline-flex min-h-11 items-center text-ink-soft hover:text-plum-800">
        ← Продукти
      </Link>
      <PageHeader title="Нов продукт" />
      <ProductForm product={null} categories={categories} readOnly={readOnly} />
    </>
  );
}
