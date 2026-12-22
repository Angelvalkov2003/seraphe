import { ProductImage } from "@/components/catalog/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { getEditorialImage } from "@/lib/catalog";
import { EDITORIAL_IMAGES, HOME } from "@/lib/content";
import { SITE } from "@/lib/site";

/** A fine string of pearls that draws itself from the text towards the photo. */
function PearlString() {
  const path = "M-20 610 C 160 770, 440 850, 660 770 S 880 620, 980 460";
  return (
    <svg
      viewBox="0 0 1440 860"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pearl-string absolute inset-0 hidden size-full lg:block"
    >
      <path d={path} strokeWidth="1" className="stroke-gold-300" />
      <path d={path} strokeWidth="6" strokeDasharray="0 17" className="stroke-gold-300" />
    </svg>
  );
}

export async function Hero() {
  const [main, detail] = await Promise.all([
    getEditorialImage(EDITORIAL_IMAGES.hero),
    getEditorialImage(EDITORIAL_IMAGES.heroDetail),
  ]);

  return (
    <section className="relative overflow-hidden bg-white">
      <PearlString />
      <Container className="relative grid items-center gap-12 pt-12 pb-20 md:pt-16 lg:grid-cols-12 lg:gap-8 lg:pt-20 lg:pb-32">
        <div className="lg:col-span-6">
          <Eyebrow className="animate-reveal">Ръчно изработени бижута</Eyebrow>
          <h1 className="mt-6 text-display">
            <span className="line-mask">
              <span>Сияй.</span>
            </span>{" "}
            <em className="line-mask font-normal whitespace-nowrap [--reveal-delay:140ms]">
              <span className="gold-shimmer">Без извинение.</span>
            </em>
          </h1>
          <p className="mt-8 max-w-md animate-reveal text-ink-soft [animation-delay:420ms]">{HOME.hero}</p>
          <div className="mt-10 flex animate-reveal flex-wrap items-center gap-x-8 gap-y-4 [animation-delay:540ms]">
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
            <div
              data-motion="unveil"
              data-entrance
              className="relative ml-auto aspect-4/5 w-[88%] overflow-hidden bg-cream-100 sm:w-[78%] lg:w-[86%]"
            >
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
            <div className="absolute bottom-[-6%] left-0 z-2 animate-reveal [animation-delay:750ms] aspect-square w-[42%] overflow-hidden border-[6px] border-white bg-cream-100 sm:w-[36%] lg:bottom-[-8%] lg:w-[38%]">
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
