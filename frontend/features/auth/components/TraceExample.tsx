import { LOGIN_COPY } from "@/features/auth/copy";

const copy = LOGIN_COPY.example;

interface ThreadProps {
  path: string;
  from: readonly [number, number];
  to: readonly [number, number];
  className: string;
}

/** The red thread from what was said to the line it became. Drawn past its box on purpose; the section clips it. */
function Thread({ path, from, to, className }: ThreadProps) {
  return (
    <svg aria-hidden="true" width="342" height="190" className={`pointer-events-none absolute left-0 top-0 overflow-visible ${className}`}>
      <path d={path} fill="none" stroke="var(--pen)" strokeWidth="3" strokeLinecap="round" />
      <circle cx={from[0]} cy={from[1]} r="4.5" fill="currentColor" />
      <circle cx={to[0]} cy={to[1]} r="4.5" fill="currentColor" />
    </svg>
  );
}

/** What was said, and the line it became, joined by a thread (spec 038, canvas row 10). A fixed, made-up picture. */
export function TraceExample() {
  return (
    <section aria-label={copy.label} className="mt-12 overflow-x-clip text-foreground desk:mt-0">
      <p className="mb-4 text-muted-foreground">{copy.label}</p>
      <div className="relative">
        <div className="w-[250px] border border-foreground bg-[var(--sheet)] px-4 py-3 desk:w-[290px]">
          <p className="text-[15px] leading-[1.3] text-muted-foreground">{copy.said}</p>
          <p className="font-hand text-[27px] leading-[1.1]">{copy.words}</p>
        </div>
        <div className="mt-[92px] border border-foreground bg-[var(--sheet)] px-6 py-6 desk:ml-8">
          <p className="text-[19px] leading-[1.45] desk:text-[21px]">{copy.line}</p>
        </div>
        <Thread className="desk:hidden max-[359px]:hidden" path="M226 40 C330 62 318 116 250 128 S176 150 196 176" from={[226, 40]} to={[196, 176]} />
        {/* The smallest phones leave 272px: the same thread with a narrower bow. */}
        <Thread className="min-[360px]:hidden" path="M226 40 C284 62 274 116 236 128 S176 150 196 176" from={[226, 40]} to={[196, 176]} />
        <Thread className="hidden desk:block" path="M264 40 C390 62 372 116 290 128 S220 150 240 176" from={[264, 40]} to={[240, 176]} />
      </div>
    </section>
  );
}
