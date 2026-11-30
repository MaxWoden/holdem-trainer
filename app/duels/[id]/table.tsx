"use client";
import { buttonClass } from "@/components/ui/button";
import "./duel.css";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

type Choice = "CONTINUE" | "FOLD" | "CALL" | "CHECK" | "RAISE";
type Player = {id: string; name: string};
type Room = {
  id:string; nextId:string|null; ready:boolean; otherReady:boolean; otherLeft:boolean; otherStack:number;
  host: Player; guest: Player | null; seat: "HOST" | "GUEST"; hand: string[]; board: string[];
  betting: null | {actor:string; dealer:string; revision:number; call:number; raiseTo:number|null; maxTo:number; halfPotTo:number; potTo:number; HOST:number; GUEST:number; last:string; showdown:boolean};
  buyIn:number; stack:number; left:boolean; visibleBank:number; street: number; combination: string | null; decision: Choice | null; opponentReady: boolean;
  result: null | {outcome: string; opponentHand: string[]; opponentDecision: Choice;
    pot: number; hostPayout: number; guestPayout: number};
};

function RaiseControls({betting, busy, submit}: {
  betting: NonNullable<Room["betting"]>; busy:boolean; submit:(amount:number)=>void;
}) {
  const minimum = betting.raiseTo!;
  const [value, setValue] = useState(String(minimum));
  const amount = Number(value);
  const valid = Number.isSafeInteger(amount) && amount >= minimum && amount <= betting.maxTo;
  return <fieldset disabled={busy} className="duel-raise">
    <label htmlFor="raise-total">Ставка за улицу</label>
    <input id="raise-total" type="number" min={minimum} max={betting.maxTo} step={1} value={value}
      onChange={event => setValue(event.target.value)} />
    <div className="duel-presets">
      {([["½ банка", betting.halfPotTo], ["Банк", betting.potTo], ["Олл-ин", betting.maxTo]] as const).map(([label, size]) =>
        <button key={label} onClick={() => setValue(String(size))}>{label}</button>)}
    </div>
    <button disabled={!valid || busy} className={buttonClass()} onClick={() => submit(amount)}>
      {Math.max(betting.HOST, betting.GUEST) ? "Повысить до" : "Поставить"} {valid ? amount : "…"}
    </button>
    {!valid && <p className="text-sm text-loss">Введи целое число от {minimum} до {betting.maxTo}.</p>}
  </fieldset>;
}

function Cards({cards, slots = cards.length}: {cards: string[]; slots?: number}) {
  return <div className="duel-cards">
    {cards.map(card => <Image key={card} alt={card} width={226} height={314} unoptimized
      src={`/cards/${card.toUpperCase().replace("T","0")}.png`} />)}
    {Array.from({length: slots - cards.length}, (_, i) => <span key={i} aria-hidden="true" className="duel-slot" />)}
  </div>;
}

export function DuelTable({id}: {id: string}) {
  const invited = useSearchParams().get("invited") === "1";
  const router = useRouter();
  const path = "/api/duels/" + encodeURIComponent(id);
  const [room, setRoom] = useState<Room | null>(null);
  const [invite, setInvite] = useState(false);
  const [login, setLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState<{round:string;record:string}|null>(null);
  const [generation, refresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let stream: EventSource | undefined;
    let sequence = 0;
    let subscribed = "";
    async function load() {
      const seq = ++sequence;
      try {
        const res = await fetch(path, {signal: controller.signal, cache:"no-store"});
        if (seq !== sequence || controller.signal.aborted) return;
        if (res.status === 401) { setLogin(true); stream?.close(); return; }
        if (res.status === 404) { setLogin(false); setRoom(null); setInvite(true); return; }
        if (!res.ok) throw new Error();
        const state: Room = await res.json();
        if (seq !== sequence || controller.signal.aborted) return;
        setRoom(state); setLogin(false); setInvite(false); setError("");
        if (state.left || state.otherLeft) { stream?.close(); return; }
        if (!stream || subscribed !== state.id) {
          stream?.close();
          subscribed = state.id;
          stream = new EventSource("/api/duels/" + state.id + "/stream");
          stream.onmessage = () => { void load(); };
          stream.onerror = () => setError("Восстанавливаем связь со столом…");
        }
      } catch { if (!controller.signal.aborted) setError("Не удалось загрузить комнату"); }
    }
    void load();
    return () => { controller.abort(); stream?.close(); };
  }, [path, generation]);

  async function post(action: string, decision?: Choice, amount?: number) {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/duels/" + (room?.id ?? id) + "/" + action, {method:"POST",
        ...(decision && {headers:{"Content-Type":"application/json"}, body:JSON.stringify({decision, amount, street: room?.street, revision: room?.betting?.revision})})});
      if (res.status === 401) { setLogin(true); return; }
      if (!res.ok) {
        if (action === "top-up" && res.status === 400) { setError("Недостаточно фишек в кошельке"); return; }
        setError(res.status === 400 && action === "join" ? "Для посадки нужно 50 фишек" : res.status === 409 ? "Место занято или решение уже принято" :
          res.status === 404 ? "Комната не найдена" : "Не удалось выполнить действие");
        return;
      }
      if (action === "save" && room) {
        setSaved({round:room.id,record:(await res.json()).id});
        return;
      }
      router.refresh();
      setRoom(await res.json()); setInvite(false); refresh(v => v + 1);
    } catch { setError("Нет связи с сервером"); }
    finally { setBusy(false); }
  }
  const button = buttonClass({variant:"outline"});
  const other = room?.seat === "HOST" ? room.guest : room?.host;
  return <section className="mx-auto max-w-4xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl">Стол дуэли</h1><Link className={buttonClass({variant:"ghost",size:"sm"})} href="/poker-guide#duel">Правила дуэли</Link></div>
    {login ? <div className="space-y-3 rounded-card border border-line bg-surface p-6"><h2 className="text-xl font-semibold">Приглашение на дуэль</h2><p>Войди или создай аккаунт, чтобы занять место за 50 фишек.</p>
      <div className="flex flex-wrap gap-3"><Link className={button} href={`/login?invite=${id}`}>Войти</Link><Link className={button} href={`/register?invite=${id}`}>Зарегистрироваться</Link></div></div> :
      invite ? <button className={button} disabled={busy} onClick={() => post("join")}>Занять место за 50 фишек</button> :
      !room ? <p>Загружаем стол…</p> : room.left ? <p>Стол закрыт. Остатки стеков возвращены в кошельки. <Link className="text-gold underline" href="/duels">К дуэлям</Link></p> : !room.guest ? <div className="space-y-5 rounded-3xl border border-[#55785d] bg-[radial-gradient(ellipse_at_top,#245a40,#103328)] p-5 sm:p-8">
        <div><h2 className="font-display text-xl">Ожидание соперника</h2>
        <p className="mt-2">Место 1 · {room.host.name} · стек {room.stack}</p><p className="text-emerald-100">Место 2 · свободно</p></div>
        {invited && <p>Ты открыл приглашение под аккаунтом создателя. Для второго места нужен другой аккаунт. <Link className="text-gold underline" href={`/login?invite=${id}`}>Войти другим игроком</Link></p>}
        <div className="flex flex-wrap gap-3">
          <button className={buttonClass()} onClick={async () => {
            const link = new URL("/duels/"+id,location.origin); link.searchParams.set("invited","1");
            try { await navigator.clipboard.writeText(link.href); setCopied(true); }
            catch { setError("Скопируй адрес комнаты из адресной строки"); }
          }}>{copied ? "Ссылка скопирована" : "Скопировать приглашение"}</button>
          <button className={buttonClass({variant:"ghost"})} disabled={busy} onClick={()=>post("leave")}>Закрыть стол · вернуть {room.stack} фишек</button>
        </div></div> : <>
        <div className="duel-felt">
          <div className="duel-seat">
            <div className="min-w-0"><p className="duel-caption">Соперник</p>
              <h2 className="truncate text-lg font-bold">{other?.name}</h2>
              <p className="duel-stack">Стек <b>{room.otherStack}</b>{room.betting && <> · На улице {room.seat === "HOST" ? room.betting.GUEST : room.betting.HOST}</>}</p>
            </div>
            {room.result?.opponentHand.length ? <Cards cards={room.result.opponentHand}/> :
              <div aria-label="Две закрытые карты" className="duel-backs"><span>♠</span><span>♠</span></div>}
          </div>
          <div className="duel-board">
            <h2 className="duel-caption">{["Флоп","Тёрн","Ривер"][room.board.length - 3] ?? "Префлоп"}</h2>
            <p className="duel-pot">Банк <strong>{room.result?.pot ?? room.visibleBank}</strong></p>
            <Cards cards={room.board} slots={5}/>
            {room.betting && <p className="duel-stack">Дилер · {room.betting.dealer === room.seat ? "ты" : other?.name}　·　Последний ход · {room.betting.last}</p>}
          </div>
          <div className="duel-seat">
            <div className="min-w-0"><h2 className="duel-caption">Твои карты</h2>
              <p className="font-semibold text-amber-200">{room.combination ?? (room.hand[0]?.[0] === room.hand[1]?.[0] ? "Карманная пара" : room.hand[0]?.[1] === room.hand[1]?.[1] ? "Одномастная рука" : "Разномастная рука")}</p>
              <p className="duel-stack">Стек <b>{room.stack}</b>{room.betting && <> · На улице {room.betting[room.seat]}</>}</p>
            </div>
            <Cards cards={room.hand}/>
          </div>
        </div>
        {room.result ? <div className="duel-actions" aria-live="polite"><h2 className="font-display text-xl">
          {room.result.outcome === "REFUND" ? "Оба спасовали" : room.result.outcome === "TIE" ? "Ничья" :
            room.result.outcome === room.seat ? "Ты выиграл" : "Победил соперник"}</h2>
          <p>Банк: {room.result.pot}. Выплата тебе: {room.seat === "HOST" ? room.result.hostPayout : room.result.guestPayout}.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {room.board.length >= 3 && (saved?.round === room.id ?
              <Link className="text-gold underline" href={`/history/${saved.record}`}>Флоп сохранён · Открыть в истории</Link> :
              <button className={button} disabled={busy} onClick={()=>post("save")}>Сохранить флоп</button>)}
            {room.betting && !room.otherLeft && (room.stack < 2 ?
              <button className={button} disabled={busy} onClick={()=>post("top-up")}>Пополнить из кошелька на {50-room.stack}</button> :
              <button className={button} disabled={busy || room.ready} onClick={()=>post("ready")}>{room.ready ? "Ждём согласия соперника" : "Следующая раздача"}</button>)}
          </div>
          {room.otherLeft ? <p>Соперник вышел со стола.</p> : room.otherReady && <p>{other?.name} готов сыграть ещё.</p>}
        </div> : room.betting ? <div className="duel-actions" aria-live="polite">
          {room.betting.actor !== room.seat ? <p>Ход соперника</p> : <div className="duel-controls"><h2 className="col-span-full font-display text-lg">Твой ход</h2>
            <button className={button} disabled={busy} onClick={()=>post("decision",room.betting!.call ? "CALL":"CHECK")}>
              {room.betting.call ? (room.betting.call === room.stack ? "Олл-ин · уравнять за " : "Уравнять за ") + room.betting.call : "Чек"}</button>
            <button className={buttonClass({variant:"ghost"})} disabled={busy} onClick={()=>post("decision","FOLD")}>Пас</button>
            {room.betting.raiseTo !== null && <RaiseControls key={room.betting.revision} betting={room.betting} busy={busy}
              submit={amount=>post("decision","RAISE",amount)} />}
          </div>}
        </div> : room.decision ? <p>Твой ход: {room.decision === "FOLD" ? "пас" : "продолжить"}. Ждём соперника.</p> :
        <div className="space-y-3"><p>{room.opponentReady ? "Соперник уже выбрал ход." : "Выбери ход: продолжить или пас."}</p>
          <div className="flex gap-2"><button className={button} disabled={busy} onClick={() => post("decision","CONTINUE")}>Продолжить · 1 фишка</button>
          <button className={button} disabled={busy} onClick={() => post("decision","FOLD")}>Пас</button></div></div>}
      </>}
    {room && !room.left && room.result && <button className={buttonClass({variant:"ghost"})} disabled={busy} onClick={()=>post("leave")}>Выйти со стола · вернуть {room.stack} фишек</button>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
