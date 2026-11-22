import { Controller, Get, Header, Sse } from "@nestjs/common";
import { WinsService } from "./wins.service.js";

@Controller("wins")
export class WinsController {
  constructor(private readonly winsService: WinsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list() {
    return this.winsService.list();
  }

  @Sse("stream")
  stream() {
    return this.winsService.events();
  }
}
