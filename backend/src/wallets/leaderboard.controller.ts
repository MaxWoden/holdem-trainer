import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { BadRequestException, Controller, Get, Header, Query } from "@nestjs/common";
import { WalletsService } from "./wallets.service.js";

@UseGuards(JwtAuthGuard)
@Controller("leaderboard")
export class LeaderboardController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get("pages")
  @Header("Cache-Control", "no-store")
  page(@Query("page") raw: string = "1") {
    const page = Number(raw);
    if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(page)) {
      throw new BadRequestException("Некорректный номер страницы");
    }
    return this.walletsService.leaderboardPage(page);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles("MANAGER", "ADMIN")
  @Header("Cache-Control", "no-store")
  list() {
    return this.walletsService.listLeaderboard();
  }
}
