import type { ReactNode } from "react";

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

export function Price({ inr, per }: { inr: number; per?: string }) {
  return (
    <p>
      <span className="text-4xl font-bold tabular-nums">₹{formatInr(inr)}</span>
      {per && <span className="ml-2 text-muted-foreground">{per}</span>}
    </p>
  );
}

interface PlanRowProps {
  name: string;
  audience?: string;
  summary: string;
  includes?: readonly string[];
  /** The price and its button. */
  children: ReactNode;
}

/** One line of the pricing list (spec 005 ADR-003): who it's for, what's in it, what it costs. */
export function PlanRow({ name, audience, summary, includes = [], children }: PlanRowProps) {
  return (
    <article className="grid gap-x-10 gap-y-5 border-t border-[var(--hairline)] py-10 md:grid-cols-[200px_minmax(0,1fr)_280px]">
      <div>
        <h2 className="text-2xl font-extrabold">{name}</h2>
        {audience && <p className="mt-1 text-sm text-muted-foreground">{audience}</p>}
      </div>
      <div className="max-w-[60ch]">
        <p>{summary}</p>
        {includes.length > 0 && (
          <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
            {includes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
      <div>{children}</div>
    </article>
  );
}
