import { getCurrentBalance } from "@/lib/wallet";
import { RouletteGame } from "./RouletteGame";

// Серверная обёртка: достаёт стартовый баланс игрока и передаёт его
// в интерактивный клиентский стол. null — игрок не вошёл.
export async function RouletteTable({
  slug,
  minBet,
  maxBet,
}: {
  slug: string;
  minBet: number;
  maxBet: number;
}) {
  const balance = (await getCurrentBalance()) ?? null;

  return (
    <RouletteGame
      key={`${slug}:${balance !== null}`}
      slug={slug}
      minBet={minBet}
      maxBet={maxBet}
      initialBalance={balance}
    />
  );
}
