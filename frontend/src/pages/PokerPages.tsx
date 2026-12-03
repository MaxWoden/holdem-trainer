import { buttonClass } from "@/components/ui/button";
import { Load } from "../Load";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { AnalysisSession, type AnalysisProps } from "@/components/poker/AnalysisSession";
import { SavedTable } from "@/components/poker/SavedTable";
import { dealPayload, resultSchema } from "@/lib/poker-analysis";
import { flushDrawExample } from "@/lib/poker-example";
import type { DealDetail, SavedDeal } from "@/lib/poker-history";
import type { DuelOutcome } from "@/lib/duel-outcome";
import { authenticatedRequest, request } from "../session";

async function calculateOdds(cards: string[]) {
  const response = await request("/poker/odds", "POST", dealPayload(cards));
  if (!response.ok) throw new Error("Ошибка расчёта");
  return resultSchema.parse(await response.json());
}

async function saveAnalysis(cards: string[], duelId?: string) {
  const response = duelId
    ? await authenticatedRequest("/poker/duels/" + encodeURIComponent(duelId) + "/review", "POST")
    : await authenticatedRequest("/poker/history", "POST", dealPayload(cards));
  if (!response.ok) throw new Error("Не удалось сохранить раздачу");
}

function Table(props: AnalysisProps) {
  return <AnalysisSession {...props} calculateOdds={calculateOdds} saveAnalysis={saveAnalysis}
    guideLink={<Link className="text-sm text-gold underline" to="/poker-guide">Правила и комбинации</Link>} />;
}

function Missing() {
  return <p>Раздача не найдена. <Link to="/poker-history">Мои раздачи</Link></p>;
}

type Review = Pick<SavedDeal, "player1" | "player2" | "flop"> & { runout: string[]; duelOutcome: DuelOutcome; yourPlayer: number };

export function AnalysisPage() {
  const [query] = useSearchParams();
  const saved = query.get("saved");
  const duel = query.get("duel");
  if (query.getAll("saved").length + query.getAll("duel").length > 1 || saved === "" || duel === "") return <Missing />;
  if (duel) return <Load<Review> key={"duel-" + duel} path={"/poker/duels/" + encodeURIComponent(duel) + "/review"}>{row =>
    <Table restartable duelId={duel} outcome={row.duelOutcome} yourPlayer={row.yourPlayer} runout={row.runout}
      initialCards={[...row.player1, ...row.player2, ...row.flop]} />}</Load>;
  if (saved) return <Load<DealDetail> key={"saved-" + saved} path={"/poker/history/" + encodeURIComponent(saved)}>{row =>
    row.player1.length && row.player2.length ? <Table restartable duelId={row.duelId ?? undefined} outcome={row.duelOutcome}
      runout={row.runout} initialCards={[...row.player1, ...row.player2, ...row.flop]} /> : <Navigate to={"/history/" + row.id} replace />}</Load>;
  const example = query.get("example") === "flush-draw";
  return <Table key={String(example)} restartable={example} initialCards={example ? flushDrawExample : ["As","Kh","Qd","Qc","Js","Th","2c"]} />;
}

export function HistoryPage() {
  return <section className="mx-auto grid max-w-3xl gap-4 sm:gap-6"><h1 className="page-title">Мои раздачи</h1>
    <Load<SavedDeal[]> path="/poker/history">{rows => rows.length ? rows.map(row =>
      <Link key={row.id} to={"/history/" + row.id} className="block rounded-card hover:ring-1 hover:ring-gold"><SavedTable deal={row} /></Link>
    ) : <p className="grid justify-items-start gap-2 rounded-card border border-line bg-surface p-5">Пока нет сохранённых раздач. <Link className="text-gold underline" to="/poker-analysis">Разобрать первую раздачу</Link></p>}</Load>
  </section>;
}

export function DetailPage() {
  const { id } = useParams();
  return <section className="mx-auto grid max-w-3xl gap-4 sm:gap-6"><Link className="justify-self-start text-sm text-muted underline underline-offset-4 hover:text-gold" to="/poker-history">← Мои раздачи</Link><h1 className="page-title">Сохранённая раздача</h1>
    <Load<DealDetail> key={id} path={"/poker/history/" + encodeURIComponent(id!)}>{row => <>
      <SavedTable deal={row} hands={row.hands} />
      {row.player1.length && row.player2.length ? <Link className={buttonClass({className: "justify-self-start"})} to={"/poker-analysis?saved=" + row.id}>Открыть в анализаторе</Link>
        : <p>Раздача завершилась пасом. Шансы против скрытой руки не вычислялись.</p>}
    </>}</Load>
  </section>;
}
