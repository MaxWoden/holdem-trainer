import { Module } from '@nestjs/common';
import { BetsController } from './bets.controller.js';
import { BetsService } from './bets.service.js';
import { WalletsModule } from '../wallets/wallets.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [WalletsModule, PrismaModule, AuthModule],
  controllers: [BetsController],
  providers: [BetsService],
})
export class BetsModule {}
