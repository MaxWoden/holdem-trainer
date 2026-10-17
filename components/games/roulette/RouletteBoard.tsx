import {
  betKey,
  colorOf,
  type BetSpot,
  type RouletteBet,
} from "@/lib/roulette";

const NUMBER_BG = {
  red: "bg-red-700",
  black: "bg-neutral-900",
  green: "bg-emerald-700",
} as const;

// Ряды поля сверху вниз: верхний — числа, кратные 3 (3, 6 … 36),
// нижний — 1, 4 … 34. Номер ряда совпадает с номером колонки для ставки «2:1».
const ROWS = [3, 2, 1];

const OUTSIDE: { spot: BetSpot; label: string; className?: string }[] = [
  { spot: { type: "low" }, label: "1–18" },
  { spot: { type: "even" }, label: "Чёт" },
  { spot: { type: "red" }, label: "Красное", className: "bg-red-700" },
  { spot: { type: "black" }, label: "Чёрное", className: "bg-neutral-900" },
  { spot: { type: "odd" }, label: "Нечет" },
  { spot: { type: "high" }, label: "19–36" },
];

type BoardProps = {
  bets: Record<string, RouletteBet>;
  onPlace: (spot: BetSpot) => void;
  disabled: boolean;
  winning: number | null; // подсветить выпавшее число
};

function Cell({
  spot,
  label,
  className = "",
  style,
  highlight = false,
  bets,
  onPlace,
  disabled,
}: {
  spot: BetSpot;
  label: string;
  className?: string;
  style?: React.CSSProperties;
  highlight?: boolean;
} & Omit<BoardProps, "winning">) {
  const amount = bets[betKey(spot)]?.amount;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPlace(spot)}
      style={style}
      className={`relative flex items-center justify-center border border-white/15 text-sm font-semibold text-white transition hover:brightness-125 disabled:cursor-not-allowed ${className} ${
        highlight ? "z-10 ring-2 ring-inset ring-gold" : ""
      }`}
    >
      {label}
      {amount ? (
        // Фишка на поле: сколько поставлено на это место
        <span className="absolute -right-1 -top-1 z-20 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-dashed border-white bg-gold px-1 text-[10px] font-bold text-bg shadow-lg">
          {amount}
        </span>
      ) : null}
    </button>
  );
}

// Игровое поле как на настоящем столе: зеро слева, сетка 3 × 12,
// справа колонки «2:1», снизу дюжины и ставки на равные шансы.
export function RouletteBoard({ bets, onPlace, disabled, winning }: BoardProps) {
  const shared = { bets, onPlace, disabled };

  return (
    <div className="overflow-x-auto pb-2">
      <div
        className="grid min-w-[640px] rounded-xl border-4 border-[#4a2f17] bg-emerald-900 p-2 shadow-inner"
        style={{
          gridTemplateColumns: "48px repeat(12, minmax(0, 1fr)) 56px",
          gridAutoRows: "44px",
        }}
      >
        <Cell
          {...shared}
          spot={{ type: "number", value: 0 }}
          label="0"
          className={`${NUMBER_BG.green} rounded-l-lg`}
          style={{ gridColumn: 1, gridRow: "1 / span 3" }}
          highlight={winning === 0}
        />

        {ROWS.map((row, rowIndex) =>
          Array.from({ length: 12 }, (_, col) => {
            const n = col * 3 + row;
            return (
              <Cell
                {...shared}
                key={n}
                spot={{ type: "number", value: n }}
                label={String(n)}
                className={NUMBER_BG[colorOf(n)]}
                style={{ gridColumn: col + 2, gridRow: rowIndex + 1 }}
                highlight={winning === n}
              />
            );
          }),
        )}

        {ROWS.map((row, rowIndex) => (
          <Cell
            {...shared}
            key={`column-${row}`}
            spot={{ type: "column", value: row }}
            label="2:1"
            className="text-xs"
            style={{ gridColumn: 14, gridRow: rowIndex + 1 }}
          />
        ))}

        {[1, 2, 3].map((dozen) => (
          <Cell
            {...shared}
            key={`dozen-${dozen}`}
            spot={{ type: "dozen", value: dozen }}
            label={`${(dozen - 1) * 12 + 1}–${dozen * 12}`}
            style={{ gridColumn: `${2 + (dozen - 1) * 4} / span 4`, gridRow: 4 }}
          />
        ))}

        {OUTSIDE.map((item, index) => (
          <Cell
            {...shared}
            key={item.label}
            spot={item.spot}
            label={item.label}
            className={item.className}
            style={{ gridColumn: `${2 + index * 2} / span 2`, gridRow: 5 }}
          />
        ))}
      </div>
    </div>
  );
}
