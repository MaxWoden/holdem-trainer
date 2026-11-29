import { BadRequestException, Headers, Body, Sse, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { DuelsService } from "./duels.service.js";

type PlayerRequest = { user: { userId: string } };

@Controller("duels")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class DuelsController {
  constructor(private readonly duels: DuelsService) {}

  @Post()
  create(@Req() request: PlayerRequest, @Headers("idempotency-key") key?: string) {
    if (key !== undefined && !z.uuid().safeParse(key).success) throw new BadRequestException("Нужен UUID");
    return this.duels.create(request.user.userId, key);
  }

  @Get()
  active(@Req() req: PlayerRequest) { return this.duels.active(req.user.userId); }

  @Post(":id/ready")
  @HttpCode(200)
  ready(@Param("id", ParseUUIDPipe) id: string, @Req() req: PlayerRequest) {
    return this.duels.rematch(id, req.user.userId, false);
  }

  @Post(":id/top-up")
  @HttpCode(200)
  topUp(@Param("id", ParseUUIDPipe) id: string, @Req() req: PlayerRequest) {
    return this.duels.rematch(id, req.user.userId, true);
  }

  @Post(":id/leave")
  @HttpCode(200)
  leave(@Param("id", ParseUUIDPipe) id: string, @Req() req: PlayerRequest) {
    return this.duels.leave(id, req.user.userId);
  }

  @Post(":id/join")
  @HttpCode(200)
  join(@Param("id", ParseUUIDPipe) id: string, @Req() request: PlayerRequest) {
    return this.duels.join(id, request.user.userId);
  }

  @Post(":id/decision")
  @HttpCode(200)
  decide(@Param("id", ParseUUIDPipe) id: string, @Body("decision") decision: unknown, @Body("street") street: unknown, @Body("revision") revision: unknown, @Body("amount") amount: unknown, @Req() req: PlayerRequest) {
    return this.duels.decide(id, req.user.userId, decision, street, revision, amount);
  }

  @Sse(":id/stream")
  stream(@Param("id", ParseUUIDPipe) id: string, @Req() req: PlayerRequest) {
    return this.duels.events(id, req.user.userId);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string, @Req() request: PlayerRequest) {
    return this.duels.get(id, request.user.userId);
  }
}
