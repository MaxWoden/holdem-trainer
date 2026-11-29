import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { Controller, Get, Header } from "@nestjs/common";
import { WalletsService } from "./wallets.service.js";

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("MANAGER", "ADMIN")
@Controller("leaderboard")
export class LeaderboardController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list() {
    return this.walletsService.listLeaderboard();
  }
}
