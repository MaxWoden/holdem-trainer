import { randomInt } from "node:crypto";
import { BadRequestException } from "@nestjs/common";
import { COIN_MULTIPLIER, GAME_LIMITS, type CoinSide } from "./rules/limits.js";
import { getPayout } from "./rules/dice.js";
import { calcRoulettePayout } from "./rules/roulette.js";
import { getSlotVariant } from "./rules/slot-variants.js";
import { calcSlotsPayout, randomGrid } from "./rules/slots.js";
import type { GameOutcome, PlayRequest } from "./rules/game-round.js";

type RoundResult = { outcome: GameOutcome; payoutCents: number };

export function prepareRound(input: PlayRequest): {
  amountCents: number;
  roll: () => RoundResult;
} {
  const amountCents = input.game === "roulette"
    ? input.bets.reduce((total, bet) => total + bet.amount, 0)
    : input.amountCents;
  const limits = input.game === "slots" ? getSlotVariant(input.variantId) : GAME_LIMITS[input.game];

  if (!limits) {
    throw new BadRequestException("Неизвестная тема слотов");
  }
  if (amountCents < limits.minBet || amountCents > limits.maxBet) {
    throw new BadRequestException(
      `Ставка должна быть от ${limits.minBet} до ${limits.maxBet} фишек`,
    );
  }

  return { amountCents, roll: () => rollRound(input, amountCents) };
}

function rollRound(input: PlayRequest, amountCents: number): RoundResult {
  switch (input.game) {
    case "coin-flip": {
      const result: CoinSide = randomInt(2) === 0 ? "heads" : "tails";
      return {
        outcome: { game: "coin-flip", side: input.side, result },
        payoutCents: result === input.side ? amountCents * COIN_MULTIPLIER : 0,
      };
    }
    case "dice": {
      const dice: [number, number] = [randomInt(1, 7), randomInt(1, 7)];
      return {
        outcome: { game: "dice", dice },
        payoutCents: getPayout(input.bet, input.target ?? null, dice, amountCents),
      };
    }
    case "roulette": {
      const number = randomInt(37);
      return {
        outcome: { game: "roulette", number },
        payoutCents: calcRoulettePayout(input.bets, number),
      };
    }
    case "slots": {
      const variant = getSlotVariant(input.variantId);
      if (!variant) throw new BadRequestException("Неизвестная тема слотов");
      const grid = randomGrid(variant, (max) => randomInt(max));
      return {
        outcome: { game: "slots", variantId: input.variantId, grid },
        payoutCents: calcSlotsPayout(grid, amountCents),
      };
    }
  }
}
