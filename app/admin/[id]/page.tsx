import { BalanceForm } from "@/components/admin/BalanceForm";
import { getCurrentUser } from "@/lib/auth";
import { PromoteForm } from "@/components/admin/PromoteForm";
import Link from "next/link";
import { Suspense } from "react";
import { adminUsersRequest, roles, type StaffUserView } from "@/lib/admin-users";
import { formatChips } from "@/lib/format";

import { type StaffRound, resultOf, roundDate } from "@/lib/admin-rounds";

type Params = Promise<{ id: string }>;
async function Card({ params }: { params: Params }) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  const user: StaffUserView = await adminUsersRequest(`/admin/users/${encodeURIComponent(id)}`);
  const [rounds, journal]: [StaffRound[], { id:string; delta:number; before:number; after:number; reason:string; createdAt:string; actor:{name:string} }[]] = await Promise.all([
    adminUsersRequest(`/admin/users/${id}/rounds`), adminUsersRequest(`/admin/users/${id}/adjustments`),
  ]);
  return <section className="staff-profile mx-auto max-w-2xl space-y-4 rounded-card border border-line bg-surface p-6">
    <Link className="text-gold underline" href="/admin">← Пользователи</Link>
    <h1 className="break-words font-display text-2xl">{user.name}</h1>
    <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3">
      <dt>Email</dt><dd className="break-all">{user.email ?? "Не указан"}</dd>
      <dt>Роль</dt><dd><span className="staff-role" data-role={user.role}>{roles[user.role]}</span></dd>
      <dt>Баланс кошелька</dt><dd>{formatChips(user.wallet?.balanceCents ?? 0)} фишек</dd>
    </dl>
    {viewer?.role === "ADMIN" && user.role === "PLAYER" && <PromoteForm id={id} />}
    {user.role === "PLAYER" && <BalanceForm player={id} balance={user.wallet?.balanceCents ?? 0}/>}
    {journal.length > 0 && <details><summary>Журнал корректировок ({journal.length})</summary>
      {journal.map(entry => <p key={entry.id} className="border-b border-line py-2">
        {roundDate(entry.createdAt)} · {entry.actor.name} · {entry.delta > 0 ? "+" : ""}{entry.delta} ({entry.before} → {entry.after})<br/>{entry.reason}
      </p>)}</details>}
    <h2 className="text-xl font-semibold">Сыгранные дуэли</h2>
    {!rounds.length && <p className="text-muted">Завершённых дуэлей пока нет.</p>}
    {rounds.map(round => <Link key={round.id} className="block rounded-lg border border-line p-3 hover:border-gold" href={`/admin/rounds/${round.id}`}>
      <strong>Соперник · {round.host.id === id ? round.guest?.name : round.host.name}</strong>
      <p>{resultOf(round)} · Банк {round.pot}</p><small>{roundDate(round.date)}</small>
    </Link>)}
  </section>;
}
export default function Page({ params }: { params: Params }) {
  return <Suspense fallback={<p>Загружаем пользователя…</p>}><Card params={params}/></Suspense>;
}
