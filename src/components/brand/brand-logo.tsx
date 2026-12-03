import { cn } from "@/lib/utils";

/**
 * Polykin geometric emblem:
 * Two interlocking crescent arcs (symbolizing companionship "kin" and personal cycle rhythm)
 * gently cradling a warm dusty-rose pearl center (a quiet nod to PCOS).
 */
export function BrandLogo({
  className,
  size = 36,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {/* Soft rounded emblem container */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="12"
        className="fill-lavender-soft stroke-border-soft"
        strokeWidth="1.25"
      />
      {/* Upper-left companion arc */}
      <path
        d="M27.8 13.6C25.9 11.4 23.1 10 20 10C14.5 10 10 14.5 10 20C10 22.8 11.1 25.3 13 27.1"
        stroke="var(--brand-lavender-strong)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Lower-right rhythm arc */}
      <path
        d="M12.2 26.4C14.1 28.6 16.9 30 20 30C25.5 30 30 25.5 30 20C30 17.2 28.9 14.7 27 12.9"
        stroke="var(--brand-lavender)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Subtle orbiting pearl accents */}
      <circle cx="13.5" cy="13.8" r="1.7" fill="var(--accent-sage)" />
      <circle cx="26.5" cy="26.2" r="1.7" fill="var(--accent-sage)" />
      {/* Central dusty-rose pearl */}
      <circle cx="20" cy="20" r="4.2" fill="var(--accent-rose-strong)" />
      <circle cx="18.7" cy="18.7" r="1.2" fill="var(--bg-surface)" opacity="0.65" />
    </svg>
  );
}
