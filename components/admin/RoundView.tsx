import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { adminUsersRequest } from "@/lib/admin-users";
import { type StaffRound, roundDate, stageOf, resultOf } from "@/lib/admin-rounds";
import { TableRefresh } from "./TableRefresh";

async function Detail({params, live}: Props) {
  const {id} = await params;
  const round: StaffRound = await adminUsersRequest(`/admin/${live ? "tables" : "rounds"}/${encodeURIComponent(id)}`);
  return <section className="mx-auto max-w-xl space-y-4">
    {live && <TableRefresh/>}
    <Link className="text-gold underline" href={live ? "/admin/tables" : "/admin"}>{live ? "← Активные столы" : "← Пользователи"}</Link>
    <h1 className="font-display text-2xl">{live ? "Наблюдение за столом" : "Сыгранная раздача"}</h1>
    <p>{roundDate(round.date)} · {live ? round.status : resultOf(round)}</p>
    <div className="staff-round space-y-4 rounded-card border border-line bg-surface p-5">
      {[round.host, round.guest].map((player, index) => player && <p key={player.id}>
        <Link className="text-gold underline" href={`/admin/${player.id}`}>{player.name}</Link>
        {live && <> · Стек {index ? round.guestStack : round.hostStack}</>}
      </p>)}
      <p>{stageOf(round)} · Банк {round.pot}</p>
      <div className="flex gap-1">{round.board.map(card => <Image key={card} width={226} height={314} className="w-[min(14vw,64px)] rounded" alt={card}
        src={`/cards/${card.toUpperCase().replace("T","0")}.png`} />)}</div>
      {live && round.actor && <p>Ходит {round.actor}</p>}
    </div>
  </section>;
}
type Props = {params: Promise<{id:string}>; live?: boolean};
export function RoundView(props: Props) {
  return <Suspense fallback={<p>Загрузка…</p>}><Detail {...props}/></Suspense>;
}
