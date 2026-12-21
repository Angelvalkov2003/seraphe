import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A deliberately small Markdown subset for the owner's texts and the legal pages:
 * `## heading`, `- list item`, `**bold**`, `[text](/path)`, blank-line or new-line paragraphs.
 * Plain text in, React elements out: nothing is injected as HTML. Emoji stay.
 */
const INLINE = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string): ReactNode {
  return text.split(INLINE).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const className = "text-plum-800 underline decoration-gold-400 underline-offset-4 hover:decoration-plum-800";
      return href!.startsWith("/") ? (
        <Link key={i} href={href!} className={className}>
          {label}
        </Link>
      ) : (
        <a key={i} href={href} className={className} rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block = { type: "p"; text: string } | { type: "h2"; text: string } | { type: "ul"; items: string[] };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const last = blocks[blocks.length - 1];
    const item = line.match(/^[-•]\s+(.*)$/);
    const heading = line.match(/^##\s+(.*)$/);
    if (item) {
      if (last?.type === "ul") last.items.push(item[1]!);
      else blocks.push({ type: "ul", items: [item[1]!] });
    } else if (heading) {
      blocks.push({ type: "h2", text: heading[1]! });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  return blocks;
}

export function RichText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {parse(text).map((block, i) => {
        if (block.type === "h2") {
          return (
            <h2 key={i} className="pt-8 text-h3 first:pt-0">
              {block.text}
            </h2>
          );
        }
        if (block.type === "p") return <p key={i}>{inline(block.text)}</p>;
        return (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-gold-500">
            {block.items.map((item, j) => (
              <li key={j}>{inline(item)}</li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}
