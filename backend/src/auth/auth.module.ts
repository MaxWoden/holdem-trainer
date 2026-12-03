import { BrowserSessionController } from "./browser-session.controller.js";
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import {JwtModule} from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { JwtStrategy } from './jwt.strategy.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { RolesGuard } from './roles.guard.js';

@Module({
  imports: [
  PrismaModule,
  PassportModule,
  ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 5 }] }),
  JwtModule.registerAsync({
    useFactory: () => {
      const secret = process.env.JWT_SECRET;

      if (!secret) {
        throw new Error('JWT_SECRET is missing');
      }

      return { secret, signOptions: { expiresIn: '15m' } };
    },
  }),
],
  controllers: [AuthController, BrowserSessionController],
  providers: [AuthService, JwtStrategy, JwtAuthGuard, RolesGuard],
  exports: [JwtAuthGuard]
})
export class AuthModule {}
