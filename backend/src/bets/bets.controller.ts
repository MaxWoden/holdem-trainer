import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import {
  Body,
  Controller,
  HttpCode,
  Post,
  Headers,
  ParseUUIDPipe,
  BadRequestException,
  UseInterceptors,
  UseGuards,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOkResponse, type SchemaObject } from "@nestjs/swagger";
import { z } from "zod";
import { playRequestSchema, playResponseSchema } from "../games/rules/game-round.js";
import { BetsService } from "./bets.service.js";
import { BetPreviewDto } from "./bets.dto.js";
import { TimingInterceptor } from "./TimingInterceptor.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";


@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("MANAGER", "ADMIN")
@Controller("bets")
export class BetsController {
  constructor(private readonly betsService: BetsService) {}

  @Post("preview")
  @HttpCode(200)
  async preview(@Body() body: BetPreviewDto, @Req() req: { user: { userId: string } }) {
    const canPlaceBet = await this.betsService.canPlaceBet(
      req.user.userId,
      body.amountCents,
    );
    return { canPlaceBet };
  }

  @UseInterceptors(TimingInterceptor)
  @Post("bet")
  @HttpCode(200)
  async bet(
    @Body() body: BetPreviewDto,
    @Headers("idempotency-key") idempotencyKey: string,
    @Req() req: { user: { userId: string } }
  ) {
    const key = await this.parseIdempotencyKey(idempotencyKey);
    const bet = await this.betsService.placeBet(req.user.userId, body.amountCents, key);

    return { bet };
  }

  @Post("play")
  @HttpCode(200)
  @ApiHeader({
    name: "Idempotency-Key",
    required: true,
    schema: { type: "string", format: "uuid" },
  })
  @ApiBody({ schema: z.toJSONSchema(playRequestSchema, { target: "openapi-3.0" }) as SchemaObject })
  @ApiOkResponse({ schema: z.toJSONSchema(playResponseSchema, { target: "openapi-3.0" }) as SchemaObject })
  async play(
    @Body() body: unknown,
    @Headers("idempotency-key") idempotencyKey: string | undefined,
    @Req() req: { user: { userId: string } },
  ) {
    const key = await this.parseIdempotencyKey(idempotencyKey);
    const input = playRequestSchema.safeParse(body);
    if (!input.success) {
      throw new BadRequestException(input.error.issues[0]?.message ?? "Некорректная ставка");
    }

    return this.betsService.play(req.user.userId, input.data, key);
  }

  private async parseIdempotencyKey(value: string | undefined): Promise<string> {
    if (typeof value !== "string") {
      throw new BadRequestException("Укажи заголовок Idempotency-Key");
    }

    await new ParseUUIDPipe().transform(value, { type: "custom" });
    return value;
  }
}
