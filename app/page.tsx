import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Section } from "@/components/ui/Section";
import { SITE } from "@/lib/site";

export default function HomePage() {
  return (
    <Section>
      <Container>
        <Eyebrow>Ръчно изработени бижута</Eyebrow>
        <h1 className="mt-6 text-display">{SITE.tagline}</h1>
        <ButtonLink href="/bizhuta" className="mt-10">
          Разгледай бижутата
        </ButtonLink>
      </Container>
    </Section>
  );
}
