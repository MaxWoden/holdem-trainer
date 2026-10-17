// Фишка казино: цвет зависит от номинала, как на настоящем столе.
const CHIP_COLORS: Record<number, string> = {
  5: "bg-red-600",
  10: "bg-blue-600",
  25: "bg-emerald-600",
  50: "bg-orange-500",
  100: "bg-neutral-800",
  250: "bg-fuchsia-700",
  500: "bg-violet-700",
  1000: "bg-amber-500",
};

export function Chip({
  value,
  selected = false,
  disabled = false,
  onClick,
}: {
  value: number;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`Фишка ${value}`}
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 border-dashed border-white/80 text-white shadow-md transition-transform duration-200 disabled:opacity-40 ${
        CHIP_COLORS[value] ?? "bg-neutral-700"
      } ${
        selected
          ? "-translate-y-1 scale-110 ring-2 ring-gold ring-offset-2 ring-offset-surface"
          : "hover:-translate-y-0.5"
      }`}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/25 text-[10px] font-bold">
        {value}
      </span>
    </button>
  );
}
