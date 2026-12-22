import type { Metadata } from "next";
import Link from "next/link";
import { MoveButtons } from "@/components/admin/MoveButtons";
import { Notice, PageHeader } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { adminCatalog } from "@/lib/admin/data";
import type { Category } from "@/lib/catalog/types";

export const metadata: Metadata = { title: "Категории" };

export default async function CategoriesPage({ searchParams }: PageProps<"/admin/kategorii">) {
  const { added: addedId } = await searchParams;
  const { categories, products, readOnly } = await adminCatalog();
  const count = (id: string) => products.filter((p) => p.categoryIds.includes(id)).length;
  const added = categories.find((c) => c.id === addedId);
  const roots = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);

  const Row = ({ c, siblings, nested }: { c: Category; siblings: Category[]; nested?: boolean }) => (
    <li className="flex items-center gap-3 py-2">
      <MoveButtons id={c.id} first={siblings[0]?.id === c.id} last={siblings.at(-1)?.id === c.id} disabled={readOnly} />
      <Link href={`/admin/kategorii/${c.id}`} className={`flex-1 hover:text-plum-800 ${nested ? "pl-6" : "font-serif text-xl text-plum-800"}`}>
        {nested && <span className="text-ink-soft">└ </span>}
        {c.name}
      </Link>
      {!c.isVisible && <span className="text-[0.75rem] text-ink-soft">скрита</span>}
      <span className="text-right text-[0.875rem] whitespace-nowrap text-ink-soft tabular-nums">{count(c.id)} {count(c.id) === 1 ? "продукт" : "продукта"}</span>
    </li>
  );

  return (
    <>
      {added && (
        <Notice tone="success">
          ✓ Категорията <strong className="font-semibold">{added.name}</strong> е добавена{added.isVisible ? "" : ", но е скрита от сайта"}.
        </Notice>
      )}
      <PageHeader
        title="Категории"
        description="Редът тук е редът в менюто и на началната страница."
        actions={<ButtonLink href="/admin/kategorii/nova">Нова категория</ButtonLink>}
      />
      {readOnly && <Notice tone="warning">Базата не е свързана: показани са категориите от стария сайт, само за преглед.</Notice>}
      <ul className="max-w-3xl divide-y divide-line border-y border-line">
        {roots.map((root) => (
          <li key={root.id}>
            <ul>
              <Row c={root} siblings={roots} />
              {childrenOf(root.id).map((child, _i, arr) => (
                <Row key={child.id} c={child} siblings={arr} nested />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
