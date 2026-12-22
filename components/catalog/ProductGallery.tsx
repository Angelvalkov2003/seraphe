"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from "@/components/ui/icons";
import type { ProductImage as Img } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";
import { ProductImage } from "./ProductImage";

/**
 * Mobile: a native scroll-snap carousel (swipe) with dots.
 * Desktop: the large image plus thumbnails. Any image opens a full-screen zoom view.
 */
export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const onScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setActive(Math.round(track.scrollLeft / track.clientWidth));
  }, []);

  const goTo = (index: number) => {
    setActive(index);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  };

  if (images.length === 0) {
    return <div className="aspect-4/5 bg-cream-100" aria-hidden="true" />;
  }

  return (
    <div className="lg:grid lg:grid-cols-[72px_1fr] lg:gap-5">
      {images.length > 1 && (
        <ul className="hidden lg:flex lg:flex-col lg:gap-3" aria-label="Снимки">
          {images.map((image, index) => (
            <li key={image.url}>
              <button
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Снимка ${index + 1} от ${images.length}`}
                aria-current={active === index}
                className={cn(
                  "relative block aspect-4/5 w-full overflow-hidden bg-cream-100 transition-opacity",
                  active === index ? "opacity-100 outline outline-1 outline-offset-2 outline-plum-800" : "opacity-60 hover:opacity-100",
                )}
              >
                <ProductImage image={{ ...image, alt: "" }} fill sizes="72px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative -mx-5 sm:mx-0">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:overflow-hidden"
          aria-roledescription="галерия"
        >
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setZoomed(index)}
              className="relative aspect-4/5 w-full shrink-0 snap-center cursor-zoom-in overflow-hidden bg-cream-100"
              aria-label={`Увеличи снимка ${index + 1}`}
            >
              <ProductImage
                image={{ ...image, alt: index === 0 ? name : image.alt }}
                fill
                preload={index === 0}
                fetchPriority={index === 0 ? "high" : undefined}
                sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 100vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>

        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 lg:hidden" aria-hidden="true">
            {images.map((image, index) => (
              <span
                key={image.url}
                className={cn("h-px w-6 transition-colors", active === index ? "bg-plum-800" : "bg-plum-800/25")}
              />
            ))}
          </div>
        )}
      </div>

      {zoomed !== null && (
        <Lightbox images={images} name={name} start={zoomed} onClose={() => setZoomed(null)} />
      )}
    </div>
  );
}

function Lightbox({ images, name, start, onClose }: { images: Img[]; name: string; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const step = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count]);

  useEffect(() => {
    closeRef.current?.focus();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [onClose, step]);

  const image = images[index]!;

  return (
    <div role="dialog" aria-modal="true" aria-label={`${name}, увеличени снимки`} className="fixed inset-0 z-60 flex animate-fade flex-col bg-white">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm text-ink-soft tabular-nums">
          {index + 1} / {count}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} className="inline-flex size-11 items-center justify-center" aria-label="Затвори">
          <CloseIcon />
        </button>
      </div>
      <div className="relative flex-1">
        <ProductImage image={image} fill sizes="100vw" quality={75} className="object-contain" />
        {count > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} className="absolute top-1/2 left-2 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-white/80" aria-label="Предишна снимка">
              <ArrowLeftIcon />
            </button>
            <button type="button" onClick={() => step(1)} className="absolute top-1/2 right-2 inline-flex size-12 -translate-y-1/2 items-center justify-center bg-white/80" aria-label="Следваща снимка">
              <ArrowRightIcon />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
