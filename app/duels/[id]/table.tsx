"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

type Choice = "CONTINUE" | "FOLD" | "CALL" | "CHECK" | "RAISE";
type Player = {id: string; name: string};
type Room = {
  host: Player; guest: Player | null; seat: "HOST" | "GUEST"; hand: string[]; board: string[];
  betting: null | {actor:string; dealer:string; revision:number; call:number; raiseTo:number|null; last:string; showdown:boolean};
  buyIn:number; stack:number; left:boolean; visibleBank:number; street: number; combination: string | null; decision: Choice | null; opponentReady: boolean;
  result: null | {outcome: string; opponentHand: string[]; opponentDecision: Choice;
    pot: number; hostPayout: number; guestPayout: number};
};

function Cards({title, cards}: {title: string; cards: string[]}) {
  return <div><h2 className="mb-2 text-sm text-white">{title}</h2><div className="flex gap-1.5 sm:gap-3">
    {cards.map(card => <Image key={card} alt={card} width={226} height={314} unoptimized
      src={`/cards/${card.toUpperCase().replace("T","0")}.png`} className={cards.length === 2 ? "h-auto w-[clamp(74px,22vw,136px)] rounded-lg shadow-lg" : "h-auto min-w-0 w-[clamp(48px,16vw,118px)] rounded-lg shadow-lg"} />)}
  </div></div>;
}

export function DuelTable({id}: {id: string}) {
  const router = useRouter();
  const path = "/api/duels/" + encodeURIComponent(id);
  const [room, setRoom] = useState<Room | null>(null);
  const [invite, setInvite] = useState(false);
  const [login, setLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [generation, refresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let stream: EventSource | undefined;
    let sequence = 0;
    async function load() {
      const seq = ++sequence;
      try {
        const res = await fetch(path, {signal: controller.signal, cache:"no-store"});
        if (seq !== sequence || controller.signal.aborted) return;
        if (res.status === 401) { setLogin(true); stream?.close(); return; }
        if (res.status === 404) { setInvite(true); return; }
        if (!res.ok) throw new Error();
        const state: Room = await res.json();
        if (seq !== sequence || controller.signal.aborted) return;
        setRoom(state); setInvite(false); setError("");
        if (state.result || state.left) { stream?.close(); return; }
        if (!stream) {
          stream = new EventSource(path + "/stream");
          stream.onmessage = () => { void load(); };
          stream.onerror = () => setError("Восстанавливаем связь со столом…");
        }
      } catch { if (!controller.signal.aborted) setError("Не удалось загрузить комнату"); }
    }
    void load();
    return () => { controller.abort(); stream?.close(); };
  }, [path, generation]);

  async function post(action: string, decision?: Choice) {
    setBusy(true); setError("");
    try {
      const res = await fetch(path + "/" + action, {method:"POST",
        ...(decision && {headers:{"Content-Type":"application/json"}, body:JSON.stringify({decision, street: room?.street, revision: room?.betting?.revision})})});
      if (res.status === 401) { setLogin(true); return; }
      if (!res.ok) {
        setError(res.status === 400 && action === "join" ? "Для посадки нужно 50 фишек" : res.status === 409 ? "Место занято или решение уже принято" :
          res.status === 404 ? "Комната не найдена" : "Не удалось выполнить действие");
        return;
      }
      router.refresh();
      setRoom(await res.json()); setInvite(false); refresh(v => v + 1);
    } catch { setError("Нет связи с сервером"); }
    finally { setBusy(false); }
  }
  const button = "rounded-lg border border-gold/60 px-4 py-2 text-gold disabled:opacity-50";
  const other = room?.seat === "HOST" ? room.guest : room?.host;
  return <section className="mx-auto max-w-4xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl">Стол дуэли</h1><Link className="text-sm text-gold underline" href="/poker-guide#duel">Правила дуэли</Link></div>
    {login ? <p><Link className="underline" href="/login">Войди в аккаунт</Link> и снова открой приглашение.</p> :
      invite ? <button className={button} disabled={busy} onClick={() => post("join")}>Занять место за 50 фишек</button> :
      !room ? <p>Загружаем стол…</p> : room.left ? <p>Ты вышел из-за стола. <Link className="text-gold underline" href="/duels">К дуэлям</Link></p> : !room.guest ? <>
        {room.buyIn > 0 && <p>Твой стек: {room.stack} фишек</p>}
        <p>Ждём второго игрока. Отправь ему адрес этой комнаты.</p>
        <button className={button} onClick={async () => {
          try { await navigator.clipboard.writeText(location.href); setCopied(true); }
          catch { setError("Скопируй ссылку из адресной строки"); }
        }}>{copied ? "Ссылка скопирована" : "Скопировать приглашение"}</button>
      </> : <>
        {room.buyIn > 0 && <p>Твой стек: {room.stack} · Банк: {room.visibleBank}</p>}
        <p>Соперник · {other?.name}</p>
        {room.betting && <p>Дилер: {room.betting.dealer === room.seat ? "ты" : other?.name} · Последнее действие: {room.betting.last}</p>}
        <div className="space-y-5 rounded-2xl border border-[#44664f] bg-[radial-gradient(ellipse_at_top,#245a40,#103328)] p-3 sm:p-6">
          <div className="space-y-2"><Cards title="Твои карты" cards={room.hand}/>
            <p aria-live="polite" className="font-semibold text-amber-200">{room.combination}</p></div>
          {!room.board.length ? <p>Префлоп</p> : <Cards title={["Флоп","Тёрн","Ривер"][room.board.length - 3]} cards={room.board}/>}
          {room.result && room.result.opponentHand.length > 0 && <Cards title="Карты соперника" cards={room.result.opponentHand}/>}
        </div>
        {room.result ? <div aria-live="polite"><h2 className="font-display text-xl">
          {room.result.outcome === "REFUND" ? "Оба спасовали" : room.result.outcome === "TIE" ? "Ничья" :
            room.result.outcome === room.seat ? "Ты выиграл" : "Победил соперник"}</h2>
          <p>Банк: {room.result.pot}. Выплата тебе: {room.seat === "HOST" ? room.result.hostPayout : room.result.guestPayout}.</p>
          {(!room.betting || room.betting.showdown) && <Link href={`/poker-analysis?duel=${id}`} className="mt-3 inline-block rounded-lg bg-gold px-4 py-2 text-black">Разобрать флоп</Link>}
        </div> : room.betting ? <div aria-live="polite">
          {room.betting.actor !== room.seat ? <p>Ход соперника</p> : <div className="flex flex-wrap gap-2">
            <button className={button} disabled={busy} onClick={()=>post("decision",room.betting!.call ? "CALL":"CHECK")}>
              {room.betting.call ? "Уравнять за " + room.betting.call : "Чек"}</button>
            {room.betting.raiseTo !== null && <button className={button} disabled={busy} onClick={()=>post("decision","RAISE")}>
              {room.betting.call ? "Повысить до " : "Ставка до "}{room.betting.raiseTo}</button>}
            <button className={button} disabled={busy} onClick={()=>post("decision","FOLD")}>Пас</button>
          </div>}
        </div> : room.decision ? <p>Твой ход: {room.decision === "FOLD" ? "пас" : "продолжить"}. Ждём соперника.</p> :
        <div className="space-y-3"><p>{room.opponentReady ? "Соперник уже выбрал ход." : "Выбери ход: продолжить или пас."}</p>
          <div className="flex gap-2"><button className={button} disabled={busy} onClick={() => post("decision","CONTINUE")}>Продолжить · 1 фишка</button>
          <button className={button} disabled={busy} onClick={() => post("decision","FOLD")}>Пас</button></div></div>}
      </>}
    {room && !room.left && (!room.guest || room.result) && <button className={button} disabled={busy} onClick={()=>post("leave")}>Выйти со стола · вернуть {room.stack} фишек</button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
