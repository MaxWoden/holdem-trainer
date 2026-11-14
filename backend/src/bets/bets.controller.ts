import {
  Body,
  Controller,
  HttpCode,
  Post,
  Headers,
  ParseUUIDPipe,
  BadRequestException,
  UseInterceptors,
} from "@nestjs/common";
import { BetsService } from "./bets.service.js";
import { BetPreviewDto } from "./bets.dto.js";
import { TimingInterceptor } from "./TimingInterceptor.js";

@Controller("bets")
export class BetsController {
  constructor(private readonly betsService: BetsService) {}

  @Post("preview")
  @HttpCode(200)
  async preview(@Body() body: BetPreviewDto) {
    const canPlaceBet = await this.betsService.canPlaceBet(
      body.userId,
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
  ) {
    if (typeof idempotencyKey !== "string") {
      throw new BadRequestException("Укажи заголовок Idempotency-Key");
    }

    await new ParseUUIDPipe().transform(idempotencyKey, { type: "custom" });

    const bet = await this.betsService.placeBet(
      body.userId,
      body.amountCents,
      idempotencyKey,
    );

    return { bet };
  }
}
