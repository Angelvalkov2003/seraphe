import { isAvailable, type Product } from "@/lib/catalog/types";
import { SITE, siteUrl } from "@/lib/site";

type JsonLdObject = Record<string, unknown>;

/** Renders structured data; `<` is escaped so content can never close the script tag. */
export function JsonLd({ data }: { data: JsonLdObject | JsonLdObject[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function organizationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    legalName: SITE.company.name.replace(/[„“]/g, ""),
    url: siteUrl(),
    logo: siteUrl("/icon.png"),
    email: SITE.email,
    telephone: SITE.phone,
    sameAs: Object.values(SITE.social),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Видин",
      streetAddress: "ул. „Екзарх Йосиф“ I-126",
      addressCountry: "BG",
    },
  };
}

export function productJsonLd(product: Product): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription || product.description,
    image: product.images.map((i) => i.url),
    sku: product.slug,
    brand: { "@type": "Brand", name: SITE.name },
    offers: {
      "@type": "Offer",
      url: siteUrl(`/produkt/${product.slug}`),
      priceCurrency: "EUR",
      price: product.priceEur.toFixed(2),
      availability: isAvailable(product) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: siteUrl(item.path),
    })),
  };
}
