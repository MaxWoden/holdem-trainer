import "server-only";
import { z } from "zod";
import { nestFetch } from "@/lib/nest-api";

const leaderboardSchema = z.array(z.object({
  id: z.uuid(),
  name: z.string(),
  balanceCents: z.number().int().nonnegative(),
}));

export async function getLeaderboard() {
  try {
    const response = await nestFetch("/leaderboard", { signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const entries = leaderboardSchema.safeParse(await response.json());
      if (entries.success) return entries.data;
    } else {
      await response.body?.cancel();
    }
  } catch {
    // The table can display an unavailable state while the API is down.
  }
  return null;
}
