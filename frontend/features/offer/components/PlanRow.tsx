import type { ReactNode } from "react";

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN").format(amount);
}

export function Price({ inr, per }: { inr: number; per?: string }) {
  return (
    <p>
      <span className="text-4xl font-bold">₹{formatInr(inr)}</span>
      {per && <span className="ml-2 text-muted-foreground">{per}</span>}
    </p>
  );
}

interface PlanRowProps {
  name: string;
  audience?: string;
  summary: string;
  includes?: readonly string[];
  /** The plan to look at first: sits on a sheet with a hard offset shadow. */
  featured?: boolean;
  /** The price and its button. */
  children: ReactNode;
}

/** One line of the pricing list (spec 005 ADR-003): who it's for, what's in it, what it costs. */
export function PlanRow({ name, audience, summary, includes = [], featured = false, children }: PlanRowProps) {
  return (
    <article
      className={`grid gap-x-10 gap-y-5 py-10 md:grid-cols-[200px_minmax(0,1fr)_280px] ${
        featured ? "plan-featured my-6 px-5 sm:px-8" : "border-t border-[var(--hairline)]"
      }`}
    >
      <div>
        <h2 className="font-display text-3xl uppercase">{name}</h2>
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
