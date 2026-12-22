import type { Metadata } from "next";
import { PageIntro } from "@/components/content/PageIntro";
import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Ornament } from "@/components/ui/Ornament";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { getEditorialImage } from "@/lib/catalog";
import { EDITORIAL_IMAGES, WHY } from "@/lib/content";

export const metadata: Metadata = {
  title: "Защо Seraphè",
  description: WHY.lead,
  alternates: { canonical: "/zashto-seraphe" },
};

export default async function WhyPage() {
  const [photo, gift] = await Promise.all([getEditorialImage(EDITORIAL_IMAGES.why), getEditorialImage(EDITORIAL_IMAGES.gift)]);

  return (
    <>
      <PageIntro eyebrow="Защо Seraphè" title={WHY.lead} />

      <Container className="grid gap-14 pb-20 md:pb-28 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          {photo && (
            <Reveal variant="unveil" className="relative aspect-4/5 overflow-hidden bg-cream-100">
              <ProductImage image={{ ...photo.image, alt: photo.product.name }} fill sizes="(min-width: 1024px) 460px, 92vw" className="object-cover" />
            </Reveal>
          )}
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7 lg:pt-12" delay={120}>
          <div className="max-w-prose space-y-6 text-ink-soft">
            {WHY.body.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </Reveal>
      </Container>

      <Section tone="cream">
        <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
          <Reveal variant="cascade" className="lg:col-span-5 lg:col-start-2">
            <h2 className="text-h1">{WHY.packagingTitle}</h2>
            <div className="mt-8 space-y-6 text-ink-soft">
              {WHY.packaging.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            <Ornament className="mt-10 max-w-56" />
            <p className="mt-10 font-serif text-h2 text-gold-600 italic">{WHY.closing}</p>
          </Reveal>
          <div className="lg:col-span-5 lg:col-start-8">
            {gift && (
              <Reveal variant="unveil" delay={120} className="relative aspect-square overflow-hidden bg-cream-200">
                <ProductImage image={{ ...gift.image, alt: gift.product.name }} fill sizes="(min-width: 1024px) 460px, 92vw" className="object-cover" />
              </Reveal>
            )}
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
          <p className="max-w-xl font-serif text-h3 text-plum-800">Разгледай бижутата или ми пиши за своята идея.</p>
          <div className="flex flex-wrap gap-4">
            <ButtonLink href="/bizhuta">Разгледай бижутата</ButtonLink>
            <ButtonLink href="/kontakti" variant="secondary">
              пиши ми…
            </ButtonLink>
          </div>
        </Container>
      </Section>
    </>
  );
}
