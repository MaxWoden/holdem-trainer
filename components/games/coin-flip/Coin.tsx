// Сколько длится бросок монеты. Форма ждёт столько же, прежде чем показать итог.
export const FLIP_MS = 1200;

// Одна сторона монеты. backfaceVisibility: hidden прячет сторону, когда она
// повёрнута «спиной» к зрителю, поэтому видна всегда только одна.
function Face({
  back = false,
  children,
}: {
  back?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center rounded-full border-4 border-gold-strong bg-gradient-to-br from-gold-strong via-gold to-amber-700 shadow-[inset_0_-8px_16px_rgb(0_0_0_/_0.35)]"
      style={{
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
        transform: back ? "rotateY(180deg)" : undefined,
      }}
    >
      <div className="flex h-[78%] w-[78%] items-center justify-center rounded-full border-2 border-amber-900/30 text-6xl">
        {children}
      </div>
    </div>
  );
}

// 3D-монета: орёл спереди, решка сзади. Сторона определяется углом поворота
// вокруг вертикальной оси: 0° — орёл, 180° — решка.
export function Coin({
  rotation,
  tosses,
}: {
  rotation: number;
  tosses: number; // сколько было бросков: чётность выбирает анимацию подлёта
}) {
  const tossClass =
    tosses === 0 ? "" : tosses % 2 === 0 ? "animate-coin-toss-a" : "animate-coin-toss-b";

  return (
    <div className="h-40 w-40" style={{ perspective: "800px" }}>
      <div className={`h-full w-full ${tossClass}`}>
        <div
          className="relative h-full w-full drop-shadow-[0_14px_20px_rgb(0_0_0_/_0.55)]"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateY(${rotation}deg)`,
            transition: `transform ${FLIP_MS}ms cubic-bezier(0.2, 0.6, 0.3, 1)`,
          }}
        >
          <Face>🦅</Face>
          <Face back>
            <span className="font-display text-amber-900">★</span>
          </Face>
        </div>
      </div>
    </div>
  );
}
