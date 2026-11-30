type Seat = { id: string; name: string };
export type StaffRound = {
  id: string; tableId: string; host: Seat; guest: Seat | null; date: string;
  board: string[]; pot: number; outcome: string | null; hostStack: number; guestStack: number;
  actor: string | null; status: string;
};
export function resultOf(round: StaffRound) {
  if (round.outcome === "HOST") return "Победитель · " + round.host.name;
  if (round.outcome === "GUEST") return "Победитель · " + round.guest?.name;
  return round.outcome === "REFUND" ? "Возврат ставок" : "Ничья";
}
export function stageOf(round: StaffRound) {
  if (!round.guest) return "Стол свободен для второго игрока";
  return ({0:"Префлоп",3:"Флоп",4:"Тёрн",5:"Ривер"})[round.board.length] ?? "Раздача";
}
export function roundDate(date: string) {
  return new Date(date).toLocaleString("ru-RU", { timeZone:"Europe/Moscow", dateStyle:"short", timeStyle:"short" }) + " МСК";
}
