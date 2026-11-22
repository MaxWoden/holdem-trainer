import { Injectable, type MessageEvent } from "@nestjs/common";
import { interval, map, merge, Subject, timer } from "rxjs";
import { gameOutcomeSchema } from "../games/rules/game-round.js";
import { getSlotVariant } from "../games/rules/slot-variants.js";
import { PrismaService } from "../prisma/prisma.service.js";

const MOSCOW_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const titles = {
  "coin-flip": "Орёл и решка",
  dice: "Кости",
  roulette: "Европейская рулетка",
};

function moscowDay(now: number) {
  const start = Math.floor((now + MOSCOW_OFFSET_MS) / DAY_MS) * DAY_MS - MOSCOW_OFFSET_MS;
  return { start, end: start + DAY_MS };
}

function gameTitle(result: unknown): string {
  const outcome = gameOutcomeSchema.safeParse(result);
  if (!outcome.success) return "Ставка";
  if (outcome.data.game === "slots") {
    const variant = getSlotVariant(outcome.data.variantId);
    return variant ? 'Слоты «' + variant.name + '»' : "Слоты";
  }
  return titles[outcome.data.game];
}

@Injectable()
export class WinsService {
  private readonly wins = new Subject<MessageEvent>();

  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const { start, end } = moscowDay(Date.now());
    const bets = await this.prisma.bet.findMany({
      where: { payoutCents: { gt: 0 }, createdAt: { gte: new Date(start), lt: new Date(end) } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 20,
      select: {
        id: true,
        payoutCents: true,
        gameResult: true,
        user: { select: { name: true } },
      },
    });

    return bets.map(bet => ({
      betId: bet.id,
      userName: bet.user.name,
      gameTitle: gameTitle(bet.gameResult),
      payoutCents: bet.payoutCents,
    }));
  }

  notifyCommittedWin(bet: { id: string; payoutCents: number; createdAt: Date }) {
    const { start, end } = moscowDay(Date.now());
    const createdAt = bet.createdAt.getTime();
    if (bet.payoutCents > 0 && createdAt >= start && createdAt < end) {
      this.wins.next({ type: "win", data: { betId: bet.id } });
    }
  }

  events() {
    const { end } = moscowDay(Date.now());
    return merge(
      this.wins,
      interval(25_000).pipe(map(() => ({ type: "heartbeat", data: {} }))),
      timer(new Date(end), DAY_MS).pipe(map(() => ({ type: "day-changed", data: {} }))),
    );
  }
}
