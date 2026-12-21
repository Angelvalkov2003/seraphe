import { ReviewCard } from "@/components/content/ReviewCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { REVIEWS, REVIEWS_PAGE } from "@/lib/content";

export function Testimonials() {
  const [first, ...rest] = REVIEWS;

  return (
    <Section>
      <Container>
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow="Отзиви" title={REVIEWS_PAGE.title} />
            <ButtonLink href="/otzivi" variant="ghost" className="mt-8">
              Всички отзиви
            </ButtonLink>
          </div>
          {first && (
            <Reveal className="border-t border-gold-300 pt-10 lg:col-span-7 lg:col-start-6">
              <ReviewCard review={first} />
            </Reveal>
          )}
        </div>
        <div className="mt-16 grid gap-14 md:grid-cols-2 lg:mt-20 lg:grid-cols-12 lg:gap-8">
          {rest.map((review, index) => (
            <Reveal
              key={review.name}
              delay={index * 100}
              className={index === 0 ? "border-t border-line pt-10 lg:col-span-4 lg:col-start-6" : "border-t border-line pt-10 lg:col-span-3"}
            >
              <ReviewCard review={review} />
            </Reveal>
          ))}
        </div>
      </Container>
    </Section>
  );
}
