"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Модалка для перехваченного роута. Закрыть = вернуться назад по истории:
// адрес снова станет страницей игры, и слот @modal покажет default.tsx (null).
export function Modal({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") router.back();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => router.back()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        // Клик внутри окна не должен «проваливаться» на фон и закрывать модалку.
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-card border border-line bg-surface p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="modal-title" className="font-display text-xl font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Закрыть"
            className="text-muted transition-colors hover:text-ink"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
