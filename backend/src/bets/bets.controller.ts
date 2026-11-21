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
import { BetsService } from "./bets.service.js";
import { BetPreviewDto } from "./bets.dto.js";
import { TimingInterceptor } from "./TimingInterceptor.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";

@UseGuards(JwtAuthGuard)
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
    if (typeof idempotencyKey !== "string") {
      throw new BadRequestException("Укажи заголовок Idempotency-Key");
    }

    await new ParseUUIDPipe().transform(idempotencyKey, { type: "custom" });

    const bet = await this.betsService.placeBet(
      req.user.userId,
      body.amountCents,
      idempotencyKey,
    );

    return { bet };
  }
}
