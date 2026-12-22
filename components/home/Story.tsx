import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GoldRule } from "@/components/ui/Ornament";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { getEditorialImage } from "@/lib/catalog";
import { EDITORIAL_IMAGES, HOME } from "@/lib/content";

export async function Story() {
  const photo = await getEditorialImage(EDITORIAL_IMAGES.story);

  return (
    <Section>
      <Container className="grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          {photo && (
            <Reveal variant="unveil" className="relative aspect-4/5 overflow-hidden bg-cream-100">
              <div className="drift absolute inset-0">
                <ProductImage
                  image={{ ...photo.image, alt: photo.product.name }}
                  fill
                  sizes="(min-width: 1024px) 480px, 92vw"
                  className="object-cover"
                />
              </div>
            </Reveal>
          )}
        </div>
        <Reveal variant="cascade" className="lg:col-span-6 lg:col-start-7" delay={120}>
          <Eyebrow>За Seraphè</Eyebrow>
          <h2 className="mt-4 text-h1 italic">{HOME.storyTitle}</h2>
          <GoldRule className="mt-8 w-20" />
          <div className="mt-8 max-w-prose space-y-6 text-ink-soft">
            {HOME.story.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
            <ButtonLink href="/kontakti">{HOME.storyCta}</ButtonLink>
            <ButtonLink href="/za-nas" variant="ghost">
              За нас
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
