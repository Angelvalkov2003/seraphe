import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "light";
type Size = "md" | "lg";

const base =
  "nav-label inline-flex min-h-12 items-center justify-center gap-3 rounded-xs px-8 text-center " +
  "transition-[background-color,color,border-color] duration-300 ease-soft " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-plum-800 text-cream-100 hover:bg-plum-900",
  secondary: "border border-plum-800 text-plum-800 hover:bg-plum-800 hover:text-cream-100",
  ghost: "px-0 text-plum-800 link-underline min-h-11",
  light: "border border-cream-100/70 text-cream-100 hover:bg-cream-100 hover:text-plum-900",
};

const sizes: Record<Size, string> = {
  md: "",
  lg: "min-h-14 px-10",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], variant !== "ghost" && sizes[size], className);
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function Button({
  variant,
  size,
  className,
  children,
  type = "button",
  ...props
}: CommonProps & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...props
}: CommonProps & Omit<ComponentProps<typeof Link>, "className" | "children">) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
