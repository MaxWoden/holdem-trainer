import { Controller, Get, Param, ParseUUIDPipe, Req, UseGuards } from "@nestjs/common";
import { WalletsService } from "./wallets.service.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { ApiBearerAuth } from "@nestjs/swagger";

@UseGuards(JwtAuthGuard)
@Controller("wallets")
@ApiBearerAuth()
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get()
  async findByUserId(@Req() req: { user: { userId: string } }) {
    return this.walletsService.findByUserId(req.user.userId);
  }
}
