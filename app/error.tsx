"use client";

// Граница ошибок: ловит исключения при рендере страниц ниже по дереву.
// Обязана быть клиентской — Error Boundary в React работает на клиенте.
export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  // С Next 16.2: заново запрашивает данные и перерисовывает сегмент.
  // Старый reset() только сбрасывает состояние ошибки, без нового запроса.
  unstable_retry: () => void;
}) {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-4xl font-bold text-loss">
        Что-то пошло не так
      </p>
      <p className="mt-4 text-muted">
        Стол временно закрыт по техническим причинам. Попробуй ещё раз.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted">Код ошибки: {error.digest}</p>
      )}
      <button
        onClick={() => unstable_retry()}
        className="mt-8 inline-block rounded-full border border-line px-6 py-2 text-sm transition-colors hover:border-gold hover:text-gold"
      >
        Повторить
      </button>
    </div>
  );
}
