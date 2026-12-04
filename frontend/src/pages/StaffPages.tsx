import { Link, useParams, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Load } from "../Load";
import { BalanceForm } from "@/components/admin/BalanceForm";
import { ManagerRoleForm } from "@/components/admin/ManagerRoleForm";
import { roles, type StaffUserView } from "@/lib/admin-users";
import { formatChips } from "@/lib/format";
import { buttonClass } from "@/components/ui/button";
import { resultOf, roundDate, stageOf, type StaffRound } from "@/lib/admin-rounds";
import type { User } from "../session";
export function Directory() {
  const params = Object.fromEntries(useSearchParams()[0]);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 254) : "";
  const role = typeof params.role === "string" && Object.hasOwn(roles, params.role) ? params.role : "";
  const page = typeof params.page === "string" && /^[1-9]\d*$/.test(params.page) && Number.isSafeInteger(Number(params.page)) ? params.page : "1";
  const query = (number: string) => new URLSearchParams({ ...(q && { q }), ...(role && { role }), page: number }).toString();
  const path = "/admin/users?" + query(page);
  return <Load<{ users: StaffUserView[]; page:number; pages:number; total:number }> key={path} path={path}>{data => <section className="mx-auto max-w-5xl space-y-5">
    <header className="staff-header"><h1 className="font-display text-3xl">Пользователи</h1>
    <Link className={buttonClass({ variant: "outline" })} to="/admin/tables">Активные столы →</Link></header>
    <form action="/admin" key={JSON.stringify([q, role])} className="staff-filters">
      <label className="grid flex-1 gap-1">Имя или email<input className="auth-input" placeholder="Поиск по имени или email" name="q" type="search" maxLength={254} defaultValue={q}/></label>
      <label className="grid gap-1">Роль<select className="auth-input" name="role" defaultValue={role}>
        <option value="">Все роли</option>{Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <button className={buttonClass()}>Найти</button>
    </form>
    <p className="text-sm text-muted">Найдено пользователей: {data.total}</p>
    {data.users.length > 0 && <div className="staff-directory overflow-x-auto rounded-card border border-line bg-surface"><table className="w-full text-left">
      <thead className="bg-surface-2 text-muted"><tr><th className="p-3">Пользователь</th><th>Роль</th><th className="p-3 text-right">Фишки</th></tr></thead>
      <tbody>{data.users.map(user => <tr key={user.id} className="border-t border-line">
        <td className="p-3"><Link className="text-gold underline" to={`/admin/${user.id}`}>{user.name}</Link><div className="break-all text-sm text-muted">{user.email}</div></td>
        <td><span className="staff-role" data-role={user.role}>{roles[user.role]}</span></td><td className="p-3 text-right tabular-nums">{formatChips(user.wallet?.balanceCents ?? 0)}</td>
      </tr>)}</tbody></table></div>}
    {data.pages > 1 && <nav aria-label="Страницы пользователей" className="staff-pages">
      <span>{data.page > 1 && <Link to={`/admin?${query(String(data.page - 1))}`}>Назад</Link>}</span>
      <span>{data.page} из {data.pages}</span>
      <span>{data.page < data.pages && <Link to={`/admin?${query(String(data.page + 1))}`}>Далее</Link>}</span>
    </nav>}
  </section>}</Load>;
}

type Entry = { id:string; delta:number; before:number; after:number; reason:string; createdAt:string; actor:{name:string} };
export function StaffProfile({viewer}:{viewer:User}) {
  const {id = ""} = useParams();
  const path = "/admin/users/" + encodeURIComponent(id);
  const [revision, update] = useState(0);
  const refresh = () => update(v => v + 1);
  return <Load<StaffUserView> key={path} path={path} revision={revision}>{user =>
    <Load<StaffRound[]> path={path + "/rounds"}>{rounds =>
      <Load<Entry[]> path={path + "/adjustments"} revision={revision}>{journal =>
  <section className="staff-profile mx-auto max-w-2xl space-y-4 rounded-card border border-line bg-surface p-6">
    <Link className="text-gold underline" to="/admin">← Пользователи</Link>
    <h1 className="break-words font-display text-2xl">{user.name}</h1>
    <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3">
      <dt>Email</dt><dd className="break-all">{user.email ?? "Не указан"}</dd>
      <dt>Роль</dt><dd><span className="staff-role" data-role={user.role}>{roles[user.role]}</span></dd>
      <dt>Баланс кошелька</dt><dd>{formatChips(user.wallet?.balanceCents ?? 0)} фишек</dd>
    </dl>
    {viewer.role === "ADMIN" && user.role !== "ADMIN" &&
      <ManagerRoleForm key={user.role} changed={refresh} id={id} isManager={user.role === "MANAGER"} />}
    {(user.role === "PLAYER" || (viewer.role === "ADMIN" && user.role === "MANAGER")) && <BalanceForm changed={refresh} player={id} balance={user.wallet?.balanceCents ?? 0}/>}
    {journal.length > 0 && <details><summary>Журнал корректировок ({journal.length})</summary>
      {journal.map(entry => <p key={entry.id} className="border-b border-line py-2">
        {roundDate(entry.createdAt)} · {entry.actor.name} · {entry.delta > 0 ? "+" : ""}{entry.delta} ({entry.before} → {entry.after})<br/>{entry.reason}
      </p>)}</details>}
    <h2 className="text-xl font-semibold">Сыгранные дуэли</h2>
    {!rounds.length && <p className="text-muted">Завершённых дуэлей пока нет.</p>}
    {rounds.map(round => <Link key={round.id} className="block rounded-lg border border-line p-3 hover:border-gold" to={`/admin/rounds/${round.id}`}>
      <strong>Соперник · {round.host.id === id ? round.guest?.name : round.host.name}</strong>
      <p>{resultOf(round)} · Банк {round.pot}</p><small>{roundDate(round.date)}</small>
    </Link>)}
  </section>}</Load>}</Load>}</Load>;
}
export function Tables() {
  return <Load<StaffRound[]> path="/admin/tables" live>{rooms => <section className="staff-tables mx-auto max-w-5xl space-y-4">
    <Link to="/admin" className="text-gold underline">← Пользователи</Link>
    <h1 className="font-display text-3xl">Активные столы</h1>
    {rooms.length === 0 && <p className="staff-empty">Сейчас активных столов нет.</p>}
    {rooms.map(room => <Link key={room.tableId} to={`/admin/tables/${room.tableId}`} className="block rounded-card border border-line bg-surface p-4 hover:border-gold">
      <strong>{room.host.name}{room.guest && " · " + room.guest.name}</strong>
      <p>{room.status}{room.guest && " · " + stageOf(room)} · Банк {room.pot}</p>
    </Link>)}
  </section>}</Load>;
}
export function Round({live = false}:{live?:boolean}) {
  const path = "/admin/" + (live ? "tables/" : "rounds/") + encodeURIComponent(useParams().id || "");
  return <Load<StaffRound> key={path} path={path} live={live}>{round => <section className="mx-auto max-w-xl space-y-4">

    <Link className="text-gold underline" to={live ? "/admin/tables" : "/admin"}>{live ? "← Активные столы" : "← Пользователи"}</Link>
    <h1 className="font-display text-2xl">{live ? "Наблюдение за столом" : "Сыгранная раздача"}</h1>
    <p>{roundDate(round.date)} · {live ? round.status : resultOf(round)}</p>
    <div className="staff-round wrap-anywhere space-y-4 rounded-card border border-line bg-surface p-5">
      {[round.host, round.guest].map((player, index) => player && <p key={player.id}>
        <Link className="text-gold underline" to={`/admin/${player.id}`}>{player.name}</Link>
        {live && <> · Стек {index ? round.guestStack : round.hostStack}</>}
      </p>)}
      <p>{stageOf(round)} · Банк {round.pot}</p>
      <div className="flex gap-1">{round.board.map(card => <img key={card} width={226} height={314} className="w-[min(14vw,64px)] rounded" alt={card}
        src={`/cards/${card.toUpperCase().replace("T","0")}.png`} />)}</div>
      {live && round.actor && <p>Ходит {round.actor}</p>}
    </div>
  </section>}</Load>;
}
