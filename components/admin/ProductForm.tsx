"use client";

import { useRef, useState, useTransition, type ReactNode, type RefObject } from "react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { FormAlert, TextArea, TextField } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { deleteProduct, saveProduct, type ProductInput } from "@/lib/admin/actions/products";
import { IDLE, type ActionState } from "@/lib/admin/result";
import type { Category, Product } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { slugify } from "@/lib/slug";
import { ImageUploader } from "./ImageUploader";
import { ActionMessage } from "./OrderActions";
import { Card, Checkbox } from "./ui";

type Draft = Omit<ProductInput, "priceEur" | "compareAtPriceEur" | "stockQty" | "options"> & {
  priceEur: string;
  compareAtPriceEur: string;
  stockQty: string;
  options: { name: string; values: string }[];
};

const toNumber = (v: string): number | null => {
  const n = Number(v.replace(",", ".").replace(/\s/g, ""));
  return v.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * 100) / 100;
};

const priceText = (n: number | null | undefined) => (n == null ? "" : n.toFixed(2).replace(".", ","));

function fromProduct(p: Product | null): Draft {
  return {
    id: p?.id ?? null,
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    categoryIds: p?.categoryIds ?? [],
    priceEur: priceText(p?.priceEur),
    compareAtPriceEur: priceText(p?.compareAtPriceEur),
    shortDescription: p?.shortDescription ?? "",
    description: p?.description ?? "",
    materials: p?.materials ?? "",
    size: p?.size ?? "",
    options: (p?.options ?? []).map((o) => ({ name: o.name, values: o.values.join(", ") })),
    images: (p?.images ?? []).map((i) => ({ url: i.url, publicId: i.publicId, alt: i.alt })),
    stockStatus: p?.stockStatus ?? "in_stock",
    stockQty: p?.stockQty == null ? "" : String(p.stockQty),
    isCustom: p?.isCustom ?? false,
    isVisible: p?.isVisible ?? true,
    isFeatured: p?.isFeatured ?? false,
  };
}

function toInput(d: Draft): ProductInput {
  return {
    ...d,
    priceEur: toNumber(d.priceEur) ?? 0,
    compareAtPriceEur: toNumber(d.compareAtPriceEur),
    stockQty: d.stockQty.trim() === "" ? null : Math.max(0, Math.trunc(Number(d.stockQty)) || 0),
    options: d.options
      .filter((o) => o.name.trim() || o.values.trim())
      .map((o) => ({ name: o.name.trim(), values: o.values.split(",").map((v) => v.trim()).filter(Boolean) })),
  };
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Wraps the selection in the textarea with Markdown the site's RichText understands. */
function MarkdownToolbar({ target, onChange }: { target: RefObject<HTMLTextAreaElement | null>; onChange: (v: string) => void }) {
  const apply = (kind: "bold" | "list" | "heading") => {
    const el = target.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selected = value.slice(s, e);
    let insert: string;
    if (kind === "bold") insert = `**${selected || "текст"}**`;
    else if (kind === "heading") insert = `\n## ${selected || "Заглавие"}\n`;
    else insert = (selected || "елемент").split("\n").map((line) => `- ${line}`).join("\n");
    onChange(value.slice(0, s) + insert + value.slice(e));
    requestAnimationFrame(() => el.focus());
  };
  const btn = "min-h-9 border border-line px-3 text-[0.8125rem] hover:border-plum-800 hover:text-plum-800";
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      <button type="button" className={cn(btn, "font-bold")} onClick={() => apply("bold")}>
        Удебели
      </button>
      <button type="button" className={btn} onClick={() => apply("list")}>
        Списък
      </button>
      <button type="button" className={btn} onClick={() => apply("heading")}>
        Подзаглавие
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card title={title}>
      <div className="space-y-6">{children}</div>
    </Card>
  );
}

export function ProductForm({
  product,
  categories,
  readOnly,
  saved,
}: {
  product: Product | null;
  categories: Category[];
  readOnly: boolean;
  saved?: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(() => fromProduct(product));
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [state, setState] = useState<ActionState>(saved ? { status: "success", message: "Продуктът е създаден." } : IDLE);
  const [pending, startTransition] = useTransition();
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const errors = state.status === "error" ? (state.errors ?? {}) : {};

  const roots = categories.filter((c) => !c.parentId);
  const toggleCategory = (id: string, on: boolean) =>
    set({ categoryIds: on ? [...draft.categoryIds, id] : draft.categoryIds.filter((c) => c !== id) });

  const submit = () =>
    startTransition(async () => {
      const result = await saveProduct(toInput(draft));
      setState(result);
      if (result.status === "error") window.scrollTo({ top: 0, behavior: "smooth" });
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="pb-28"
    >
      {readOnly && (
        <div className="mb-6">
          <FormAlert tone="error">Базата не е свързана: формата е само за преглед.</FormAlert>
        </div>
      )}
      {state.status !== "idle" && (
        <div className="mb-6">
          <ActionMessage state={state} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Section title="Основни">
            <TextField
              id="name"
              label="Име"
              required
              value={draft.name}
              onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
              error={errors.name}
            />
            <TextField
              id="slug"
              label="Адрес (slug)"
              hint={`seraphe.bg/produkt/${draft.slug || "…"}`}
              value={draft.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set({ slug: e.target.value.toLowerCase() });
              }}
              error={errors.slug}
            />
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField
                id="price"
                label="Цена, €"
                required
                inputMode="decimal"
                placeholder="25,90"
                value={draft.priceEur}
                onChange={(e) => set({ priceEur: e.target.value })}
                error={errors.priceEur}
              />
              <TextField
                id="compareAt"
                label="Стара цена, €"
                hint="Само при намаление: показва се зачеркната."
                inputMode="decimal"
                value={draft.compareAtPriceEur}
                onChange={(e) => set({ compareAtPriceEur: e.target.value })}
                error={errors.compareAtPriceEur}
              />
            </div>
          </Section>

          <Section title="Снимки">
            {draft.images.length > 0 && (
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {draft.images.map((img, i) => (
                  <li key={img.url} className="text-[0.8125rem]">
                    <div className="relative aspect-4/5 overflow-hidden bg-cream-100">
                      <ProductImage image={img} fill sizes="200px" className="object-cover" />
                      {i === 0 && (
                        <span className="absolute top-2 left-2 bg-plum-800 px-2 py-0.5 text-[0.6875rem] text-cream-100">Главна</span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3">
                      <span className="mr-auto inline-flex">
                        <button type="button" aria-label="Наляво" disabled={i === 0} onClick={() => set({ images: move(draft.images, i, i - 1) })} className="size-9 hover:text-plum-800 disabled:opacity-30">
                          ←
                        </button>
                        <button type="button" aria-label="Надясно" disabled={i === draft.images.length - 1} onClick={() => set({ images: move(draft.images, i, i + 1) })} className="size-9 hover:text-plum-800 disabled:opacity-30">
                          →
                        </button>
                      </span>
                      {i > 0 && (
                        <button type="button" onClick={() => set({ images: move(draft.images, i, 0) })} className="min-h-9 text-plum-800 underline underline-offset-4">
                          Главна
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => set({ images: draft.images.filter((_, k) => k !== i) })}
                        className="min-h-9 text-ink-soft underline underline-offset-4 hover:text-danger"
                      >
                        Махни
                      </button>
                    </div>
                    <label className="sr-only" htmlFor={`alt-${i}`}>
                      Описание на снимката
                    </label>
                    <input
                      id={`alt-${i}`}
                      value={img.alt}
                      placeholder="Описание (alt)"
                      onChange={(e) => set({ images: draft.images.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)) })}
                      className="mt-1 block h-9 w-full border border-line bg-cream-50 px-2 outline-none focus:border-plum-800"
                    />
                  </li>
                ))}
              </ul>
            )}
            <ImageUploader
              kind="product"
              slug={draft.slug}
              disabled={readOnly}
              onUploaded={(uploaded) =>
                setDraft((d) => ({ ...d, images: [...d.images, ...uploaded.map((u) => ({ ...u, alt: d.name }))] }))
              }
            />
            <p className="text-[0.8125rem] text-ink-soft">Първата снимка е главната. Премахнатите снимки се изтриват от Cloudinary при запис.</p>
          </Section>

          <Section title="Описание">
            <TextArea
              id="short"
              label="Кратко описание"
              hint="Едно-две изречения до цената."
              value={draft.shortDescription}
              onChange={(e) => set({ shortDescription: e.target.value })}
              className="[&_textarea]:min-h-24"
            />
            <div>
              <label htmlFor="description" className="nav-label block text-ink">
                Пълно описание
              </label>
              <div className="mt-2.5">
                <MarkdownToolbar target={descriptionRef} onChange={(description) => set({ description })} />
                <textarea
                  ref={descriptionRef}
                  id="description"
                  value={draft.description}
                  onChange={(e) => set({ description: e.target.value })}
                  className="block min-h-64 w-full border border-line bg-cream-50 px-4 py-3 leading-relaxed outline-none focus:border-plum-800 focus:bg-white"
                />
              </div>
              <p className="mt-2 text-[0.8125rem] text-ink-soft">
                Празен ред = нов абзац. **текст** = удебелен. Ред, започващ с „- “ = списък. Емоджитата се запазват.
              </p>
            </div>
          </Section>

          <Section title="Детайли">
            <div className="grid gap-6 sm:grid-cols-2">
              <TextField id="materials" label="Материали" placeholder="перли Майорка, хематит, неръждаема стомана" value={draft.materials} onChange={(e) => set({ materials: e.target.value })} />
              <TextField id="size" label="Размер / дължина" placeholder="42 см + 5 см удължител" value={draft.size} onChange={(e) => set({ size: e.target.value })} />
            </div>
            <div>
              <p className="nav-label text-ink">Опции за избор (напр. дължина)</p>
              <p className="mt-1 text-[0.8125rem] text-ink-soft">Клиентката избира една стойност при добавяне в количката. Стойностите се разделят със запетая.</p>
              <ul className="mt-4 space-y-3">
                {draft.options.map((o, i) => (
                  <li key={i} className="grid gap-3 sm:grid-cols-[14rem_1fr_auto]">
                    <input
                      aria-label="Име на опцията"
                      value={o.name}
                      placeholder="Дължина на колието"
                      onChange={(e) => set({ options: draft.options.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })}
                      className="h-11 border border-line bg-cream-50 px-3 outline-none focus:border-plum-800"
                    />
                    <input
                      aria-label="Стойности"
                      value={o.values}
                      placeholder="35 см, 36 см, 38 см"
                      onChange={(e) => set({ options: draft.options.map((x, k) => (k === i ? { ...x, values: e.target.value } : x)) })}
                      className="h-11 border border-line bg-cream-50 px-3 outline-none focus:border-plum-800"
                    />
                    <button type="button" onClick={() => set({ options: draft.options.filter((_, k) => k !== i) })} className="min-h-11 px-2 text-[0.8125rem] text-ink-soft underline underline-offset-4 hover:text-danger">
                      Махни
                    </button>
                  </li>
                ))}
              </ul>
              {draft.options.length < 3 && (
                <button type="button" onClick={() => set({ options: [...draft.options, { name: "", values: "" }] })} className="mt-3 min-h-11 text-[0.875rem] text-plum-800 underline underline-offset-4">
                  + Добави опция
                </button>
              )}
              {Object.entries(errors)
                .filter(([k]) => k.startsWith("options"))
                .slice(0, 1)
                .map(([k, v]) => (
                  <p key={k} className="mt-2 text-[0.8125rem] text-danger">
                    {v}
                  </p>
                ))}
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Категории">
            <ul className="space-y-3">
              {roots.map((root) => (
                <li key={root.id} className="space-y-3">
                  <Checkbox label={root.name} checked={draft.categoryIds.includes(root.id)} onChange={(e) => toggleCategory(root.id, e.target.checked)} />
                  {categories
                    .filter((c) => c.parentId === root.id)
                    .map((child) => (
                      <div key={child.id} className="pl-8">
                        <Checkbox label={child.name} checked={draft.categoryIds.includes(child.id)} onChange={(e) => toggleCategory(child.id, e.target.checked)} />
                      </div>
                    ))}
                </li>
              ))}
            </ul>
            {errors.categoryIds && <p className="text-[0.8125rem] text-danger">{errors.categoryIds}</p>}
          </Section>

          <Section title="Наличност">
            <fieldset className="space-y-3">
              <legend className="sr-only">Наличност</legend>
              {(["in_stock", "out_of_stock"] as const).map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-3">
                  <input type="radio" name="stock" checked={draft.stockStatus === s} onChange={() => set({ stockStatus: s })} className="size-5 accent-plum-800" />
                  {s === "in_stock" ? "В наличност" : "Изчерпан"}
                </label>
              ))}
            </fieldset>
            <TextField
              id="qty"
              label="Брой бройки"
              hint="По желание. Празно = не се води брой. При 0 продуктът става „Изчерпан“."
              inputMode="numeric"
              value={draft.stockQty}
              onChange={(e) => set({ stockQty: e.target.value.replace(/\D/g, "") })}
            />
          </Section>

          <Section title="Показване">
            <Checkbox label="Видим в сайта" hint="Изключи, за да го пазиш като чернова." checked={draft.isVisible} onChange={(e) => set({ isVisible: e.target.checked })} />
            <Checkbox label="Избран за началната страница" checked={draft.isFeatured} onChange={(e) => set({ isFeatured: e.target.checked })} />
            <Checkbox
              label="По поръчка / персонализиран"
              hint="В количката се появява поле за текст (буква, зодия, име)."
              checked={draft.isCustom}
              onChange={(e) => set({ isCustom: e.target.checked })}
            />
          </Section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-5 py-3 lg:left-60 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button type="submit" disabled={pending || readOnly}>
            {pending ? "Записване…" : "Запази"}
          </Button>
          {product && (
            <Button
              variant="ghost"
              className="text-danger"
              disabled={pending || readOnly}
              onClick={() => {
                if (confirm(`Да изтрия ли „${product.name}“ завинаги? По-добре е да го скриеш, ако може да се върне.`)) {
                  startTransition(async () => setState(await deleteProduct(product.id)));
                }
              }}
            >
              Изтрий
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
