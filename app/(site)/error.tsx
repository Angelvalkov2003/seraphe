"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SITE, telHref } from "@/lib/site";

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Container className="flex min-h-[60vh] flex-col items-start justify-center py-24">
      <Eyebrow>Нещо се обърка</Eyebrow>
      <h1 className="mt-5 max-w-2xl text-h1">Страницата не се зареди</h1>
      <p className="mt-6 max-w-lg text-ink-soft">
        Опитай отново след малко. Ако проблемът остане, обади ни се на{" "}
        <a href={telHref(SITE.phone)} className="text-plum-800 underline underline-offset-4">
          {SITE.phone}
        </a>
        .
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Button onClick={reset}>Опитай отново</Button>
        <ButtonLink href="/" variant="secondary">
          Към началото
        </ButtonLink>
      </div>
    </Container>
  );
}
