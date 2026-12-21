import type { Review } from "@/lib/content";

function Stars({ rating }: { rating: number }) {
  return (
    <p className="flex gap-1 text-gold-500" role="img" aria-label={`Оценка ${rating} от 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={i < rating ? "" : "opacity-25"}>
          <path fill="currentColor" d="m6 .8 1.5 3.4 3.7.3-2.8 2.4.9 3.6L6 8.6 2.7 10.5l.9-3.6L.8 4.5l3.7-.3L6 .8Z" />
        </svg>
      ))}
    </p>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="flex h-full flex-col">
      <Stars rating={review.rating} />
      <blockquote className="mt-6 flex-1 font-serif text-[1.375rem] leading-[1.45] text-plum-800">
        „{review.text}“
      </blockquote>
      <figcaption className="eyebrow mt-6 text-ink-soft">{review.name}</figcaption>
    </figure>
  );
}
