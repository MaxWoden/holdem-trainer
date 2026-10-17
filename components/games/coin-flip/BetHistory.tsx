import { SIDE_LABELS, type CoinSide } from "@/lib/coin-flip";

export type Bet = {
  amount: number;
  side: CoinSide; // на что поставил
  pending?: boolean; // временная запись из useOptimistic, пока сервер думает
  result?: CoinSide; // что выпало
  payout?: number;
};

function Outcome({ bet }: { bet: Bet }) {
  if (bet.pending || !bet.result) {
    return <span className="text-muted">бросаем...</span>;
  }
  if (bet.payout && bet.payout > 0) {
    return (
      <span className="text-win">
        {SIDE_LABELS[bet.result]} · +{bet.payout}
      </span>
    );
  }
  return (
    <span className="text-loss">
      {SIDE_LABELS[bet.result]} · −{bet.amount}
    </span>
  );
}

// Просто рисует список. Своего состояния у него нет.
export function BetHistory({ bets }: { bets: Bet[] }) {
  if (bets.length === 0) {
    return <p className="text-sm text-muted">Ставок пока нет.</p>;
  }

  return (
    <ul className="space-y-2 text-sm">
      {bets.map((bet, index) => (
        <li
          key={index}
          className="flex justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-2"
        >
          <span>
            {bet.amount} фишек на «{SIDE_LABELS[bet.side]}»
          </span>
          <Outcome bet={bet} />
        </li>
      ))}
    </ul>
  );
}
