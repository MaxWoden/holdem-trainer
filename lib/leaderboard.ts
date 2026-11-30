import "server-only";
import { z } from "zod";
import { authenticatedNestFetch } from "@/lib/nest-api";

const entries = z.array(z.object({
  id: z.uuid(),
  name: z.string(),
  balanceCents: z.number().int().nonnegative(),
}));

const leaderboardSchema = z.object({ entries, page: z.int().positive(), pages: z.int().positive(), offset: z.int().nonnegative() });

export async function getLeaderboard(page: number) {
  try {
    const response = await authenticatedNestFetch(`/leaderboard/pages?page=${page}`, { signal: AbortSignal.timeout(5000) });
    if (!response) return null;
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
