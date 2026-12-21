import { ProductGrid } from "@/components/catalog/ProductGrid";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getFeaturedProducts } from "@/lib/catalog";

export async function FeaturedProducts() {
  const products = await getFeaturedProducts(8);
  if (products.length === 0) return null;

  return (
    <Section>
      <Container>
        <SectionHeading eyebrow="Seraphè" title="Избрани бижута" align="center" />
        <div className="mt-14 md:mt-20">
          <ProductGrid products={products} />
        </div>
        <div className="mt-16 text-center md:mt-20">
          <ButtonLink href="/bizhuta" variant="secondary">
            Всички бижута
          </ButtonLink>
        </div>
      </Container>
    </Section>
  );
}
