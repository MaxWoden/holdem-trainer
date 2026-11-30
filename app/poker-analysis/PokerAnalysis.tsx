"use client";

import { duelResults, type DuelOutcome } from "@/lib/duel-outcome";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useLayoutEffect, useState } from "react";
import { calculateOdds, saveAnalysis } from "./actions";

const suits = { s: "♠", h: "♥", d: "♦", c: "♣" };
const deck = Object.keys(suits).flatMap(suit => Array.from("AKQJT98765432", rank => rank + suit));

function randomDeal() {
  const pool = [...deck];
  return Array.from({ length: 7 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

const handGroups = [
  { title: "Игрок 1", slots: [0, 1] },
  { title: "Игрок 2", slots: [2, 3] },

];
const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 2 });

type AnalysisProps = {
  initialCards: string[];
  runout?: string[];
  duelId?: string;
  outcome?: DuelOutcome | null;
  yourPlayer?: number;
  restartable?: boolean;
};

export default function PokerAnalysis(props: AnalysisProps) {
  const [session, setSession] = useState(0);
  const { restartable } = props;

  // Next.js hides cached routes. Start a fresh review when this one is reopened.
  useLayoutEffect(() => () => {
    if (restartable) setSession(previous => previous + 1);
  }, [restartable]);

  return <AnalysisSession key={session} {...props} />;
}

function AnalysisSession({ initialCards, runout, duelId, outcome, yourPlayer, restartable }: AnalysisProps) {
  const [cards, setCards] = useState(initialCards);
  const [replaying, setReplaying] = useState(runout !== undefined);
  const [result, setResult] = useState<Awaited<ReturnType<typeof calculateOdds>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [highlight, setHighlight] = useState<"player1" | "player2" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);

  const original = cards.every((card, i) => card === initialCards[i]) && cards.length === initialCards.length;
  const stage = ["Флоп", "Тёрн", "Ривер"][cards.length - 7];
  const groups = [...handGroups, { title: stage, slots: cards.slice(4).map((_, i) => i + 4) }];

  function reveal() {
    if (replaying) {
      const nextCard = runout?.[cards.length - 7];
      if (nextCard) changeDeal([...cards, nextCard], true);
      return;
    }
    const available = deck.filter(card => !cards.includes(card));
    const next = [...cards, available[Math.floor(Math.random() * available.length)]];
    changeDeal(next);

  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      await saveAnalysis(cards, replaying ? duelId : undefined);
      setSaved(true);
    } catch {
      setError("Не удалось сохранить раздачу. Проверь, что ты вошёл в аккаунт.");
    } finally {
      setBusy(false);
    }
  }

  function changeDeal(next: string[], keepReplay = false) {
    setReplaying(keepReplay);
    setCards(next);
    setSaved(false);
    setHighlight(null);
    setResult(null);
    setError("");
  }

  useEffect(() => {
    let active = true;
    calculateOdds(cards).then(value => {
      if (active) setResult(value);
    }).catch(() => {
      if (active) setError("Не удалось рассчитать комбинации и вероятности.");
    });
    return () => { active = false; };
  }, [cards, attempt]);

  const highlightedCards = result && highlight ? result.hands[highlight].cards : [];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl font-bold">Анализ раздачи</h1><Link className="text-sm text-gold underline" href="/poker-guide">Правила и комбинации</Link></div>
      {original && outcome && <section className="rounded-card border border-line bg-surface p-4">
        <h2 className="font-semibold">Итог дуэли · {duelResults[outcome]}</h2>
        <p>{yourPlayer && `Ты — игрок ${yourPlayer}. `}Шансы ниже рассчитаны на момент решения, при известных картах обоих игроков.</p>
      </section>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Нажми на карту, чтобы заменить её.</p>
        {restartable && !original && <button type="button" disabled={busy}
          className="rounded-lg px-3 py-2 text-gold underline"
          onClick={() => changeDeal(initialCards, runout !== undefined)}>Начать разбор заново</button>}
        <button type="button" disabled={busy} onClick={() => changeDeal(randomDeal())}
          className="rounded-lg border border-gold/60 px-4 py-2 font-semibold text-gold">Раздать случайно</button>
      </div>
      <div className="grid grid-cols-2 gap-x-2 gap-y-6 rounded-3xl border-4 border-[#5e4836] bg-[radial-gradient(ellipse_at_center,#225744,#0d312a)] px-2 py-6 shadow-inner sm:px-6">
        {groups.map((group, index) => {
          const player = index === 0 ? "player1" : index === 1 ? "player2" : null;
          const hand = player && result?.hands[player];
          return (
          <fieldset key={group.title} disabled={busy} className="min-w-0 text-center last:col-span-2">
            <legend className="mx-auto mb-3 text-sm font-semibold text-white">{group.title}</legend>
            <div className="flex justify-center gap-1 sm:gap-3">
              {group.slots.map((slot, index) => {
                const code = cards[slot];
                const file = code.toUpperCase().replace("T", "0");
                return <label key={slot} className={`relative block w-[min(17vw,90px)] overflow-hidden rounded-md shadow-lg ring-offset-2 focus-within:ring-2 focus-within:ring-amber-300 ${highlightedCards.includes(code) ? "ring-4 ring-amber-300" : ""}`}>
                  <Image src={`/cards/${file}.png`} alt="" width={226} height={314} unoptimized
                    className="block h-auto w-full" />
                  <select aria-label={group.title + ", карта " + (index + 1)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    value={code} onChange={event => changeDeal(cards.map((card, i) => i === slot ? event.target.value : card))}>
                    {Object.entries(suits).map(([suit, symbol]) => (
                      <optgroup key={suit} label={symbol}>
                        {deck.filter(card => card[1] === suit).map(card => (
                          <option key={card} value={card} disabled={cards.includes(card) && code !== card}>
                            {card[0] === "T" ? "10" : card[0]}{symbol}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>;
              })}
            </div>
            {player && <div className="mt-3 space-y-1 text-sm text-white">
              <p aria-live="polite">{hand?.label ?? (error ? "Комбинация недоступна" : "Определяем комбинацию…")}</p>
              {hand && <button type="button" aria-pressed={highlight === player}
                className="rounded px-2 py-1 text-xs text-amber-200 underline underline-offset-4"
                onClick={() => setHighlight(highlight === player ? null : player)}>
                {highlight === player ? "Скрыть подсветку" : "Показать 5 карт"}
              </button>}
            </div>}
          </fieldset>
        );})}
      </div>
      {error && !result && <button type="button" onClick={() => {
        setError("");
        setAttempt(value => value + 1);
      }}>Повторить расчёт</button>}
      {result && cards.length < 9 && (!replaying || runout?.[cards.length - 7]) && <button type="button" disabled={busy} onClick={reveal}
        className="ml-3 rounded-lg border border-gold/60 px-4 py-3 text-gold">
        {cards.length === 7 ? "Открыть тёрн" : "Открыть ривер"}
      </button>}
      {error && <p role="alert">{error}</p>}
      {result && <section aria-live="polite" className="space-y-2 rounded-card border border-line bg-surface p-5">
        <h2 className="font-display text-xl font-bold">{stage} · {cards.length < 9 ? "Вероятности исходов" :
          result.probabilities.tie === 1 ? "Ничья" : result.probabilities.player1Win === 1 ? "Победил игрок 1" : "Победил игрок 2"}</h2>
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
