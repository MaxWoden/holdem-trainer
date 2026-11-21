import { Module } from '@nestjs/common';
import { GamesModule } from './games/games.module.js';

import { UsersModule } from './users/users.module.js';
import { WalletsModule } from './wallets/wallets.module.js';
import { BetsModule } from './bets/bets.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [GamesModule, UsersModule, WalletsModule, BetsModule, AuthModule],
})
export class AppModule {}
