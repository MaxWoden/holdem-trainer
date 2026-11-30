import { Get, Req, UseGuards, Param, NotFoundException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { BadRequestException, Body, Controller, HttpCode, Injectable, Module, Post } from "@nestjs/common";
import { z } from "zod";

const ranks = "23456789TJQKA";
const suits = "cdhs";
const deck = Array.from(suits, suit => Array.from(ranks, rank => rank + suit)).flat();
const card = z.string().regex(/^[2-9TJQKA][cdhs]$/);
const hand = z.tuple([card, card]);
const deal = z.strictObject({ player1: hand, player2: hand, flop: z.tuple([card, card, card]), turn: card.optional(), river: card.optional() });

// Base 15 preserves category and kicker ordering in a single integer.
function score(category: number, kickers: number[]) {
  let value = category;
  for (let i = 0; i < 5; i++) value = value * 15 + (kickers[i] ?? 0);
  return value;
}

function straightHigh(values: number[]) {
  const unique = new Set(values);
  if (unique.has(14)) unique.add(1);
  let run = 0;
  for (let rank = 14; rank >= 1; rank--) {
    run = unique.has(rank) ? run + 1 : 0;
    if (run === 5) return rank + 4;
  }
  return 0;
}

export function bestHand(cards: string[]) {
  const rankOf = (c: string) => ranks.indexOf(c[0]) + 2;
  const values = cards.map(rankOf).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  const groups = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || b - a);
  const [first, second] = groups;
  const flushSuit = Array.from(suits).find(s => cards.filter(c => c[1] === s).length >= 5);
  const flush = cards.filter(c => c[1] === flushSuit).map(rankOf).sort((a,b) => b-a);
  const straightFlush = straightHigh(flush);
  if (straightFlush) return score(8, [straightFlush]);
  if (counts.get(first) === 4) return score(7, [first, values.find(v => v !== first)!]);
  if (counts.get(first) === 3 && counts.get(second)! >= 2) return score(6, [first, second]);
  if (flush.length) return score(5, flush);
  const straight = straightHigh(values);
  if (straight) return score(4, [straight]);
  if (counts.get(first) === 3) return score(3, [first, ...groups.slice(1, 3)]);
  if (counts.get(second) === 2) return score(2, [first, second, values.find(v => v !== first && v !== second)!]);
  if (counts.get(first) === 2) return score(1, groups.slice(0, 4));
  return score(0, values);
}

const rankNames = ["двойка", "тройка", "четвёрка", "пятёрка", "шестёрка", "семёрка", "восьмёрка", "девятка", "десятка", "валет", "дама", "король", "туз"];
const pairNames = ["двоек", "троек", "четвёрок", "пятёрок", "шестёрок", "семёрок", "восьмёрок", "девяток", "десяток", "валетов", "дам", "королей", "тузов"];
const highNames = ["двойки", "тройки", "четвёрки", "пятёрки", "шестёрки", "семёрки", "восьмёрки", "девятки", "десятки", "валета", "дамы", "короля", "туза"];

export function describeHand(hole: string[], board: string[]) {
  const available = [...hole, ...board];
  const strength = bestHand(available);
  let cards = available;
  // Try removing hole cards first so a shared winning board is displayed consistently.
  for (const card of available) {
    if (cards.length === 5) break;
    const candidate = cards.filter(value => value !== card);
    if (bestHand(candidate) === strength) cards = candidate;
  }

  // Unpack the same base-15 comparison key used for showdown and odds.
  let category = strength;
  const comparisonRanks: number[] = [];
  for (let i = 0; i < 5; i++) {
    const rank = category % 15;
    if (rank) comparisonRanks.unshift(rank);
    category = Math.floor(category / 15);
  }
  const [first, second] = comparisonRanks.map(rank => rank - 2);
  const labels = [
    "Старшая карта — " + rankNames[first],
    "Пара " + pairNames[first],
    "Две пары — " + ranks[first] + " и " + ranks[second],
    "Тройка " + pairNames[first],
    "Стрит до " + highNames[first],
    "Флеш до " + highNames[first],
    "Фулл-хаус — тройка " + pairNames[first] + " и пара " + pairNames[second],
    "Каре " + pairNames[first],
    first === 12 ? "Роял-флеш" : "Стрит-флеш до " + highNames[first],
  ];
  return { label: labels[category], cards, comparisonRanks };
}

@Injectable()
export class PokerService {
  odds(body: unknown) {
    const input = deal.safeParse(body);
    if (!input.success) throw new BadRequestException("Ожидаются две руки по две карты и флоп из трёх карт");
    const { player1, player2, flop } = input.data;
    const { turn, river } = input.data;
    if (river && !turn) throw new BadRequestException("Перед ривером нужен тёрн");
    const board = [...flop];
    if (turn) board.push(turn);
    if (river) board.push(river);
    const known = new Set([...player1, ...player2, ...board]);
    if (known.size !== 4 + board.length) throw new BadRequestException("Карты повторяются");
    const remaining = deck.filter(c => !known.has(c));
    const counts = { player1Wins: 0, player2Wins: 0, ties: 0 };
    function compare(finalBoard: string[]) {
      const a = bestHand([...player1, ...finalBoard]);
      const b = bestHand([...player2, ...finalBoard]);
      if (a > b) counts.player1Wins++;
      else if (b > a) counts.player2Wins++;
      else counts.ties++;
    }
    if (river) {
      compare(board);
    } else if (turn) {
      for (const last of remaining) compare([...board, last]);
    } else {
      for (let i = 0; i < remaining.length; i++) {
        for (let j = i + 1; j < remaining.length; j++) {
          compare([...board, remaining[i], remaining[j]]);
        }
      }
    }
    const total = counts.player1Wins + counts.player2Wins + counts.ties;
    const hands = { player1: describeHand(player1, board), player2: describeHand(player2, board) };
    return { total, counts, hands, probabilities: {
      player1Win: counts.player1Wins / total, player2Win: counts.player2Wins / total, tie: counts.ties / total,
    } };
  }
}

@Controller("poker")
class PokerController {
  constructor(private readonly poker: PokerService, private readonly prisma: PrismaService) {}

  @UseGuards(JwtAuthGuard)
  @Post("history")
  save(@Body() body: unknown, @Req() req: { user: { userId: string } }) {
    const { counts } = this.poker.odds(body);
    const { player1, player2, flop, turn, river } = deal.parse(body);
    const board = [...flop];
    if (turn) board.push(turn);
    if (river) board.push(river);
    return this.prisma.pokerAnalysis.create({
      data: { player1, player2, flop: board, ...counts, userId: req.user.userId },
      select: { id: true },
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get("history")
  history(@Req() req: { user: { userId: string } }) {
    return this.prisma.pokerAnalysis.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: "desc" },
      omit: { userId: true },
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get("history/:id")
  async detail(@Param("id") id: string, @Req() req: { user: { userId: string } }) {
    if (!z.uuid().safeParse(id).success) throw new NotFoundException();
    const row = await this.prisma.pokerAnalysis.findFirst({
      where: { id, userId: req.user.userId },
      omit: { userId: true },
    });
    if (!row) throw new NotFoundException();
    const review = row.duelId && row.player1.length && row.player2.length
      ? await this.findFinishedDuel(row.duelId, req.user.userId)
      : null;
    return { ...row, runout: row.duelId ? review?.runout ?? [] : undefined, hands: {
      player1: row.player1.length ? describeHand(row.player1, row.flop) : null,
      player2: row.player2.length ? describeHand(row.player2, row.flop) : null,
    } };
  }

  private async findFinishedDuel(id: string, userId: string, allowHidden = false) {
    if (!z.uuid().safeParse(id).success) throw new NotFoundException();
    const room = await this.prisma.duel.findFirst({
      where: { id, OR: [{ hostId: userId }, { guestId: userId }], outcome: { not: null } },
      select: { cards: true, outcome: true, hostId: true, betting: true, street: true, hostDecision: true, guestDecision: true },
    });
    if (!room?.outcome) return null;
    const state = room.betting ? z.object({showdown:z.boolean(),boardSize:z.number()}).parse(room.betting) : null;
    const hidden = state && !state.showdown;
    if (state && (state.boardSize < 3 || (hidden && !allowHidden))) return null;
    const legacyShowdown = room.hostDecision === "CONTINUE" && room.guestDecision === "CONTINUE";
    const boardSize = state?.boardSize ?? (legacyShowdown ? 5 : room.street);
    const host = room.hostId === userId;
    return { player1: hidden && !host ? [] : room.cards.slice(0,2), player2: hidden && host ? [] : room.cards.slice(2,4),
      flop: room.cards.slice(4, 7), runout: room.cards.slice(7, 4 + boardSize), duelOutcome: room.outcome, yourPlayer: room.hostId === userId ? 1 : 2 };
  }

  @UseGuards(JwtAuthGuard)
  @Get("duels/:id/review")
  async review(@Param("id") id: string, @Req() req: { user: { userId: string } }) {
    const review = await this.findFinishedDuel(id, req.user.userId);
    if (!review) throw new NotFoundException();
    return review;
  }

  @UseGuards(JwtAuthGuard)
  @Post("duels/:id/review")
  async saveReview(@Param("id") id: string, @Req() req: { user: { userId: string } }) {
    const userId = req.user.userId;
    const review = await this.findFinishedDuel(id, userId, true);
    if (!review) throw new NotFoundException();
    const { player1, player2, flop, duelOutcome } = review;
    const counts = player1.length && player2.length ? this.poker.odds({ player1, player2, flop }).counts :
      {player1Wins:0,player2Wins:0,ties:0};
    await this.prisma.pokerAnalysis.createMany({data:{duelId:id,player1,player2,flop,duelOutcome,userId,...counts},skipDuplicates:true});
    return this.prisma.pokerAnalysis.findUniqueOrThrow({
      where:{userId_duelId:{userId,duelId:id}}, select:{id:true},
    });
  }

  @Post("odds")
  @HttpCode(200)
  odds(@Body() body: unknown) {
    return this.poker.odds(body);
  }
}

@Module({ imports: [PrismaModule], controllers: [PokerController], providers: [PokerService] })
export class PokerModule {}
