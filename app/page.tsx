import { CategoryTiles } from "@/components/home/CategoryTiles";
import { ContactCta } from "@/components/home/ContactCta";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { GiftWrapping } from "@/components/home/GiftWrapping";
import { Hero } from "@/components/home/Hero";
import { InstagramStrip } from "@/components/home/InstagramStrip";
import { Story } from "@/components/home/Story";
import { Testimonials } from "@/components/home/Testimonials";
import { JsonLd, organizationJsonLd } from "@/lib/seo";

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <Hero />
      <CategoryTiles />
      <FeaturedProducts />
      <Story />
      <GiftWrapping />
      <Testimonials />
      <InstagramStrip />
      <ContactCta />
    </>
  );
}
