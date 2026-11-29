import { flushDrawExample } from "@/lib/poker-example";
import { Suspense } from "react";
import { authenticatedNestFetch } from "@/lib/nest-api";
import type { DuelOutcome } from "@/lib/duel-outcome";
import { notFound, redirect } from "next/navigation";
import { getSavedDeal } from "@/lib/poker-history";
import PokerAnalysis from "./PokerAnalysis";

type Query = Promise<{ example?: string | string[]; saved?: string | string[]; duel?: string | string[] }>;

async function Table({ query }: { query: Query }) {
  const { saved, duel, example } = await query;
  if (example === "flush-draw" && !saved && !duel) return <PokerAnalysis key="flush-draw" initialCards={flushDrawExample} />;
  if (duel !== undefined) {
    if (typeof duel !== "string" || !duel || saved !== undefined) notFound();
    const response = await authenticatedNestFetch(`/poker/duels/${encodeURIComponent(duel)}/review`);
    if (!response || response.status === 401) redirect("/login");
    if (response.status === 404) notFound();
    if (!response.ok) throw new Error("Не удалось открыть разбор дуэли");
    const review: { player1: string[]; player2: string[]; flop: string[]; duelOutcome: DuelOutcome; yourPlayer: number } = await response.json();
    return <PokerAnalysis key={duel} initialCards={[...review.player1, ...review.player2, ...review.flop]}
      outcome={review.duelOutcome} duelId={duel} yourPlayer={review.yourPlayer} />;
  }
  if (saved === undefined) return <PokerAnalysis key="example" initialCards={["As", "Kh", "Qd", "Qc", "Js", "Th", "2c"]} />;
  if (typeof saved !== "string" || !saved) notFound();
  const deal = await getSavedDeal(saved);
  if (!deal.player1.length || !deal.player2.length) redirect(`/history/${deal.id}`);
  return <PokerAnalysis key={saved} outcome={deal.duelOutcome} initialCards={[...deal.player1, ...deal.player2, ...deal.flop]} />;
}

export default function Page({ searchParams }: { searchParams: Query }) {
  return <Suspense fallback={<p>Загружаем стол…</p>}><Table query={searchParams} /></Suspense>;
}
