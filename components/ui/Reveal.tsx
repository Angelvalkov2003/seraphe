"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Reveals content when it scrolls into view (styles in app/motion.css):
 * - rise: the block fades up;
 * - cascade: its direct children do, one after another;
 * - unveil: for a photo frame (relative, overflow-hidden), a panel slides off the photo.
 *
 * Content is visible without JS, content already on screen at load is never hidden, and
 * prefers-reduced-motion neutralises the animation. State lives on the DOM node (data-reveal)
 * so revealing never re-renders React; one observer serves the whole page.
 */
let observer: IntersectionObserver | undefined;

function observe(node: HTMLElement) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "shown";
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  observer.observe(node);
  return () => observer?.unobserve(node);
}

export function Reveal({
  children,
  as: Tag = "div",
  variant = "rise",
  delay = 0,
  className,
}: {
  children: ReactNode;
  as?: ElementType;
  variant?: "rise" | "cascade" | "unveil";
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || node.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    node.dataset.reveal = "hidden";
    return observe(node);
  }, []);

  return (
    <Tag
      ref={ref}
      data-motion={variant}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}
      className={className}
    >
      {children}
    </Tag>
  );
}
