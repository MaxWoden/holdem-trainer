import { WHEEL_ORDER, SEGMENT_DEG, colorOf } from "@/lib/roulette";

const POCKET_FILL = {
  red: "#b3261e",
  black: "#151515",
  green: "#0f7a3d",
} as const;

// Точка на окружности радиуса r; угол считаем по часовой стрелке от верха.
function point(r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return `${(r * Math.sin(rad)).toFixed(3)} ${(-r * Math.cos(rad)).toFixed(3)}`;
}

// Сектор-«кусок пирога» от угла from до угла to.
function sectorPath(r: number, from: number, to: number) {
  return `M 0 0 L ${point(r, from)} A ${r} ${r} 0 0 1 ${point(r, to)} Z`;
}

// Колесо рисуется один раз, а крутится вся картинка целиком через CSS transform.
// Ячейка с индексом i стоит на угле i × SEGMENT_DEG от верха; стрелка — сверху.
export function RouletteWheel({
  rotation,
  durationMs,
}: {
  rotation: number;
  durationMs: number;
}) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[320px]">
      {/* Стрелка-указатель: стоит на месте, колесо крутится под ней */}
      <div
        aria-hidden
        className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2 -translate-y-1 border-x-[10px] border-t-[18px] border-x-transparent border-t-gold drop-shadow"
      />

      <div
        className="h-full w-full motion-reduce:transition-none"
        style={{
          transform: `rotate(${rotation}deg)`,
          // Быстрый старт и долгое плавное торможение, как у настоящего колеса.
          transition: `transform ${durationMs}ms cubic-bezier(0.15, 0.8, 0.2, 1)`,
        }}
      >
        <svg
          viewBox="-100 -100 200 200"
          role="img"
          aria-label="Колесо рулетки"
          className="h-full w-full drop-shadow-2xl"
        >
          {/* Деревянный обод с золотой окантовкой */}
          <circle r="99" fill="#4a2f17" />
          <circle r="95" fill="none" stroke="#e9b949" strokeWidth="1.5" />

          {WHEEL_ORDER.map((n, i) => {
            const center = i * SEGMENT_DEG;
            return (
              <g key={n}>
                <path
                  d={sectorPath(93, center - SEGMENT_DEG / 2, center + SEGMENT_DEG / 2)}
                  fill={POCKET_FILL[colorOf(n)]}
                  stroke="#e9b949"
                  strokeWidth="0.4"
                />
                <text
                  x="0"
                  y="-82"
                  transform={`rotate(${center.toFixed(3)})`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="7.5"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {n}
                </text>
              </g>
            );
          })}

          {/* Внутренний круг и «спицы» */}
          <circle r="66" fill="#0e1714" stroke="#e9b949" strokeWidth="1" />
          {[0, 45, 90, 135].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-50"
              x2="0"
              y2="50"
              transform={`rotate(${deg})`}
              stroke="#e9b949"
              strokeOpacity="0.5"
              strokeWidth="2"
            />
          ))}
          <circle r="16" fill="#e9b949" />
          <circle r="7" fill="#f5cd6a" />
        </svg>
      </div>
    </div>
  );
}
