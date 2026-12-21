import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Renders the owner's simple product text: new lines are kept, `**bold**` is bold,
 * lines starting with "- " or "• " become a list. Emoji stay, they are part of her voice.
 * Plain text in, React elements out: nothing is injected as HTML.
 */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const item = line.match(/^[-•]\s+(.*)$/);
    const last = blocks[blocks.length - 1];
    if (item) {
      if (last?.type === "ul") last.items.push(item[1]!);
      else blocks.push({ type: "ul", items: [item[1]!] });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  return blocks;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {parse(text).map((block, i) =>
        block.type === "p" ? (
          <p key={i}>{inline(block.text)}</p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-gold-500">
            {block.items.map((item, j) => (
              <li key={j}>{inline(item)}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
