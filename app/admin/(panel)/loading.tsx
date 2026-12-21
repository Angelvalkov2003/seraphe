export default function AdminLoading() {
  return (
    <div role="status" aria-label="Зареждане" className="animate-pulse space-y-4">
      <div className="h-10 w-64 bg-cream-100" />
      <div className="h-4 w-40 bg-cream-100" />
      <div className="mt-8 h-64 bg-cream-50" />
    </div>
  );
}
