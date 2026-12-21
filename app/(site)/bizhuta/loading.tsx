import { Container } from "@/components/ui/Container";

/** Mirrors the catalogue layout so nothing jumps when the products arrive. */
export default function CatalogLoading() {
  return (
    <Container className="pt-14 pb-24 md:pt-24" aria-busy="true">
      <span className="sr-only" role="status">
        Зареждане на бижутата
      </span>
      <div className="h-3 w-24 animate-pulse bg-cream-200" />
      <div className="mt-5 h-14 w-72 max-w-full animate-pulse bg-cream-100" />
      <div className="mt-16 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="aspect-4/5 animate-pulse bg-cream-100" />
            <div className="mt-4 h-4 w-3/4 animate-pulse bg-cream-100" />
            <div className="mt-2 h-4 w-1/3 animate-pulse bg-cream-100" />
          </div>
        ))}
      </div>
    </Container>
  );
}
