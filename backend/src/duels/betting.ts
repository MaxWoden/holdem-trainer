import { BadRequestException, ConflictException } from "@nestjs/common";
import { z } from "zod";
import { bestHand } from "../poker/poker.module.js";

const seat = z.enum(["HOST", "GUEST"]);
export const bettingSchema = z.object({
  dealer: seat, actor: seat, boardSize: z.number(), revision: z.number(),
  HOST: z.number(), GUEST: z.number(), acted: z.boolean(), last: z.string(),
  finalPot: z.number(), showdown: z.boolean(),
});
type Betting = z.infer<typeof bettingSchema>;
type Seat = z.infer<typeof seat>;
export const opposite = (s: Seat): Seat => s === "HOST" ? "GUEST" : "HOST";

export function startBetting(dealer: Seat): Betting {
  return {dealer, actor:dealer, boardSize:0, revision:0, HOST:dealer === "HOST" ? 1 : 2,
    GUEST:dealer === "GUEST" ? 1 : 2, acted:false, last:"Блайнды 1 / 2", finalPot:0, showdown:false};
}

type Table = {hostStack:number; guestStack:number; bank:number; cards:string[]};
export function options(b: Betting, room: Table) {
  const own = b[b.actor];
  const other = b[opposite(b.actor)];
  const stack = b.actor === "HOST" ? room.hostStack : room.guestStack;
  const call = other - own;
  return {call, raiseTo: stack > call ? Math.min(own + stack, other + 2) : null};
}

export function play(b: Betting, room: Table, player: Seat, action: unknown, revision: unknown) {
  if (b.actor !== player || b.revision !== revision) throw new ConflictException("Ход уже изменился");
  const other = opposite(player);
  const {call, raiseTo} = options(b,room);
  const stacks = {HOST:room.hostStack, GUEST:room.guestStack};
  let bank = room.bank;
  let outcome: Seat | "TIE" | null = null;
  let put = 0;
  if (action === "FOLD") outcome = other;
  else if (action === "CHECK" && call === 0) put = 0;
  else if (action === "CALL" && call > 0 && call <= stacks[player]) put = call;
  else if (action === "RAISE" && raiseTo !== null) put = raiseTo - b[player];
  else throw new BadRequestException("Этот ход сейчас недоступен");

  const closed = !outcome && b.acted && action !== "RAISE";
  stacks[player] -= put;
  bank += put;
  b[player] += put;
  b.last = ({CHECK:"Чек", CALL:"Колл", FOLD:"Пас", RAISE:"Ставка до"} as Record<string,string>)[String(action)];
  if (action === "RAISE" || action === "CALL") b.last += " " + b[player];
  b.actor = other;
  b.revision++;
  b.acted = true;
  if (closed) {
    if (b.boardSize === 5 || Math.min(stacks.HOST,stacks.GUEST) === 0) {
      b.boardSize = 5;
      b.showdown = true;
      const board = room.cards.slice(4);
      const h = bestHand([...room.cards.slice(0,2), ...board]);
      const g = bestHand([...room.cards.slice(2,4), ...board]);
      outcome = h === g ? "TIE" : h > g ? "HOST" : "GUEST";
    } else {
      b.boardSize = b.boardSize === 0 ? 3 : b.boardSize + 1;
      b.actor = opposite(b.dealer);
      b.acted = false;
      b.HOST = b.GUEST = 0;
    }
  }
  if (outcome) {
    b.finalPot = bank;
    const hostShare = outcome === "TIE" ? bank / 2 : outcome === "HOST" ? bank : 0;
    stacks.HOST += hostShare;
    stacks.GUEST += bank - hostShare;
    bank = 0;
  }
  return {betting:b, bank, outcome, hostStack:stacks.HOST, guestStack:stacks.GUEST};
}
