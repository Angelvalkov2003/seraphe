import { getCategoryTree } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { HeaderClient, type NavCategory } from "./HeaderClient";

export async function Header() {
  const [tree, settings] = await Promise.all([getCategoryTree(), getSettings()]);
  const categories: NavCategory[] = tree.map((c) => ({
    slug: c.slug,
    name: c.name,
    children: c.children.map((child) => ({ slug: child.slug, name: child.name })),
  }));

  return (
    <>
      {settings.announcement && (
        <p className="bg-cream-200 px-5 py-2.5 text-center text-[0.8125rem] tracking-wide text-plum-800">
          {settings.announcement}
        </p>
      )}
      <HeaderClient categories={categories} />
    </>
  );
}
