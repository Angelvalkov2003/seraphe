import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { AddToCart } from "@/components/catalog/AddToCart";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { Container } from "@/components/ui/Container";
import { Price } from "@/components/ui/Price";
import { RichText } from "@/components/ui/RichText";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  getPrimaryCategory,
  getProductByLegacySlug,
  getProductBySlug,
  getProducts,
  getRelatedProducts,
} from "@/lib/catalog";
import { isAvailable } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/format";
import { breadcrumbJsonLd, JsonLd, productJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { SITE } from "@/lib/site";

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

async function findProduct(slug: string) {
  return getProductBySlug(decodeURIComponent(slug));
}

export async function generateMetadata({ params }: PageProps<"/produkt/[slug]">): Promise<Metadata> {
  const product = await findProduct((await params).slug);
  if (!product) return {};
  const description = (product.shortDescription || product.description).split("\n")[0]?.slice(0, 160);
  const image = product.images[0];
  const ogImage = image ? [{ url: image.url, alt: product.name }] : undefined;
  return {
    title: product.name,
    description,
    alternates: { canonical: `/produkt/${product.slug}` },
    openGraph: { type: "website", title: product.name, description, images: ogImage, url: `/produkt/${product.slug}` },
    twitter: { card: "summary_large_image", title: product.name, description, images: image ? [image.url] : undefined },
  };
}

function Detail({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group border-b border-line" open={open}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between nav-label text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="relative size-3 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0" />
      </summary>
      <div className="pb-6 text-[0.9375rem] leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: PageProps<"/produkt/[slug]">) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) {
    const legacy = await getProductByLegacySlug(decodeURIComponent(slug).replace(/\/$/, ""));
    if (legacy) permanentRedirect(`/produkt/${legacy.slug}`);
    notFound();
  }

  const [primary, related, settings] = await Promise.all([
    getPrimaryCategory(product),
    getRelatedProducts(product),
    getSettings(),
  ]);
  const available = isAvailable(product);

  const crumbs = [
    { name: "Начало", href: "/" },
    { name: "Бижута", href: "/bizhuta" },
    ...(primary?.parent ? [{ name: primary.parent.name, href: `/bizhuta/${primary.parent.slug}` }] : []),
    ...(primary ? [{ name: primary.category.name, href: `/bizhuta/${primary.category.slug}` }] : []),
    { name: product.name },
  ];

  return (
    <>
      <JsonLd
        data={[
          productJsonLd(product),
          breadcrumbJsonLd(crumbs.map((c) => ({ name: c.name, path: c.href ?? `/produkt/${product.slug}` }))),
        ]}
      />
      <Container className="pt-6 pb-20 md:pt-10 md:pb-28">
        <Breadcrumbs items={crumbs} />
        <div className="mt-6 grid gap-10 md:mt-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <div className="lg:sticky lg:top-28">
              {primary && <p className="eyebrow text-lavender-500">{primary.category.name}</p>}
              <h1 className="mt-3 text-h1">{product.name}</h1>
              <Price amount={product.priceEur} compareAt={product.compareAtPriceEur} className="mt-4 text-xl text-ink" />
              {product.shortDescription && product.shortDescription !== product.description && (
                <RichText text={product.shortDescription} className="mt-6 text-ink-soft" />
              )}

              <div className="mt-8">
                <AddToCart
                  product={{
                    id: product.id,
                    slug: product.slug,
                    name: product.name,
                    priceEur: product.priceEur,
                    image: product.images[0] ?? null,
                    options: product.options,
                    isCustom: product.isCustom,
                    available,
                  }}
                />
              </div>

              <p className="mt-6 flex items-center gap-3 text-[0.875rem] text-ink-soft">
                <span className="size-1.5 rotate-45 bg-gold-400" aria-hidden="true" />
                Ръчна изработка, {SITE.makingTime}
              </p>

              <div className="mt-10 border-t border-line">
                {product.description && (
                  <Detail title="Описание" open>
                    <RichText text={product.description} />
                  </Detail>
                )}
                {(product.materials || product.size) && (
                  <Detail title="Материали и размер">
                    {product.materials && <p>{product.materials}</p>}
                    {product.size && <p className="mt-2">{product.size}</p>}
                  </Detail>
                )}
                <Detail title="Доставка и плащане">
                  <p>Доставка с Еконт до офис, автомат или адрес. Плащане с наложен платеж при получаване.</p>
                  {settings.free_shipping_threshold_eur > 0 && (
                    <p className="mt-2">Безплатна доставка за поръчки над {formatPrice(settings.free_shipping_threshold_eur)}.</p>
                  )}
                  <p className="mt-2">Всяка поръчка е опакована като подарък.</p>
                </Detail>
                <Detail title="Връщане и замяна">
                  <p>
                    Сроковете и начинът на връщане са описани в{" "}
                    <Link href="/vrashtane" className="text-plum-800 underline underline-offset-4">
                      условията за връщане
                    </Link>
                    .
                  </p>
                </Detail>
              </div>
            </div>
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <Section tone="cream" className="lg:py-28">
          <div className="mx-auto w-full max-w-page px-5 sm:px-8 lg:px-12">
            <SectionHeading eyebrow="Seraphè" title="Може да харесаш и" />
            <div className="mt-12">
              <ProductGrid products={related} />
            </div>
          </div>
        </Section>
      )}
    </>
  );
}
