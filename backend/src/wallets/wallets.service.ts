import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class WalletsService {
  constructor(private readonly prisma: PrismaService) {}

  async listLeaderboard() {
    const wallets = await this.prisma.wallet.findMany({
      where: { user: { role: "PLAYER" } },
      orderBy: [{ balanceCents: "desc" }, { userId: "asc" }],
      take: 50,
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
