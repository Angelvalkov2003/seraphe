import type { Metadata } from "next";
import { PageIntro } from "@/components/content/PageIntro";
import { ReviewCard } from "@/components/content/ReviewCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { REVIEWS, REVIEWS_PAGE } from "@/lib/content";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Отзиви",
  description: REVIEWS_PAGE.intro,
  alternates: { canonical: "/otzivi" },
};

export default function ReviewsPage() {
  return (
    <>
      <PageIntro eyebrow="Отзиви" title={REVIEWS_PAGE.title} />
      <Container className="pb-24 md:pb-36">
        <p className="max-w-prose text-ink-soft">{REVIEWS_PAGE.intro}</p>
        <ul className="mt-16 grid gap-14 md:grid-cols-2 lg:grid-cols-3 lg:gap-10">
          {REVIEWS.map((review, index) => (
            <li key={review.name} className="border-t border-gold-300 pt-10">
              <Reveal delay={index * 100}>
                <ReviewCard review={review} />
              </Reveal>
            </li>
          ))}
        </ul>
        <div className="mt-20 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-10">
          <ButtonLink href="/bizhuta">Разгледай бижутата</ButtonLink>
          <ButtonLink href={SITE.social.facebook} variant="ghost" target="_blank" rel="noopener noreferrer">
            Още отзиви във Facebook
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
