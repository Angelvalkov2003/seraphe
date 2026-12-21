import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GoldRule } from "@/components/ui/Ornament";

export const metadata: Metadata = { title: "Страницата не е намерена", robots: { index: false } };

export default function NotFound() {
  return (
    <SiteShell>
      <Container className="flex min-h-[60vh] flex-col items-start justify-center py-24 md:items-center md:text-center">
        <Eyebrow>Грешка 404</Eyebrow>
        <h1 className="mt-5 max-w-2xl text-h1">Това бижу се е изгубило</h1>
        <p className="mt-6 max-w-lg text-ink-soft">
          Страницата, която търсиш, не съществува или е преместена. Новото ни място за бижута е малко по-подредено.
        </p>
        <GoldRule className="mt-10 w-24" />
        <div className="mt-10 flex flex-wrap gap-4 md:justify-center">
          <ButtonLink href="/bizhuta">Разгледай бижутата</ButtonLink>
          <ButtonLink href="/" variant="secondary">
            Към началото
          </ButtonLink>
        </div>
      </Container>
    </SiteShell>
  );
}
