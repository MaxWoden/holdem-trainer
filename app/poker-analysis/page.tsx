"use client";

import { useState } from "react";
import { calculateOdds, saveAnalysis } from "./actions";

const suits = { s: "♠", h: "♥", d: "♦", c: "♣" };
const groups = [
  { title: "Игрок 1", slots: [0, 1] },
  { title: "Игрок 2", slots: [2, 3] },
  { title: "Флоп", slots: [4, 5, 6] },
];
const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 2 });

export default function PokerAnalysisPage() {
  const [cards, setCards] = useState<string[]>(Array(7).fill(""));
  const [result, setResult] = useState<Awaited<ReturnType<typeof calculateOdds>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [saved, setSaved] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await saveAnalysis(cards);
      setSaved(true);
    } catch {
      setError("Не удалось сохранить раздачу. Проверь, что ты вошёл в аккаунт.");
    } finally {
      setBusy(false);
    }
  }

  function selectCard(slot: number, card: string) {
    setCards(previous => previous.map((value, index) => index === slot ? card : value));
    setSaved(false);
    setResult(null);
    setError("");
  }

  async function calculate() {
    setBusy(true);
    setError("");
    try {
      setResult(await calculateOdds(cards));
    } catch {
      setError("Не удалось рассчитать вероятности. Попробуй ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-bold">Анализ раздачи</h1>
      <p className="text-muted">Выбери по две карты для каждого игрока и три общие карты флопа.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map(group => (
          <fieldset key={group.title} disabled={busy} className="rounded-card border border-line bg-surface p-4 last:sm:col-span-2">
            <legend className="px-2 font-semibold">{group.title}</legend>
            <div className="flex flex-wrap gap-3">
              {group.slots.map((slot, index) => (
                <select key={slot} aria-label={group.title + ", карта " + (index + 1)}
                  className="rounded-lg border border-line bg-surface-2 p-3"
                  value={cards[slot]} onChange={event => selectCard(slot, event.target.value)}>
                  <option value="">Карта {index + 1}</option>
                  {Object.entries(suits).map(([suit, symbol]) => (
                    <optgroup key={suit} label={symbol}>
                      {Array.from("AKQJT98765432", rank => {
                        const card = rank + suit;
                        return <option key={card} value={card} disabled={cards.includes(card) && cards[slot] !== card}>
                          {rank === "T" ? "10" : rank}{symbol}
                        </option>;
                      })}
                    </optgroup>
                  ))}
                </select>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <button type="button" disabled={busy || cards.includes("")} onClick={calculate}
        className="rounded-lg bg-gold px-5 py-3 font-semibold text-black disabled:opacity-50">
        {busy ? "Рассчитываем…" : "Рассчитать"}
      </button>
      {error && <p role="alert">{error}</p>}
      {result && <section aria-live="polite" className="space-y-2 rounded-card border border-line bg-surface p-5">
        <h2 className="font-display text-xl font-bold">Вероятности исходов</h2>
        <p>Победа игрока 1 — {percent.format(result.probabilities.player1Win)}</p>
        <p>Победа игрока 2 — {percent.format(result.probabilities.player2Win)}</p>
        <p>Ничья — {percent.format(result.probabilities.tie)}</p>
        <p className="text-sm text-muted">Проверено вариантов — {result.total}</p>
        <button type="button" disabled={busy || saved} onClick={save} className="rounded-lg border border-line px-4 py-2">
          {saved ? "Раздача сохранена" : "Сохранить раздачу"}
        </button>
      </section>}
    </div>
  );
}
