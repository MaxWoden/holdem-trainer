import { getCurrentUser } from "@/lib/auth";
import { getBalance } from "@/lib/wallet";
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
  const user = await getCurrentUser();
  const balance = user ? await getBalance(user.id) : null;

  return (
    <RouletteGame
      slug={slug}
      minBet={minBet}
      maxBet={maxBet}
      initialBalance={balance}
    />
  );
}
