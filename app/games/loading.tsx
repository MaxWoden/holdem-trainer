// Показывается, пока /games ждёт данные (например, при пустом кэше getGames).
// Повторяем заголовок и сетку карточек, чтобы страница не «прыгала».
export default function GamesLoading() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Игры</h1>
        <p className="mt-2 text-muted">Загружаем список игр...</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-card border border-line bg-surface p-6"
          >
            <div className="h-10 w-10 rounded bg-surface-2" />
            <div className="mt-4 h-6 w-2/3 rounded bg-surface-2" />
            <div className="mt-3 h-4 w-full rounded bg-surface-2" />
            <div className="mt-2 h-4 w-4/5 rounded bg-surface-2" />
            <div className="mt-4 h-4 w-1/2 rounded bg-surface-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
