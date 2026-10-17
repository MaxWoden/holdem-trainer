// Какие клетки сетки 3 × 3 заняты точками для каждого значения.
// Клетки нумеруются слева направо, сверху вниз: 0 1 2 / 3 4 5 / 6 7 8.
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Игральная кость с точками, как настоящая. На единице точка красная.
export function Die({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  const pips = PIPS[value] ?? [];

  return (
    <div
      role="img"
      aria-label={`Кость: ${value}`}
      className={`grid h-20 w-20 grid-cols-3 grid-rows-3 place-items-center rounded-2xl border border-neutral-300 bg-gradient-to-br from-white to-neutral-200 p-2.5 shadow-[0_10px_24px_rgb(0_0_0_/_0.45),inset_0_-4px_8px_rgb(0_0_0_/_0.12)] md:h-24 md:w-24 ${className}`}
    >
      {Array.from({ length: 9 }, (_, cell) => (
        <span
          key={cell}
          className={
            pips.includes(cell)
              ? `h-3.5 w-3.5 rounded-full shadow-[inset_0_1px_2px_rgb(0_0_0_/_0.5)] md:h-4 md:w-4 ${
                  value === 1 ? "bg-red-600" : "bg-neutral-900"
                }`
              : ""
          }
        />
      ))}
    </div>
  );
}
