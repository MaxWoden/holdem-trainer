import { getCurrentUser } from "@/lib/auth";
import { getBalance } from "@/lib/wallet";
import type { SlotVariant } from "@/lib/slot-variants";
import { SlotMachine } from "./SlotMachine";

// Серверная обёртка: достаёт стартовый баланс игрока и передаёт его
// в интерактивный клиентский автомат. null — игрок не вошёл.
export async function SlotTable({ variant }: { variant: SlotVariant }) {
  const user = await getCurrentUser();
  const balance = user ? await getBalance(user.id) : null;

  return <SlotMachine variant={variant} initialBalance={balance} />;
}
