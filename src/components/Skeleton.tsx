export function PostSkeleton() {
  return (
    <div role="status" aria-label="Загрузка" className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3 rounded-xl border border-line bg-white p-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-line" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-1/3 animate-pulse rounded bg-line" />
            <div className="h-3 w-full animate-pulse rounded bg-line" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}