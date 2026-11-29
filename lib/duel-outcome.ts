export const duelResults = {
  HOST: "Победил игрок 1", GUEST: "Победил игрок 2",
  REFUND: "Оба спасовали, ставки возвращены", TIE: "Ничья при вскрытии",
};
export type DuelOutcome = keyof typeof duelResults;
