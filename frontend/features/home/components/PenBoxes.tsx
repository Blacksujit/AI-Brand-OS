import type { Margin } from "@/features/home/copy";

interface PenBoxProps {
  used: boolean;
  /** Not reached yet: dashed, in pencil. */
  ahead?: boolean;
  size?: number;
  className?: string;
}

/** An empty box, struck through in red pen once used. */
export function PenBox({ used, ahead = false, size, className }: PenBoxProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 44 44" className={className}>
      <rect x="3" y="3" width="38" height="38" rx="3" fill="none" stroke={ahead ? "var(--pencil)" : "currentColor"} strokeWidth="2" strokeDasharray={ahead ? "4 4" : undefined} />
      {used && <path d="M8 34 L36 9" stroke="var(--pen)" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}

export function PenBoxes({ margin, small = false }: { margin: Extract<Margin, { kind: "free" }>; small?: boolean }) {
  if (margin.used.length === 0) return null;
  return (
    <div role="img" aria-label={margin.label} className={`flex text-foreground ${small ? "gap-2.5" : "gap-3"}`}>
      {margin.used.map((used, i) => (
        <PenBox key={i} used={used} size={small ? 30 : 44} />
      ))}
    </div>
  );
}
