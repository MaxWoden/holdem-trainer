// Общая часть ответа любой игры. Это будущий контракт API между Next и Nest:
// когда игры переедут на бэкенд, фронт будет получать ответ той же формы.
export type GameResultBase = {
  ok: boolean; // true — раунд состоялся (выигрыш или проигрыш), false — ошибка
  message: string;
  retryable?: boolean;
  payout: number; // сколько начислено: 0 — проигрыш
  balance: number | null; // баланс после раунда; null — если до кошелька не дошли
};
