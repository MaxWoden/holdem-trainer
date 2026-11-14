import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { WalletsService } from "../wallets/wallets.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class BetsService {
  constructor(
    private readonly walletsService: WalletsService,
    private readonly prisma: PrismaService,
  ) {}

  async canPlaceBet(userId: string, amountCents: number): Promise<boolean> {
    const wallet = await this.walletsService.findByUserId(userId);
    return wallet.balanceCents >= amountCents;
  }

  async placeBet(userId: string, amountCents: number, idempotencyKey: string) {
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
        where: {
          userId_idempotencyKey: { userId, idempotencyKey },
        },
      });

      if (existingBet) {
        if (existingBet.amountCents !== amountCents) {
          throw new ConflictException(
            "Этот ключ уже использован для другой суммы",
          );
        }

        return existingBet;
      }

      if (!wallet) {
        throw new NotFoundException();
      }

      if (amountCents > wallet.balanceCents) {
        throw new BadRequestException("Недостаточный баланс");
      }

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balanceCents: { decrement: amountCents } },
      });

      const bet = await tx.bet.create({
        data: { userId, amountCents, idempotencyKey },
      });

      await tx.walletEntry.create({
        data: {
          walletId: updatedWallet.id,
          betId: bet.id,
          amountCents,
          balanceAfterCents: updatedWallet.balanceCents,
        },
      });

      return bet;
    });
  }
}
