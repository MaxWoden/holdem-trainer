import { Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class WalletsService {
  constructor(private readonly prisma: PrismaService) {}

  listLeaderboard() {
    return this.rankedWallets(this.prisma, 0, 50);
  }

  leaderboardPage(requested: number) {
    const pageSize = 10;
    return this.prisma.$transaction(async tx => {
      const total = await tx.wallet.count({ where: { user: { role: "PLAYER" } } });
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(requested, pages);
      const offset = (page - 1) * pageSize;
      const entries = await this.rankedWallets(tx, offset, pageSize);
      return { entries, page, pages, offset };
    }, { isolationLevel: "RepeatableRead" });
  }

  private async rankedWallets(db: Prisma.TransactionClient, skip: number, take: number) {
    const wallets = await db.wallet.findMany({
      where: { user: { role: "PLAYER" } },
      orderBy: [{ balanceCents: "desc" }, { userId: "asc" }],
      skip,
      take,
      select: {
        userId: true,
        balanceCents: true,
        user: { select: { name: true } },
      },
    });

    return wallets.map(wallet => ({
      id: wallet.userId,
      name: wallet.user.name,
      balanceCents: wallet.balanceCents,
    }));
  }

  async findByUserId(id: string) {
    const wallet = await this.prisma.wallet.findUnique({where: {userId: id}});

    if(!wallet){
      throw new NotFoundException();
    }

    return wallet;
  }
}
