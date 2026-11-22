import "server-only";
import { z } from "zod";
import { authenticatedNestFetch } from "@/lib/nest-api";

const currentWalletSchema = z.object({
  balanceCents: z.number().int().nonnegative(),
});

export async function getCurrentBalance(): Promise<number | undefined> {
  const response = await authenticatedNestFetch("/wallets");
  if (!response || response.status === 401 || response.status === 404) {
    return undefined;
  }

  if (!response.ok) {
    throw new Error("Не удалось загрузить баланс");
  }

  const wallet = currentWalletSchema.parse(await response.json());
  return wallet.balanceCents;
}
