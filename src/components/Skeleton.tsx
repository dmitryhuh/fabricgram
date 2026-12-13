const BAR = "animate-pulse rounded bg-line";

export function PostSkeleton() {
  return (
    <div role="status" aria-label="Загрузка" className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3 rounded-xl border border-line bg-white p-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-line" />
          <div className="flex-1 space-y-2 pt-1">
            <div className={`h-3 w-1/3 ${BAR}`} />
            <div className={`h-3 w-full ${BAR}`} />
            <div className={`h-3 w-2/3 ${BAR}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

// строки «аватар + две строки текста»: уведомления, подписчики, комментарии
export function ListSkeleton({ rows = 5, avatar = 40 }: { rows?: number; avatar?: number }) {
  return (
    <div
      role="status"
      aria-label="Загрузка"
      className="overflow-hidden rounded-xl border border-line bg-white"
    >
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
          <div
            style={{ width: avatar, height: avatar }}
            className="shrink-0 animate-pulse rounded-full bg-line"
          />
          <div className="flex-1 space-y-2">
            <div className={`h-3 w-1/2 ${BAR}`} />
            <div className={`h-3 w-1/3 ${BAR}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

// список чатов внутри карточки слева
export function ChatListSkeleton() {
  return (
    <div role="status" aria-label="Загрузка" className="px-2 py-1">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-2.5">
          <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-line" />
          <div className="flex-1 space-y-2">
            <div className={`h-3 w-2/5 ${BAR}`} />
            <div className={`h-3 w-3/4 ${BAR}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

// сообщения внутри чата
export function MessagesSkeleton() {
  const rows = [
    ["justify-start", "w-40"],
    ["justify-end", "w-52"],
    ["justify-start", "w-56"],
    ["justify-end", "w-32"],
    ["justify-start", "w-44"],
  ];
  return (
    <div role="status" aria-label="Загрузка" className="space-y-2 px-3 pt-[calc(5rem+env(safe-area-inset-top))]">
      {rows.map(([side, w], i) => (
        <div key={i} className={`flex ${side}`}>
          <div className={`h-9 ${w} animate-pulse rounded-2xl bg-white/80`} />
        </div>
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Загрузка" className="space-y-4">
      <section className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="h-36 animate-pulse bg-line sm:h-48" />
        <div className="px-6 pb-6">
          <div className="-mt-14 h-28 w-28 animate-pulse rounded-full bg-brand-soft ring-4 ring-white" />
          <div className={`mt-4 h-6 w-48 ${BAR}`} />
          <div className={`mt-2 h-4 w-28 ${BAR}`} />
          <div className={`mt-4 h-4 w-full max-w-sm ${BAR}`} />
          <div className={`mt-4 h-4 w-56 ${BAR}`} />
        </div>
      </section>
      <PostSkeleton />
    </div>
  );
}