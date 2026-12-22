import type { Metadata } from "next";
import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { Notice, PageHeader, Select, Td, Th } from "@/components/admin/ui";
import { TextField } from "@/components/forms/Field";
import { Button, ButtonLink } from "@/components/ui/Button";
import { adminCatalog } from "@/lib/admin/data";
import { isAvailable } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Продукти" };

const pick = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 80) : "");

export default async function ProductsPage({ searchParams }: PageProps<"/admin/produkti">) {
  const params = await searchParams;
  const q = pick(params.q);
  const category = pick(params.category);
  const visibility = pick(params.visibility);
  const stock = pick(params.stock);
  const { categories, products, readOnly } = await adminCatalog();

  const term = q.toLocaleLowerCase("bg-BG");
  const shown = products.filter(
    (p) =>
      (!term || p.name.toLocaleLowerCase("bg-BG").includes(term) || p.slug.includes(term)) &&
      (!category || p.categoryIds.includes(category)) &&
      (!visibility || (visibility === "visible" ? p.isVisible : !p.isVisible)) &&
      (!stock || (stock === "in" ? isAvailable(p) : !isAvailable(p))),
  );
  const added = products.find((p) => p.id === params.added);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <>
      {added && (
        <Notice tone="success">
          ✓ Продуктът <strong className="font-semibold">{added.name}</strong> е добавен{added.isVisible ? " и се вижда в сайта" : ", но е скрит от сайта"}.
        </Notice>
      )}
      <PageHeader
        title="Продукти"
        description={`${shown.length} от ${products.length}`}
        actions={<ButtonLink href="/admin/produkti/nov">Нов продукт</ButtonLink>}
      />
      {readOnly && <Notice tone="warning">Базата не е свързана: показани са продуктите от стария сайт, само за преглед.</Notice>}

      <form className="mb-6 grid gap-4 sm:grid-cols-2 sm:items-end xl:grid-cols-[1fr_12rem_10rem_10rem_auto]">
        <TextField id="q" name="q" label="Търсене" placeholder="Име на бижу" defaultValue={q} />
        <div>
          <label htmlFor="category" className="nav-label block text-ink">Категория</label>
          <Select id="category" name="category" defaultValue={category} className="mt-2.5">
            <option value="">Всички</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId ? `— ${c.name}` : c.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="visibility" className="nav-label block text-ink">Статус</label>
          <Select id="visibility" name="visibility" defaultValue={visibility} className="mt-2.5">
            <option value="">Всички</option>
            <option value="visible">Видими</option>
            <option value="hidden">Скрити</option>
          </Select>
        </div>
        <div>
          <label htmlFor="stock" className="nav-label block text-ink">Наличност</label>
          <Select id="stock" name="stock" defaultValue={stock} className="mt-2.5">
            <option value="">Всички</option>
            <option value="in">В наличност</option>
            <option value="out">Изчерпани</option>
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          Покажи
        </Button>
      </form>

      {shown.length === 0 ? (
        <p className="border border-dashed border-line px-6 py-12 text-center text-ink-soft">Няма продукти по тези критерии.</p>
      ) : (
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[44rem] text-[0.9375rem]">
            <thead className="border-b border-line bg-cream-50">
              <tr>
                <Th className="w-16"><span className="sr-only">Снимка</span></Th>
                <Th>Име</Th>
                <Th>Категории</Th>
                <Th className="text-right">Цена</Th>
                <Th>Наличност</Th>
                <Th>Показване</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((p) => (
                <tr key={p.id} className="hover:bg-cream-50">
                  <Td>
                    <div className="relative aspect-4/5 w-12 overflow-hidden bg-cream-100">
                      {p.images[0] && <ProductImage image={{ ...p.images[0], alt: "" }} fill sizes="48px" className="object-cover" />}
                    </div>
                  </Td>
                  <Td>
                    <Link href={`/admin/produkti/${p.id}`} className="font-medium text-plum-800 underline-offset-4 hover:underline">
                      {p.name}
                    </Link>
                  </Td>
                  <Td className="text-[0.875rem] text-ink-soft">{p.categoryIds.map((id) => categoryName.get(id)).filter(Boolean).join(", ")}</Td>
                  <Td className="text-right whitespace-nowrap tabular-nums">{formatPrice(p.priceEur)}</Td>
                  <Td className="text-[0.875rem]">
                    {isAvailable(p) ? (p.stockQty != null ? `${p.stockQty} бр.` : "В наличност") : <span className="text-danger">Изчерпан</span>}
                  </Td>
                  <Td className="text-[0.875rem]">
                    {p.isVisible ? "Видим" : <span className="text-ink-soft">Скрит</span>}
                    {p.isFeatured && <span className="text-gold-600"> · избран</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
