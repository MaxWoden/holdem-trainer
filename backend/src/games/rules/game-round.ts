import { z } from "zod";
export const SLOT_VARIANT_IDS = ["fruits", "zeus", "dogs"] as const;
export type SlotVariantId = (typeof SLOT_VARIANT_IDS)[number];

const amount = z.number().int().positive().max(1000);
const coinSide = z.enum(["heads", "tails"]);
const exactDiceSum = z.number().int().min(2).max(12);
const die = z.number().int().min(1).max(6);
const wheelNumber = z.number().int().min(0).max(36);
const variantId = z.enum(SLOT_VARIANT_IDS);

const rouletteSpot = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("number"), value: wheelNumber, amount }),
  z.strictObject({
    type: z.enum(["red", "black", "even", "odd", "low", "high"]),
    amount,
  }),
  z.strictObject({
    type: z.enum(["dozen", "column"]),
    value: z.number().int().min(1).max(3),
    amount,
  }),
]);

export const playRequestSchema = z.discriminatedUnion("game", [
  z.strictObject({ game: z.literal("coin-flip"), amountCents: amount, side: coinSide }),
  z.strictObject({
    game: z.literal("dice"),
    amountCents: amount,
    bet: z.enum(["even", "odd", "sum"]),
    target: exactDiceSum.optional(),
  }).refine(
    ({ bet, target }) => bet === "sum" ? target !== undefined : target === undefined,
    "Укажи число от 2 до 12 только для ставки на точную сумму",
  ),
  z.strictObject({
    game: z.literal("roulette"),
    bets: z.array(rouletteSpot).min(1).max(60),
  }),
  z.strictObject({ game: z.literal("slots"), amountCents: amount, variantId }),
]);

export const gameOutcomeSchema = z.discriminatedUnion("game", [
  z.object({ game: z.literal("coin-flip"), side: coinSide, result: coinSide }),
  z.object({ game: z.literal("dice"), dice: z.tuple([die, die]) }),
  z.object({ game: z.literal("roulette"), number: wheelNumber }),
  z.object({
    game: z.literal("slots"),
    variantId,
    grid: z.array(
      z.array(z.object({ icon: z.string(), multiplier: z.number().int().positive() }))
        .min(3).max(5),
    ).min(3).max(5),
  }),
]);

export const playResponseSchema = z.object({
  betId: z.uuid(),
  amountCents: z.number().int().positive(),
  payoutCents: z.number().int().nonnegative(),
  balanceCents: z.number().int().nonnegative(),
  outcome: gameOutcomeSchema,
});

export type PlayRequest = z.infer<typeof playRequestSchema>;
export type PlayResponse = z.infer<typeof playResponseSchema>;
export type GameOutcome = z.infer<typeof gameOutcomeSchema>;
