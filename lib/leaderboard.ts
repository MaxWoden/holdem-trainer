import "server-only";
import { getAllUsers } from "@/lib/users";
import { getBalance } from "@/lib/wallet";

export type LeaderboardEntry = {
  id: string;
  name: string;
  balance: number;
};

// Рейтинг строится из кошелька: выиграл — поднялся в таблице.
// С базой это станет одним SQL-запросом: SELECT ... ORDER BY balance DESC.
export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const users = await getAllUsers();

  const entries = await Promise.all(
    users.map(async (user) => ({
      id: user.id,
      name: user.name,
      balance: await getBalance(user.id),
    })),
  );

  return entries.sort((a, b) => b.balance - a.balance);
}
