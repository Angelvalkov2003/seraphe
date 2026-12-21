import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Ornament } from "@/components/ui/Ornament";
import { HOME } from "@/lib/content";
import { SITE } from "@/lib/site";

export function ContactCta() {
  return (
    <section className="bg-plum-800 py-24 text-center text-cream-100 md:py-32">
      <Container className="max-w-3xl">
        <Ornament className="mx-auto max-w-48 opacity-80" />
        <p className="mt-10 font-serif text-display text-cream-100 italic">{SITE.tagline}</p>
        <p className="mx-auto mt-8 max-w-md text-cream-100/75">{HOME.storyCloser}</p>
        <ButtonLink href="/kontakti" variant="light" className="mt-10">
          {HOME.storyCta}
        </ButtonLink>
      </Container>
    </section>
  );
}
