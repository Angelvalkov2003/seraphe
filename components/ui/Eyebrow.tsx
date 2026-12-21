import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Small spaced capitals above a heading. */
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("eyebrow text-lavender-500", className)} {...props} />;
}
