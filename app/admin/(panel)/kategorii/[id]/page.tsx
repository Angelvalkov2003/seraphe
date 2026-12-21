import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/CategoryForm";
import { PageHeader } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { adminCatalog } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Категория" };

export default async function EditCategoryPage({ params, searchParams }: PageProps<"/admin/kategorii/[id]">) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const { categories, products, readOnly } = await adminCatalog();
  const category = categories.find((c) => c.id === id);
  if (!category) notFound();

  return (
    <>
      <Link href="/admin/kategorii" className="nav-label inline-flex min-h-11 items-center text-ink-soft hover:text-plum-800">
        ← Категории
      </Link>
      <PageHeader
        title={category.name}
        actions={
          <ButtonLink href={`/bizhuta/${category.slug}`} target="_blank" variant="secondary">
            Виж в сайта ↗
          </ButtonLink>
        }
      />
      <CategoryForm
        key={category.id}
        category={category}
        parents={categories.filter((c) => !c.parentId)}
        productCount={products.filter((p) => p.categoryIds.includes(category.id)).length}
        readOnly={readOnly}
        saved={saved === "1"}
      />
    </>
  );
}
