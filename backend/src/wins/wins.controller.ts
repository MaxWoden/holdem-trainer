import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { Controller, Get, Header, Sse } from "@nestjs/common";
import { WinsService } from "./wins.service.js";

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("MANAGER", "ADMIN")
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
