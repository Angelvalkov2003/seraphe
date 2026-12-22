import Link from "next/link";
import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ArrowRightIcon } from "@/components/ui/icons";
import { getCategoryTileImage, getCategoryTree } from "@/lib/catalog";
import { EDITORIAL_IMAGES, HOME } from "@/lib/content";
import { cn } from "@/lib/cn";

export async function CategoryTiles() {
  const categories = (await getCategoryTree()).slice(0, 4);
  const tiles = await Promise.all(
    categories.map(async (c) => ({ category: c, image: await getCategoryTileImage(c, EDITORIAL_IMAGES.categoryTiles[c.slug]) })),
  );

  return (
    <Section tone="cream">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Колекцията" title={HOME.collectionTitle}>
            <p>{HOME.collectionSubtitle}</p>
          </SectionHeading>
          <ButtonLink href="/bizhuta" variant="ghost" className="self-start md:self-auto">
            Разгледай още
          </ButtonLink>
        </div>

        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-20 lg:grid-cols-4 lg:gap-x-8">
          {tiles.map(({ category, image }, index) => (
            <li key={category.id} className={cn(index % 2 === 1 && "mt-10 lg:mt-16")}>
                <Link href={`/bizhuta/${category.slug}`} className="group block">
                  <Reveal variant="unveil" delay={index * 130} className="relative aspect-3/4 overflow-hidden bg-cream-200">
                    {image && (
                      <ProductImage
                        image={{ ...image, alt: "" }}
                        fill
                        sizes="(min-width: 1024px) 290px, 46vw"
                        className="object-cover transition-transform duration-[1200ms] ease-soft group-hover:scale-[1.04]"
                      />
                    )}
                  </Reveal>
                  <Reveal delay={300 + index * 130} className="mt-5 flex items-center justify-between gap-3">
                    <h3 className="text-h3">{category.name}</h3>
                    <ArrowRightIcon
                      size={18}
                      className="shrink-0 text-gold-600 transition-transform duration-500 ease-soft group-hover:translate-x-1"
                    />
                  </Reveal>
                </Link>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}
