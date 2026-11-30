import { Suspense } from "react";
import Link from "next/link";
import { adminUsersRequest } from "@/lib/admin-users";
import { stageOf, type StaffRound } from "@/lib/admin-rounds";
import { TableRefresh } from "@/components/admin/TableRefresh";

async function Tables() {
  const rooms: StaffRound[] = await adminUsersRequest("/admin/tables");
  return <section className="staff-tables mx-auto max-w-5xl space-y-4">
    <TableRefresh/><Link href="/admin" className="text-gold underline">← Пользователи</Link>
    <h1 className="font-display text-3xl">Активные столы</h1>
    {rooms.length === 0 && <p className="staff-empty">Сейчас активных столов нет.</p>}
    {rooms.map(room => <Link key={room.tableId} href={`/admin/tables/${room.tableId}`} className="block rounded-card border border-line bg-surface p-4 hover:border-gold">
      <strong>{room.host.name}{room.guest && " · " + room.guest.name}</strong>
      <p>{room.status}{room.guest && " · " + stageOf(room)} · Банк {room.pot}</p>
    </Link>)}
  </section>;
}
export default function Page() {
  return <Suspense fallback={<p>Загружаем столы…</p>}><Tables/></Suspense>;
}
