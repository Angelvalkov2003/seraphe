import { cn } from "@/lib/cn";

/** A hairline with a small gold lozenge, used between editorial blocks. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-4", className)} aria-hidden="true">
      <span className="gold-rule flex-1" />
      <span className="size-1.5 rotate-45 bg-gold-400" />
      <span className="gold-rule flex-1" />
    </div>
  );
}

export function GoldRule({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("gold-rule block", className)} />;
}
