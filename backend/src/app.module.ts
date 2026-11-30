import { DuelsModule } from "./duels/duels.module.js";
import { PokerModule } from './poker/poker.module.js';
import { Module } from '@nestjs/common';

import { UsersModule } from './users/users.module.js';
import { WalletsModule } from './wallets/wallets.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [DuelsModule, PokerModule, UsersModule, WalletsModule, AuthModule],
})
export class AppModule {}
