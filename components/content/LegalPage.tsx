import { readFile } from "node:fs/promises";
import path from "node:path";
import { Container } from "@/components/ui/Container";
import { RichText } from "@/components/ui/RichText";
import { PageIntro } from "./PageIntro";

/** Legal texts live as Markdown in content/legal and are rendered at build time. */
export async function LegalPage({ file, title }: { file: string; title: string }) {
  const source = await readFile(path.join(process.cwd(), "content", "legal", `${file}.md`), "utf8");
  const [first, ...rest] = source.split("\n");
  const updated = first?.startsWith("Последна актуализация") ? first : null;
  const body = updated ? rest.join("\n") : source;

  return (
    <>
      <PageIntro eyebrow="Правна информация" title={title} lead={undefined} />
      <Container className="pb-24 md:pb-36">
        <div className="max-w-prose">
          {updated && <p className="mb-10 text-sm text-ink-soft">{updated}</p>}
          <RichText text={body} className="space-y-4 text-[1rem] leading-[1.75] text-ink-soft" />
        </div>
      </Container>
    </>
  );
}
