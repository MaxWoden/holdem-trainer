import { Module } from "@nestjs/common";
import { WalletsController } from "./wallets.controller.js";
import { LeaderboardController } from "./leaderboard.controller.js";
import { WalletsService } from "./wallets.service.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { AuthModule } from "../auth/auth.module.js";

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [WalletsController, LeaderboardController],
  providers: [WalletsService],
  exports: [WalletsService],
})
export class WalletsModule {}
