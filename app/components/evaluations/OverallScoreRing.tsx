"use client";

interface OverallScoreRingProps {
  score: number;
  max?: number;
  /** Tailwind text colour class; drives the arc and the number. */
  colorClass: string;
}

const SIZE = 104;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Circular gauge showing a score out of `max`. */
export default function OverallScoreRing({
  score,
  max = 5,
  colorClass,
}: OverallScoreRingProps) {
  const fraction = Math.min(Math.max(score / max, 0), 1);

  return (
    <div
      className="relative shrink-0 rounded-full bg-bg-primary shadow-sm"
      style={{ width: SIZE, height: SIZE }}
      role="img"
      aria-label={`Overall score ${score.toFixed(2)} out of ${max}`}
    >
      <svg width={SIZE} height={SIZE} className="-rotate-90">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-neutral-200"
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fraction)}
          className={colorClass}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="tabular-nums leading-none">
          <span className={`text-xl font-bold ${colorClass}`}>
            {score.toFixed(2)}
          </span>
          <span className="text-xs font-semibold text-text-secondary">
            /{max}
          </span>
        </div>
        <div className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
          Overall
        </div>
      </div>
    </div>
  );
}
