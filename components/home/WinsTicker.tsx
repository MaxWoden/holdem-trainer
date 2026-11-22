"use client";

import { useEffect, useState } from "react";
import { winsSchema, type WinEntry } from "@/lib/feed";
import { formatChips } from "@/lib/format";

export function WinsTicker() {
  const [wins, setWins] = useState<WinEntry[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    let needsRefresh = false;
    let dayVersion = 0;

    async function refresh() {
      needsRefresh = true;
      if (loading) return;

      loading = true;
      try {
        while (needsRefresh && !controller.signal.aborted) {
          needsRefresh = false;
          const requestedDay = dayVersion;
          try {
            const response = await fetch("/api/wins", {
              cache: "no-store",
              signal: controller.signal,
            });
            if (!response.ok) continue;
            const result = winsSchema.safeParse(await response.json());
            if (result.success && requestedDay === dayVersion && !controller.signal.aborted) {
              setWins(result.data);
            }
          } catch {
            // Keep the current list while the feed is temporarily unavailable.
          }
        }
      } finally {
        loading = false;
      }
    }

    void refresh();
    const stream = new EventSource("/api/wins/stream");
    stream.addEventListener("open", refresh);
    stream.addEventListener("win", refresh);
    stream.addEventListener("day-changed", () => {
      dayVersion++;
      setWins([]);
      void refresh();
    });

    return () => {
      stream.close();
      controller.abort();
    };
  }, []);

  if (wins.length === 0) return null;

  // Список дублируется: анимация сдвигает ленту ровно на половину,
  // и вторая копия встаёт на место первой — прокрутка без шва.
  const items = [...wins, ...wins];

  return (
    <section
      aria-label="Выигрыши за сегодня"
      className="relative overflow-hidden rounded-full border border-line bg-surface py-3"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-surface to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-surface to-transparent" />

      <ul className="flex w-max animate-marquee gap-10 whitespace-nowrap pl-10 text-sm hover:[animation-play-state:paused] motion-reduce:animate-none">
        {items.map((win, index) => (
          <li
            key={win.betId + (index >= wins.length ? "-repeat" : "")}
            aria-hidden={index >= wins.length}
            className="flex items-center gap-2"
          >
            <span aria-hidden className="text-gold">
              ★
            </span>
            <span className="font-medium">{win.userName}</span>
            <span className="text-muted">· {win.gameTitle} ·</span>
            <span className="font-semibold text-win">
              +{formatChips(win.payoutCents)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
