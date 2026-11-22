import { z } from "zod";

export const winsSchema = z.array(z.object({
  betId: z.uuid(),
  userName: z.string(),
  gameTitle: z.string(),
  payoutCents: z.number().int().positive(),
}));

export type WinEntry = z.infer<typeof winsSchema>[number];
