import { Module } from '@nestjs/common';
import { BetsController } from './bets.controller.js';
import { BetsService } from './bets.service.js';
import { WalletsModule } from '../wallets/wallets.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { WinsModule } from '../wins/wins.module.js';

@Module({
  imports: [WalletsModule, PrismaModule, AuthModule, WinsModule],
  controllers: [BetsController],
  providers: [BetsService],
})
export class BetsModule {}
