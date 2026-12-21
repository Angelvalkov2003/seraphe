import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "white" | "cream" | "plum";

const tones: Record<Tone, string> = {
  white: "bg-white",
  cream: "bg-cream-100",
  plum: "bg-plum-800 text-cream-100",
};

/** Vertical rhythm for page sections: 72 px on phones, up to 144 px on desktop. */
export function Section({
  tone = "white",
  className,
  ...props
}: ComponentProps<"section"> & { tone?: Tone }) {
  return <section className={cn("py-18 md:py-28 lg:py-36", tones[tone], className)} {...props} />;
}
