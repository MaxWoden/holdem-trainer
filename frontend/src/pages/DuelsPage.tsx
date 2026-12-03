import { Link, useNavigate } from "react-router-dom";
import { authenticatedRequest } from "../session";
import { buttonClass } from "@/components/ui/button";
import { useState, useEffect, useRef } from "react";
export default function DuelsPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = useRef("");
  const [rooms,setRooms] = useState<{id:string;tableId:string|null;host:{name:string};guest:{name:string}|null}[]>([]);
  useEffect(() => {
    let active = true;
    authenticatedRequest("/duels").then(async res => {
      if (res.status === 401) return;
      if (!res.ok) throw new Error();
      const list = await res.json();
      if (active) setRooms(list);
    }).catch(() => { if (active) setError("Не удалось загрузить твои столы"); });
    return () => { active = false; };
  }, []);
  async function create() {
    setBusy(true);
    setError("");
    try {
      key.current ||= crypto.randomUUID();
      const res = await authenticatedRequest("/duels", "POST", undefined, {headers:{"Idempotency-Key":key.current}});
      if (res.status === 401) { navigate("/login"); return; }
      if (res.status === 400) {setError("Для посадки нужно 50 фишек"); return;}
      if (!res.ok) throw new Error();
      window.dispatchEvent(new Event("wallet-change"));
      navigate("/duels/" + (await res.json()).id);
    } catch { setError("Не удалось создать комнату"); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-xl space-y-5">
    <h1 className="font-display text-3xl">Покерная дуэль</h1>
    <p>Пригласи второго игрока по ссылке. Блайнды — 1 и 2 фишки. На префлопе первым ходит дилер, после флопа — соперник.</p>
    <p>Посадка за стол переводит 50 фишек из кошелька в твой стек. При выходе остаток возвращается в кошелёк.</p>
    <button disabled={busy} onClick={create} className={buttonClass()}>Создать стол за 50 фишек</button>
    {rooms.length > 0 && <div><h2 className="font-semibold">Твои столы</h2>{rooms.map(r=><Link key={r.id} className="block wrap-anywhere py-2 text-gold underline" to={`/duels/${r.tableId ?? r.id}`}>{r.host.name} · {r.guest?.name ?? "Ожидание соперника"}</Link>)}</div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
