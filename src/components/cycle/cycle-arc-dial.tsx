"use client";

/**
 * Lightweight pure-SVG cycle dial echoing Niko's twin-arc emblem.
 * Uses zero JS animation loops for smooth 60fps rendering on low-end phones.
 */
export function CycleArcDial({
  currentDay,
  referenceDays,
  isOnPeriodToday,
}: {
  currentDay: number | null;
  referenceDays: number;
  isOnPeriodToday: boolean;
}) {
  const size = 112;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2 - 4;
  const circumference = 2 * Math.PI * radius;

  // Cap visual fill gently at 96% so long/irregular cycles never feel "broken"
  const ratio =
    currentDay !== null && referenceDays > 0
      ? Math.min(0.96, Math.max(0.06, currentDay / referenceDays))
      : 0;
  const dashOffset = circumference * (1 - ratio);

  const arcColor = isOnPeriodToday
    ? "var(--accent-rose-strong)"
    : "var(--brand-lavender-strong)";

  return (
    <div
      className="relative flex h-28 w-28 shrink-0 items-center justify-center"
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Subtle outer aura ring */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius + 4}
          fill="none"
          stroke="var(--border-soft)"
          strokeWidth="1"
          opacity="0.6"
        />
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="var(--bg-surface)"
          stroke="var(--border-soft)"
          strokeWidth={strokeWidth}
        />
        {/* Active cycle arc */}
        {currentDay !== null ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={arcColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        ) : (
          /* Calm empty-state twin arc echoing brand logo */
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--brand-lavender)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference * 0.28} ${circumference * 0.72}`}
            opacity="0.45"
          />
        )}
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {currentDay !== null ? (
          <>
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              Day
            </span>
            <span className="font-serif text-3xl font-medium leading-none tracking-[-0.02em] tabular-nums text-ink">
              {currentDay}
            </span>
          </>
        ) : (
          <>
            <span className="h-2.5 w-2.5 rounded-full bg-rose-strong/80" />
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
              Ready
            </span>
          </>
        )}
      </div>
    </div>
  );
}
