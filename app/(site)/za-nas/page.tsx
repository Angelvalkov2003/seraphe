import type { Metadata } from "next";
import { PageIntro } from "@/components/content/PageIntro";
import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Ornament } from "@/components/ui/Ornament";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { getEditorialImage } from "@/lib/catalog";
import { ABOUT, EDITORIAL_IMAGES } from "@/lib/content";

export const metadata: Metadata = {
  title: "За нас",
  description: ABOUT.lead,
  alternates: { canonical: "/za-nas" },
};

export default async function AboutPage() {
  const [first, second] = await Promise.all(EDITORIAL_IMAGES.about.map((slug) => getEditorialImage(slug)));

  return (
    <>
      <PageIntro eyebrow="За нас" title={ABOUT.title} lead={ABOUT.lead} />

      <Container className="grid gap-14 pb-20 md:pb-28 lg:grid-cols-12 lg:gap-8">
        <Reveal className="lg:col-span-6">
          <div className="max-w-prose space-y-6 text-ink-soft">
            {ABOUT.intro.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </Reveal>
        <div className="relative lg:col-span-5 lg:col-start-8">
          {first && (
            <Reveal variant="unveil" delay={120} className="relative aspect-4/5 overflow-hidden bg-cream-100">
              <ProductImage image={{ ...first.image, alt: first.product.name }} fill sizes="(min-width: 1024px) 460px, 92vw" className="object-cover" />
            </Reveal>
          )}
        </div>
      </Container>

      <Section tone="cream">
        <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="order-2 lg:order-1 lg:col-span-5">
            {second && (
              <Reveal variant="unveil" className="relative aspect-square overflow-hidden bg-cream-200">
                <ProductImage image={{ ...second.image, alt: second.product.name }} fill sizes="(min-width: 1024px) 460px, 92vw" className="object-cover" />
              </Reveal>
            )}
          </div>
          <Reveal variant="cascade" className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7" delay={120}>
            <h2 className="text-h2">{ABOUT.womanTitle}</h2>
            <div className="mt-8 max-w-prose space-y-6 text-ink-soft">
              {ABOUT.woman.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </Reveal>
        </Container>
      </Section>

      <Section>
        <Container className="max-w-3xl text-center">
          <h2 className="eyebrow font-sans text-lavender-500">{ABOUT.messageTitle}</h2>
          <div className="mt-8 space-y-2 font-serif text-h2 text-plum-800">
            {ABOUT.message.map((line, i) => (
              <p key={line} className={i === ABOUT.message.length - 1 ? "pt-4 text-gold-600 italic" : undefined}>
                {line}
              </p>
            ))}
          </div>
          <Ornament className="mx-auto mt-12 max-w-48" />
          <ButtonLink href="/bizhuta" className="mt-12">
            Разгледай бижутата
          </ButtonLink>
        </Container>
      </Section>
    </>
  );
}
