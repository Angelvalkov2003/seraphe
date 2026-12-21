import type { Metadata } from "next";
import Link from "next/link";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { PageHeader } from "@/components/admin/ui";
import { adminCatalog } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Нова категория" };

export default async function NewCategoryPage() {
  const { categories, readOnly } = await adminCatalog();
  return (
    <>
      <Link href="/admin/kategorii" className="nav-label inline-flex min-h-11 items-center text-ink-soft hover:text-plum-800">
        ← Категории
      </Link>
      <PageHeader title="Нова категория" />
      <CategoryForm category={null} parents={categories.filter((c) => !c.parentId)} productCount={0} readOnly={readOnly} />
    </>
  );
}
