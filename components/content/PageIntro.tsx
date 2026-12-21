import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GoldRule } from "@/components/ui/Ornament";

/** The opening of a content page: eyebrow, large serif title, optional lead. */
export function PageIntro({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: ReactNode }) {
  return (
    <Container className="pt-14 pb-12 md:pt-24 md:pb-16">
      <Eyebrow className="animate-reveal">{eyebrow}</Eyebrow>
      <h1 className="mt-5 max-w-4xl animate-reveal text-h1 [animation-delay:80ms]">{title}</h1>
      {lead && (
        <p className="mt-8 max-w-2xl animate-reveal font-serif text-[1.5rem] leading-snug text-ink italic [animation-delay:160ms] md:text-[1.75rem]">
          {lead}
        </p>
      )}
      <GoldRule className="mt-12 w-24" />
    </Container>
  );
}
