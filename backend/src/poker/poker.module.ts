import { Get, Req, UseGuards } from "@nestjs/common";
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
const deal = z.strictObject({ player1: hand, player2: hand, flop: z.tuple([card, card, card]) });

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

function bestHand(cards: string[]) {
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

@Injectable()
export class PokerService {
  odds(body: unknown) {
    const input = deal.safeParse(body);
    if (!input.success) throw new BadRequestException("Ожидаются две руки по две карты и флоп из трёх карт");
    const { player1, player2, flop } = input.data;
    const known = new Set([...player1, ...player2, ...flop]);
    if (known.size !== 7) throw new BadRequestException("Карты повторяются");
    const remaining = deck.filter(c => !known.has(c));
    const counts = { player1Wins: 0, player2Wins: 0, ties: 0 };
    for (let i = 0; i < remaining.length; i++) {
      for (let j = i + 1; j < remaining.length; j++) {
        const board = [...flop, remaining[i], remaining[j]];
        const a = bestHand([...player1, ...board]);
        const b = bestHand([...player2, ...board]);
        if (a > b) counts.player1Wins++;
        else if (b > a) counts.player2Wins++;
        else counts.ties++;
      }
    }
    const total = counts.player1Wins + counts.player2Wins + counts.ties;
    return { total, counts, probabilities: {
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
    const cards = deal.parse(body);
    return this.prisma.pokerAnalysis.create({
      data: { ...cards, ...counts, userId: req.user.userId },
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

  @Post("odds")
  @HttpCode(200)
  odds(@Body() body: unknown) {
    return this.poker.odds(body);
  }
}

@Module({ imports: [PrismaModule], controllers: [PokerController], providers: [PokerService] })
export class PokerModule {}
