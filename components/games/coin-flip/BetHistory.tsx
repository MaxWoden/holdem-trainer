export type Bet = {
  amount: number;
  pending?: boolean;
};

// Просто рисует список. Своего состояния у него нет.
export function BetHistory({ bets }: { bets: Bet[] }) {
  if (bets.length === 0) {
    return <p className="text-sm text-muted">Ставок пока нет.</p>;
  }

  return (
    <ul className="space-y-1 text-sm">
      {bets.map((bet, index) => (
        <li
          key={index}
          className={bet.pending ? "text-muted" : "text-ink"}
        >
          {bet.amount} фишек{bet.pending ? " (ожидает)" : ""}
        </li>
      ))}
    </ul>
  );
}
