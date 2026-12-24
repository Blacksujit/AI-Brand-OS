import type { ReactNode } from "react";

/** Helper text where the bird would stand. On a desk it sits beside the headline, so it takes the right-hand third. */
export function StepPerch({ children }: { children: ReactNode }) {
  return <p className="text-base leading-6 text-muted-foreground desk:mb-6 desk:w-96 desk:text-lg desk:leading-6">{children}</p>;
}
