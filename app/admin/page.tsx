import Link from "next/link";
import { Suspense } from "react";
import { adminUsersRequest, roles, type StaffUserView } from "@/lib/admin-users";
import { formatChips } from "@/lib/format";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Управление пользователями" };
type Query = Promise<Record<string, string | string[] | undefined>>;

async function Directory({ searchParams }: { searchParams: Query }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 254) : "";
  const role = typeof params.role === "string" && Object.hasOwn(roles, params.role) ? params.role : "";
  const page = typeof params.page === "string" && /^[1-9]\d*$/.test(params.page) && Number.isSafeInteger(Number(params.page)) ? params.page : "1";
  const query = (number: string) => new URLSearchParams({ ...(q && { q }), ...(role && { role }), page: number }).toString();
  const data: { users: StaffUserView[]; page: number; pages: number; total: number } =
    await adminUsersRequest(`/admin/users?${query(page)}`);
  return <section className="mx-auto max-w-5xl space-y-5">
    <header className="staff-header"><h1 className="font-display text-3xl">Пользователи</h1>
    <Link className={buttonClass({ variant: "outline" })} href="/admin/tables">Активные столы →</Link></header>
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
        <td className="p-3"><Link className="text-gold underline" href={`/admin/${user.id}`}>{user.name}</Link><div className="break-all text-sm text-muted">{user.email}</div></td>
        <td><span className="staff-role" data-role={user.role}>{roles[user.role]}</span></td><td className="p-3 text-right tabular-nums">{formatChips(user.wallet?.balanceCents ?? 0)}</td>
      </tr>)}</tbody></table></div>}
    {data.pages > 1 && <nav aria-label="Страницы пользователей" className="staff-pages">
      <span>{data.page > 1 && <Link href={`/admin?${query(String(data.page - 1))}`}>Назад</Link>}</span>
      <span>{data.page} из {data.pages}</span>
      <span>{data.page < data.pages && <Link href={`/admin?${query(String(data.page + 1))}`}>Далее</Link>}</span>
    </nav>}
  </section>;
}

export default function Page({ searchParams }: { searchParams: Query }) {
  return <Suspense fallback={<p>Загружаем пользователей…</p>}><Directory searchParams={searchParams}/></Suspense>;
}
