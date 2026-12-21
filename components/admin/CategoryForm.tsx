"use client";

import { useState, useTransition } from "react";
import { ProductImage } from "@/components/catalog/ProductImage";
import { FormAlert, TextArea, TextField } from "@/components/forms/Field";
import { Button } from "@/components/ui/Button";
import { deleteCategory, saveCategory, type CategoryInput } from "@/lib/admin/actions/categories";
import { IDLE, type ActionState } from "@/lib/admin/result";
import type { Category } from "@/lib/catalog/types";
import { slugify } from "@/lib/slug";
import { ActionMessage } from "./OrderActions";
import { ImageUploader } from "./ImageUploader";
import { Checkbox, Select } from "./ui";

export function CategoryForm({
  category,
  parents,
  productCount,
  readOnly,
  saved,
}: {
  category: Category | null;
  parents: Category[];
  productCount: number;
  readOnly: boolean;
  saved?: boolean;
}) {
  const [data, setData] = useState<CategoryInput>({
    id: category?.id ?? null,
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    parentId: category?.parentId ?? null,
    description: category?.description ?? "",
    imageUrl: category?.imageUrl ?? null,
    imagePublicId: category?.imagePublicId ?? null,
    isVisible: category?.isVisible ?? true,
  });
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [state, setState] = useState<ActionState>(saved ? { status: "success", message: "Категорията е създадена." } : IDLE);
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<CategoryInput>) => setData((d) => ({ ...d, ...patch }));
  const errors = state.status === "error" ? (state.errors ?? {}) : {};

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => setState(await saveCategory(data)));
      }}
      className="max-w-2xl space-y-7"
    >
      <TextField
        id="name"
        label="Име"
        required
        value={data.name}
        onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
        error={errors.name}
      />
      <TextField
        id="slug"
        label="Адрес (slug)"
        hint={`seraphe.bg/bizhuta/${data.slug || "…"}`}
        value={data.slug}
        onChange={(e) => {
          setSlugTouched(true);
          set({ slug: e.target.value.toLowerCase() });
        }}
        error={errors.slug}
      />
      <div>
        <label htmlFor="parent" className="nav-label block text-ink">
          Родителска категория
        </label>
        <Select
          id="parent"
          className="mt-2.5"
          value={data.parentId ?? ""}
          onChange={(e) => set({ parentId: e.target.value || null })}
        >
          <option value="">Няма (основна категория)</option>
          {parents
            .filter((p) => p.id !== data.id)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </Select>
      </div>
      <TextArea
        id="description"
        label="Кратко описание"
        hint="Показва се под заглавието на страницата на категорията."
        value={data.description}
        onChange={(e) => set({ description: e.target.value })}
        error={errors.description}
      />
      <div>
        <p className="nav-label text-ink">Снимка за плочката на началната страница</p>
        <div className="mt-2.5 flex flex-wrap items-start gap-5">
          {data.imageUrl && (
            <div className="w-32">
              <div className="relative aspect-4/5 overflow-hidden bg-cream-100">
                <ProductImage image={{ url: data.imageUrl, publicId: data.imagePublicId, alt: "" }} fill sizes="128px" className="object-cover" />
              </div>
              <button type="button" onClick={() => set({ imageUrl: null, imagePublicId: null })} className="mt-1 min-h-10 text-[0.8125rem] text-ink-soft underline underline-offset-4 hover:text-danger">
                Махни снимката
              </button>
            </div>
          )}
          <div className="min-w-64 flex-1">
            <ImageUploader
              kind="category"
              slug={data.slug}
              multiple={false}
              disabled={readOnly}
              onUploaded={([img]) => set({ imageUrl: img.url, imagePublicId: img.publicId })}
            />
            <p className="mt-2 text-[0.8125rem] text-ink-soft">Без снимка се ползва снимка на продукт от категорията.</p>
          </div>
        </div>
      </div>
      <Checkbox
        label="Видима в сайта"
        checked={data.isVisible}
        onChange={(e) => set({ isVisible: e.target.checked })}
      />

      {state.status !== "idle" && state.message && <ActionMessage state={state} />}
      {readOnly && <FormAlert tone="error">Базата не е свързана: промените не могат да се запишат.</FormAlert>}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <Button type="submit" disabled={pending || readOnly}>
          {pending ? "Записване…" : "Запази"}
        </Button>
        {category && (
          <Button
            variant="ghost"
            className="text-danger"
            disabled={pending || readOnly}
            onClick={() => {
              const warning = productCount
                ? `В „${category.name}“ има ${productCount} продукта. Те остават, но излизат от тази категория. Да изтрия ли категорията?`
                : `Да изтрия ли „${category.name}“?`;
              if (confirm(warning)) startTransition(async () => setState(await deleteCategory(category.id)));
            }}
          >
            Изтрий категорията
          </Button>
        )}
      </div>
    </form>
  );
}
