import { Module } from '@nestjs/common';
import { BetsController } from './bets.controller.js';
import { BetsService } from './bets.service.js';
import { WalletsModule } from '../wallets/wallets.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [WalletsModule, PrismaModule],
  controllers: [BetsController],
  providers: [BetsService],
})
export class BetsModule {}
