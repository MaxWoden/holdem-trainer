import { Controller, Get, Header } from "@nestjs/common";
import { WalletsService } from "./wallets.service.js";

@Controller("leaderboard")
export class LeaderboardController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list() {
    return this.walletsService.listLeaderboard();
  }
}
