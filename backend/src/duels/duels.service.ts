import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { randomInt, randomUUID } from "node:crypto";
import { Subject, filter, map, startWith } from "rxjs";
import type { Prisma } from "../generated/prisma/client.js";
import { bestHand, describeHand } from "../poker/poker.module.js";
import { PrismaService } from "../prisma/prisma.service.js";

import { bettingSchema, options, play, startBetting } from "./betting.js";

const BUY_IN = 50;
const player = { select: { id: true, name: true } };
const include = { host: player, guest: player };
type Room = Prisma.DuelGetPayload<{ include: typeof include }>;

function deal() {
  const deck = Array.from("cdhs").flatMap(s => Array.from("23456789TJQKA", r => r + s));
  return Array.from({ length: 9 }, () => deck.splice(randomInt(deck.length), 1)[0]);
}

function settle(cards: string[], host: string, guest: string) {
  if (host === "FOLD") return guest === "FOLD" ? "REFUND" : "GUEST";
  if (guest === "FOLD") return "HOST";
  const board = cards.slice(4);
  const a = bestHand([...cards.slice(0, 2), ...board]);
  const b = bestHand([...cards.slice(2, 4), ...board]);
  return a === b ? "TIE" : a > b ? "HOST" : "GUEST";
}

function view(room: Room, user: string) {
  const host = room.hostId === user;
  const own = host ? room.hostDecision : room.guestDecision;
  const other = host ? room.guestDecision : room.hostDecision;
  const betting = room.betting ? bettingSchema.parse(room.betting) : null;
  const showdown = room.hostDecision === "CONTINUE" && room.guestDecision === "CONTINUE";
  // Earlier single-round duels also revealed all five cards at showdown.
  const board = room.cards.slice(4, 4 + (betting?.boardSize ?? (showdown ? 5 : room.street)));
  const hand = host ? room.cards.slice(0, 2) : room.cards.slice(2, 4);
  const openingPot = 2 + 2 * (room.street - 3);
  const pot = betting ? betting.finalPot : room.guest ? openingPot + Number(own === "CONTINUE") + Number(other === "CONTINUE") : 0;
  return {
    id: room.id, tableId: room.tableId ?? room.id, nextId:room.nextId,
    ready:host ? room.hostReady : room.guestReady, otherReady:host ? room.guestReady : room.hostReady,
    otherLeft:host ? room.guestLeft : room.hostLeft, otherStack:host ? room.guestStack : room.hostStack,
    host: room.host, guest: room.guest, createdAt: room.createdAt,
    seat: host ? "HOST" : "GUEST",
    betting: betting && { ...betting, ...options(betting,room) },
    buyIn: room.buyIn, stack: host ? room.hostStack : room.guestStack,
    left: host ? room.hostLeft : room.guestLeft,
    // Only reveal committed chips once both decisions are public.
    visibleBank: betting ? room.bank : room.outcome ? 0 : room.guest ? openingPot + Number(own === "CONTINUE") : 0,
    hand, board, street: room.street,
    combination: board.length >= 3 ? describeHand(hand, board).label : null,
    decision: own, opponentReady: Boolean(other),
    result: room.outcome ? {
      outcome: room.outcome, pot, opponentDecision: other,
      opponentHand: betting && !betting.showdown ? [] : host ? room.cards.slice(2, 4) : room.cards.slice(0, 2),
      hostPayout: room.outcome === "HOST" ? pot : room.outcome === "GUEST" ? 0 : pot / 2,
      guestPayout: room.outcome === "GUEST" ? pot : room.outcome === "HOST" ? 0 : pot / 2,
    } : null,
  };
}

@Injectable()
export class DuelsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly changes = new Subject<string>();

  private async debit(tx: Prisma.TransactionClient, userId: string) {
    const debit = await tx.wallet.updateMany({
      where: {userId, balanceCents: {gte: BUY_IN}}, data: {balanceCents: {decrement: BUY_IN}},
    });
    if (!debit.count) throw new BadRequestException("Для посадки нужно 50 фишек");
  }

  async create(user: string, key?: string) {
    const id = key ?? randomUUID();
    return this.prisma.$transaction(async tx => {
      const inserted = await tx.duel.createMany({data: {id, hostId: user, buyIn: BUY_IN, hostStack: BUY_IN}, skipDuplicates: true});
      if (inserted.count) await this.debit(tx, user);
      const room = await tx.duel.findUniqueOrThrow({where:{id}, include});
      if (room.hostId !== user) throw new ConflictException();
      return view(room, user);
    });
  }

  active(user: string) {
    return this.prisma.duel.findMany({where: {buyIn: BUY_IN, nextId:null, OR: [
      {hostId: user, hostLeft: false}, {guestId: user, guestLeft: false},
    ]}, orderBy: {createdAt: "desc"}, select: {id:true, tableId:true, host:player, guest:player, outcome:true}});
  }

  private async lock(tx: Prisma.TransactionClient, id: string) {
    await tx.$queryRaw`SELECT id FROM duels WHERE id = ${id}::uuid FOR UPDATE`;
    const room = await tx.duel.findUnique({where:{id}, include});
    if (!room) throw new NotFoundException("Комната не найдена");
    return room;
  }

  async join(id: string, user: string) {
    await this.prisma.$transaction(async tx => {
      const room = await this.lock(tx,id);
      if (user === room.hostId || user === room.guestId) return;
      if (room.guestId || room.hostLeft) throw new ConflictException("Комната закрыта или заполнена");
      if (room.buyIn) await this.debit(tx,user);
      let betting = null;
      if (room.buyIn) {
        const pair = [room.hostId,user].sort();
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${pair.join(":")}))`;
        const previous = await tx.duel.findFirst({where:{startedAt:{not:null},
          OR:[{hostId:room.hostId,guestId:user},{hostId:user,guestId:room.hostId}]},orderBy:{startedAt:"desc"}});
        const previousDealer = previous?.betting && bettingSchema.parse(previous.betting).dealer;
        const lastDealerId = previousDealer === "HOST" ? previous?.hostId : previous?.guestId;
        betting = startBetting(lastDealerId === room.hostId ? "GUEST" : "HOST");
      }
      await tx.duel.update({where:{id}, data: {
        guestId:user, cards:deal(),
        ...(betting && {betting, startedAt:new Date(), hostStack:room.hostStack - betting.HOST, guestStack:BUY_IN - betting.GUEST, bank:3}),
      }});
    });
    this.changes.next(id);
    return this.get(id, user);
  }

  async leave(id: string, user: string) {
    const result = await this.prisma.$transaction(async tx => {
      const room = await this.lock(tx,id);
      const host = user === room.hostId;
      if (!host && user !== room.guestId) throw new NotFoundException();
      if (room.nextId) throw new ConflictException("Следующая раздача уже началась");
      if (host ? room.hostLeft : room.guestLeft) return view(room,user);
      if (room.guestId && !room.outcome) throw new ConflictException("Сначала заверши раздачу");
      const seats = [
        {userId:room.hostId, stack:room.hostStack, left:room.hostLeft},
        {userId:room.guestId, stack:room.guestStack, left:room.guestLeft},
      ];
      for (const seat of seats) {
        if (seat.userId && !seat.left && seat.stack) await tx.wallet.update({
          where:{userId:seat.userId}, data:{balanceCents:{increment:seat.stack}},
        });
      }
      const updated = await tx.duel.update({where:{id},data:{
        hostLeft:true,guestLeft:!!room.guestId,hostStack:0,guestStack:0,hostReady:false,guestReady:false,
      },include});
      return view(updated,user);
    });
    this.changes.next(id);
    return result;
  }

  async rematch(id: string, user: string, topUp: boolean) {
    const result = await this.prisma.$transaction(async tx => {
      const room = await this.lock(tx,id);
      const host = room.hostId === user;
      if (!host && room.guestId !== user) throw new NotFoundException();
      if (room.nextId) return view(room,user);
      if (!room.outcome || !room.betting || !room.guestId || room.hostLeft || room.guestLeft)
        throw new ConflictException("Реванш сейчас недоступен");
      if (topUp) {
        const stack = host ? room.hostStack : room.guestStack;
        if (stack >= 2) return view(room,user);
        const amount = BUY_IN - stack;
        const paid = await tx.wallet.updateMany({where:{userId:user,balanceCents:{gte:amount}},data:{balanceCents:{decrement:amount}}});
        if (!paid.count) throw new BadRequestException("Недостаточно фишек в кошельке");
        return view(await tx.duel.update({where:{id},data:host ? {hostStack:BUY_IN} : {guestStack:BUY_IN},include}),user);
      }
      if ((host ? room.hostStack : room.guestStack) < 2) throw new ConflictException("Пополни стек для блайндов");
      if (!(host ? room.guestReady : room.hostReady)) {
        return view(await tx.duel.update({where:{id},data:host ? {hostReady:true} : {guestReady:true},include}),user);
      }
      const dealer = bettingSchema.parse(room.betting).dealer === "HOST" ? "GUEST" : "HOST";
      const betting = startBetting(dealer);
      const next = await tx.duel.create({data:{tableId:room.tableId ?? id,hostId:room.hostId,guestId:room.guestId,
        buyIn:room.buyIn,hostStack:room.hostStack-betting.HOST,guestStack:room.guestStack-betting.GUEST,
        cards:deal(),startedAt:new Date(),betting,bank:3}});
      return view(await tx.duel.update({where:{id},data:{nextId:next.id,hostReady:true,guestReady:true,hostStack:0,guestStack:0},include}),user);
    });
    this.changes.next(id);
    return result;
  }

  async get(id: string, user: string) {
    let room = await this.prisma.duel.findFirst({where: {id, OR: [{hostId: user}, {guestId: user}]}, include});
    if (!room) throw new NotFoundException("Комната не найдена");
    if (room.nextId) {
      room = await this.prisma.duel.findFirstOrThrow({where:{tableId:room.tableId ?? id,nextId:null},include});
    }
    if (room.guestId && !room.cards.length) {
      // Rooms filled before cards were introduced also receive exactly one deal.
      await this.prisma.duel.updateMany({where: {id, cards: {isEmpty: true}}, data: {cards: deal()}});
      room = await this.prisma.duel.findUniqueOrThrow({where: {id}, include});
    }
    return view(room, user);
  }

  async decide(id: string, user: string, choice: unknown, street: unknown = 3, revision?: unknown, amount?: unknown) {
    const result = await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM duels WHERE id = ${id}::uuid FOR UPDATE`;
      const room = await tx.duel.findUnique({where: {id}, include});
      if (!room || (room.hostId !== user && room.guestId !== user)) throw new NotFoundException();
      if (!room.guestId) throw new ConflictException("Ждём соперника");
      if (room.betting) {
        if (room.outcome) throw new ConflictException("Раздача завершена");
        const data = play(bettingSchema.parse(room.betting),room,room.hostId === user ? "HOST" : "GUEST",choice,revision,amount);
        return view(await tx.duel.update({where:{id},data,include}),user);
      }
    if (![3, 4, 5].some(value => value === street)) throw new BadRequestException("Некорректная улица");
    if (choice !== "CONTINUE" && choice !== "FOLD") throw new BadRequestException("Выбери CONTINUE или FOLD");
      if (room.street !== street) throw new ConflictException("Эта улица уже завершена");
      const field = room.hostId === user ? "hostDecision" : "guestDecision";
      if (room[field] === choice) return view(room, user);
      if (room[field]) throw new ConflictException("Решение уже принято");
      const cards = room.cards.length ? room.cards : deal();
      const host = field === "hostDecision" ? choice : room.hostDecision;
      const guest = field === "guestDecision" ? choice : room.guestDecision;
      const paid = room.buyIn > 0;
      const stake = paid && choice === "CONTINUE" ? 1 : 0;
      let hostStack = room.hostStack - (field === "hostDecision" ? stake : 0);
      let guestStack = room.guestStack - (field === "guestDecision" ? stake : 0);
      let bank = room.bank + stake;
      if (host === "CONTINUE" && guest === "CONTINUE" && room.street < 5) {
        const next = await tx.duel.update({where: {id}, data: {
          cards, hostStack, guestStack, bank, street: room.street + 1, hostDecision: null, guestDecision: null,
        }, include});
        return view(next, user);
      }
      const outcome = host && guest ? settle(cards, host, guest) : null;
      if (outcome && paid) {
        const hostShare = outcome === "HOST" ? bank : outcome === "GUEST" ? 0 : bank / 2;
        hostStack += hostShare;
        guestStack += bank - hostShare;
        bank = 0;
      }
      const updated = await tx.duel.update({where: {id}, data: {cards, hostStack, guestStack, bank, [field]: choice, outcome}, include});
      return view(updated, user);
    });
    this.changes.next(id);
    return result;
  }

  async events(id: string, user: string) {
    await this.get(id, user);
    return this.changes.pipe(filter(roomId => roomId === id), startWith(id), map(() => ({data: "refresh"})));
  }
}