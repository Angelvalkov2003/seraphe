import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Ornament } from "@/components/ui/Ornament";
import { Reveal } from "@/components/ui/Reveal";
import { HOME } from "@/lib/content";
import { SITE } from "@/lib/site";

/** Sparkles as on a turning jewel: left, top, size, delay. */
const GLINTS = [
  ["12%", "26%", "18px", "0s"],
  ["22%", "70%", "12px", "2.1s"],
  ["38%", "14%", "10px", "3.4s"],
  ["66%", "82%", "12px", "1.2s"],
  ["79%", "22%", "14px", "2.8s"],
  ["88%", "62%", "20px", "0.7s"],
] as const;

export function ContactCta() {
  return (
    <section className="relative overflow-hidden bg-plum-800 py-24 text-center text-cream-100 md:py-32">
      {GLINTS.map(([left, top, size, delay]) => (
        <span
          key={left}
          aria-hidden="true"
          className="glint"
          style={{ left, top, "--size": size, "--reveal-delay": delay } as CSSProperties}
        />
      ))}
      <Container className="relative max-w-3xl">
        <Reveal variant="cascade">
        <Ornament className="mx-auto max-w-48 opacity-80" />
        <p className="mt-10 font-serif text-display text-cream-100 italic">{SITE.tagline}</p>
        <p className="mx-auto mt-8 max-w-md text-cream-100/75">{HOME.storyCloser}</p>
        <ButtonLink href="/kontakti" variant="light" className="mt-10">
          {HOME.storyCta}
        </ButtonLink>
        </Reveal>
      </Container>
    </section>
  );
}
