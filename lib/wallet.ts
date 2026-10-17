import "server-only";

// Мок-кошелёк: балансы живут в памяти сервера. С бэкендом это станет
// таблицей в PostgreSQL, а settleBet — транзакцией.

const START_BALANCE = 1000;

// Стартовые балансы мок-игроков, чтобы рейтинг выглядел живым.
const INITIAL_BALANCES: Record<string, number> = {
  "1": 1000,
  "2": 2450,
  "3": 1780,
  "4": 640,
  "5": 3120,
};

// Храним в globalThis: в dev при сохранении файла Next перезагружает модули,
// и обычная переменная модуля обнулялась бы. globalThis это переживает.
// Полностью балансы сбрасываются только при перезапуске сервера.
const store = globalThis as typeof globalThis & {
  __fishkaBalances?: Map<string, number>;
};
const balances = (store.__fishkaBalances ??= new Map<string, number>());

function readBalance(userId: string): number {
  return balances.get(userId) ?? INITIAL_BALANCES[userId] ?? START_BALANCE;
}

// Асинхронная специально: потом здесь будет запрос к бэкенду.
export async function getBalance(userId: string): Promise<number> {
  return readBalance(userId);
}

export type SettleResult = { ok: boolean; balance: number };

// Ставка и выигрыш одной операцией: проверить, списать ставку, начислить выигрыш.
// Между чтением и записью нет await, поэтому две одновременные ставки не смогут
// прочитать один и тот же старый баланс. В базе ту же гарантию даст транзакция.
export async function settleBet(
  userId: string,
  stake: number,
  payout: number,
): Promise<SettleResult> {
  const current = readBalance(userId);
  if (stake > current) return { ok: false, balance: current };

  const next = current - stake + payout;
  balances.set(userId, next);
  return { ok: true, balance: next };
}
