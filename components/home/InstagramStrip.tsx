import { ProductImage } from "@/components/catalog/ProductImage";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Reveal } from "@/components/ui/Reveal";
import { InstagramIcon } from "@/components/ui/icons";
import { getProducts } from "@/lib/catalog";
import { SITE } from "@/lib/site";

/** A link to Instagram framed by the brand's own photography (no third-party embed, no tracking). */
export async function InstagramStrip() {
  const products = (await getProducts()).filter((p) => p.images.length > 1).slice(8, 14);

  return (
    <section className="bg-white pb-20 md:pb-28 lg:pb-36">
      <Container>
        <div className="flex flex-col items-center text-center">
          <Eyebrow>Instagram</Eyebrow>
          <a
            href={SITE.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-3 font-serif text-h2 text-plum-800 transition-colors hover:text-gold-600"
          >
            <InstagramIcon size={26} />
            {SITE.instagramHandle}
          </a>
        </div>
        <ul className="mt-12 grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3">
          {products.map((p, index) => (
            <Reveal as="li" key={p.id} delay={index * 70}>
              <a
                href={SITE.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-square overflow-hidden bg-cream-100"
                aria-label={`${p.name} в Instagram`}
              >
                <ProductImage
                  image={{ ...p.images[1]!, alt: "" }}
                  fill
                  sizes="(min-width: 768px) 16vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-soft group-hover:scale-105"
                />
              </a>
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  );
}
