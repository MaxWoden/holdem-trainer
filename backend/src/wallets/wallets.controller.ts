import { Controller, Get, Param, ParseUUIDPipe } from "@nestjs/common";
import { WalletsService } from "./wallets.service.js";

@Controller("wallets")
export class WalletsController {
  constructor(private readonly walletsService: WalletsService) {}

  @Get(":id")
  findByUserId(@Param("id", ParseUUIDPipe) id: string) {
    return this.walletsService.findByUserId(id);
  }
}
