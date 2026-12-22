import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { getEditorialImage } from "@/lib/catalog";
import { EDITORIAL_IMAGES, HOME } from "@/lib/content";
import { SITE } from "@/lib/site";

export async function Hero() {
  const [main, detail] = await Promise.all([
    getEditorialImage(EDITORIAL_IMAGES.hero),
    getEditorialImage(EDITORIAL_IMAGES.heroDetail),
  ]);

  return (
    <section className="relative overflow-hidden bg-white">
      <Container className="grid items-center gap-12 pt-12 pb-20 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pt-20 lg:pb-32">
        <div className="lg:col-span-6">
          <Eyebrow className="animate-reveal">Ръчно изработени бижута</Eyebrow>
          <h1 className="mt-6 animate-reveal text-display [animation-delay:80ms]">
            Сияй.
            <br />
            <em className="font-normal whitespace-nowrap text-gold-600">Без извинение.</em>
          </h1>
          <p className="mt-8 max-w-md animate-reveal text-ink-soft [animation-delay:160ms]">{HOME.hero}</p>
          <div className="mt-10 flex animate-reveal flex-wrap items-center gap-x-8 gap-y-4 [animation-delay:240ms]">
            <ButtonLink href="/bizhuta" size="lg">
              Разгледай бижутата
            </ButtonLink>
            <ButtonLink href="/za-nas" variant="ghost">
              Историята на {SITE.name}
            </ButtonLink>
          </div>
        </div>

        <div className="relative lg:col-span-6">
          {main && (
            <div className="relative ml-auto aspect-4/5 w-[88%] overflow-hidden bg-cream-100 sm:w-[78%] lg:w-[86%]">
              <ProductImage
                image={{ ...main.image, alt: `${main.product.name}, ръчно изработено от Seraphè` }}
                fill
                preload
                fetchPriority="high"
                sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 80vw"
                className="object-cover"
              />
            </div>
          )}
          {detail && (
            <div className="absolute bottom-[-6%] left-0 aspect-square w-[42%] overflow-hidden border-[6px] border-white bg-cream-100 sm:w-[36%] lg:bottom-[-8%] lg:w-[38%]">
              <ProductImage
                image={{ ...detail.image, alt: detail.product.name }}
                fill
                sizes="(min-width: 1024px) 260px, 40vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}
