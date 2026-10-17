// Показывается, пока /games ждёт данные (например, при пустом кэше getGames).
// Повторяем заголовок и форму карточек, чтобы страница не «прыгала».
export default function GamesLoading() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold md:text-4xl">Игры</h1>
        <p className="mt-2 text-muted">Загружаем столы...</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse overflow-hidden rounded-card border border-line bg-surface"
          >
            <div className="h-36 bg-surface-2" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-2/3 rounded bg-surface-2" />
              <div className="h-4 w-full rounded bg-surface-2" />
              <div className="h-4 w-4/5 rounded bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
