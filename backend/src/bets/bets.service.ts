import { createHash } from "node:crypto";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { WalletsService } from "../wallets/wallets.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { prepareRound } from "../games/round-resolver.js";
import { gameOutcomeSchema, type PlayRequest, type PlayResponse } from "../games/rules/game-round.js";
import { WinsService } from "../wins/wins.service.js";

const MAX_POSTGRES_INT = 2_147_483_647;

@Injectable()
export class BetsService {
  constructor(
    private readonly walletsService: WalletsService,
    private readonly prisma: PrismaService,
    private readonly winsService: WinsService,
  ) {}

  async canPlaceBet(userId: string, amountCents: number): Promise<boolean> {
    const wallet = await this.walletsService.findByUserId(userId);
    return wallet.balanceCents >= amountCents;
  }

  async placeBet(userId: string, amountCents: number, idempotencyKey: string) {
    const { bet } = await this.settle(userId, amountCents, idempotencyKey);
    const { id, createdAt } = bet;
    return { id, userId, amountCents, createdAt, idempotencyKey };
  }

  async play(userId: string, input: PlayRequest, idempotencyKey: string): Promise<PlayResponse> {
    const round = prepareRound(input);
    const requestHash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
    const { bet, balanceCents, created } = await this.settle(userId, round.amountCents, idempotencyKey, {
      requestHash,
      roll: round.roll,
    });

    if (created) this.winsService.notifyCommittedWin(bet);

    const outcome = gameOutcomeSchema.safeParse(bet.gameResult);
    if (!outcome.success || balanceCents === null) {
      throw new InternalServerErrorException("Не удалось прочитать сохранённый раунд");
    }

    return {
      betId: bet.id,
      amountCents: bet.amountCents,
      payoutCents: bet.payoutCents,
      balanceCents,
      outcome: outcome.data,
    };
  }

  private settle(
    userId: string,
    amountCents: number,
    idempotencyKey: string,
    round?: { requestHash: string; roll: ReturnType<typeof prepareRound>["roll"] },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const [wallet] = await tx.$queryRaw<
        { id: string; balanceCents: number }[]
      >`
        SELECT "id", "balanceCents"
        FROM "wallets"
        WHERE "userId" = ${userId}::uuid
        FOR UPDATE
      `;

      const existingBet = await tx.bet.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
        include: { walletEntry: { select: { balanceAfterCents: true } } },
      });

      if (existingBet) {
        if (
          existingBet.amountCents !== amountCents ||
          existingBet.gameRequestHash !== (round?.requestHash ?? null)
        ) {
          throw new ConflictException(
            !round && existingBet.gameRequestHash === null
              ? "Этот ключ уже использован для другой суммы"
              : "Этот ключ уже использован для другой ставки",
          );
        }
        return {
          bet: existingBet,
          created: false,
          balanceCents: existingBet.walletEntry?.balanceAfterCents ?? null,
        };
      }

      if (!wallet) throw new NotFoundException("Кошелёк не найден");
      if (amountCents > wallet.balanceCents) {
        throw new BadRequestException("Недостаточный баланс");
      }

      const result = round?.roll();
      const payoutCents = result?.payoutCents ?? 0;
      const balanceCents = wallet.balanceCents - amountCents + payoutCents;
      if (balanceCents > MAX_POSTGRES_INT) {
        throw new BadRequestException("Превышен максимальный баланс");
      }

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceCents },
      });
      const bet = await tx.bet.create({
        data: {
          userId,
          amountCents,
          idempotencyKey,
          payoutCents,
          gameRequestHash: round?.requestHash,
          gameResult: result?.outcome,
        },
      });
      await tx.walletEntry.create({
        data: {
          walletId: wallet.id,
          betId: bet.id,
          amountCents,
          payoutCents,
          balanceAfterCents: balanceCents,
        },
      });
      return { bet, balanceCents, created: true };
    });
  }
}
