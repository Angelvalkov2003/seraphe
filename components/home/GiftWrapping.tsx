import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Ornament } from "@/components/ui/Ornament";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { getEditorialImage } from "@/lib/catalog";
import { EDITORIAL_IMAGES, WHY } from "@/lib/content";

export async function GiftWrapping() {
  const photo = await getEditorialImage(EDITORIAL_IMAGES.gift);

  return (
    <Section tone="cream">
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <Reveal variant="cascade" className="order-2 lg:order-1 lg:col-span-5 lg:col-start-2">
          <Eyebrow>Подарък</Eyebrow>
          <h2 className="mt-4 text-h1">{WHY.packagingTitle}</h2>
          <div className="mt-8 space-y-6 text-ink-soft">
            {WHY.packaging.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <Ornament className="mt-10 max-w-56" />
          <ButtonLink href="/zashto-seraphe" variant="secondary" className="mt-10">
            Защо Seraphè
          </ButtonLink>
        </Reveal>
        <div className="order-1 lg:order-2 lg:col-span-5 lg:col-start-8">
          {photo && (
            <Reveal variant="unveil" delay={120} className="relative mx-auto aspect-square max-w-lg overflow-hidden bg-cream-200">
              <div className="drift absolute inset-0">
                <ProductImage
                  image={{ ...photo.image, alt: photo.product.name }}
                  fill
                  sizes="(min-width: 1024px) 460px, 92vw"
                  className="object-cover"
                />
              </div>
            </Reveal>
          )}
        </div>
      </Container>
    </Section>
  );
}
