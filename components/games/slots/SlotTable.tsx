import { getCurrentBalance } from "@/lib/wallet";
import type { SlotVariant } from "@/lib/slot-variants";
import { SlotMachine } from "./SlotMachine";

// Серверная обёртка: достаёт стартовый баланс игрока и передаёт его
// в интерактивный клиентский автомат. null — игрок не вошёл.
export async function SlotTable({ variant }: { variant: SlotVariant }) {
  const balance = (await getCurrentBalance()) ?? null;

  return <SlotMachine key={`${variant.id}:${balance !== null}`} variant={variant} initialBalance={balance} />;
}
