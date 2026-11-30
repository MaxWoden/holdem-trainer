import { AdminDuelsController } from "./admin-duels.controller.js";
import { AdminUsersController } from "./admin-users.controller.js";
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [UsersController, AdminUsersController, AdminDuelsController],
  providers: [UsersService],
})
export class UsersModule {}
