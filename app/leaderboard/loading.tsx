// loading.tsx заменяет всю страницу, пока она грузится (Next сам оборачивает
// page.tsx в Suspense), поэтому заголовок повторяем — чтобы он не «прыгал».
export default function LeaderboardLoading() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Лидеры</h1>
        <p className="mt-2 text-muted">Загружаем рейтинг...</p>
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="h-11 bg-surface-2" />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="flex animate-pulse items-center gap-6 border-t border-line px-6 py-4"
          >
            <div className="h-5 w-6 rounded bg-surface-2" />
            <div className="h-5 w-32 rounded bg-surface-2" />
            <div className="ml-auto h-5 w-20 rounded bg-surface-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
