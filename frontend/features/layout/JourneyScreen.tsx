import { useId, type ReactNode } from "react";
import { BirdArt } from "@/features/bird/BirdArt";
import { TabBar } from "@/features/layout/TabBar";
import { JOURNEY_COLUMN } from "@/features/layout/styles";

interface JourneyScreenProps {
  title: string;
  /** One handwritten line above the headline. With it, the headline must fit one line. */
  note?: string | null;
  /** Helper text in the perch, on screens where the bird doesn't stand there. */
  perch?: ReactNode;
  /** A still bird on the first sheet. Off where a screen brings its own moving bird. */
  bird?: boolean;
  /** The first sheet, then the sections. */
  children: ReactNode;
  /** The one main button, with any links above it. */
  dock: ReactNode;
  tabs?: boolean;
}

/** The skeleton of every journey screen (DESIGN.md "Layout"): headline slot, perch, first sheet, sections, dock, tabs. */
export function JourneyScreen({ title, note, perch, bird = false, children, dock, tabs = false }: JourneyScreenProps) {
  return (
    // 61px: the header and its hairline. The dock then reaches the bottom of the window on short screens too.
    <div className="journey flex min-h-[calc(100dvh-61px)] flex-col text-lg leading-6 text-foreground">
      <div className={`${JOURNEY_COLUMN} flex flex-1 flex-col pt-6`}>
        <div className="h-20 md:h-28">
          {note && <p className="truncate font-hand text-[32px] leading-10 text-[var(--pen)] md:leading-[56px]">{note}</p>}
          <h1 className="max-w-[8.6em] text-balance font-display text-[40px] uppercase leading-none text-foreground max-[359px]:text-[36px] max-[359px]:leading-10 md:text-[56px]">
            {title}
          </h1>
        </div>
        <div className="relative flex h-[72px] items-center">
          {perch}
          {bird && (
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="-110 -250 250 256"
              preserveAspectRatio="xMaxYMax meet"
              className="pointer-events-none absolute bottom-0 right-4 h-[72px] w-[70px] overflow-visible md:h-[120px] md:w-[117px]"
            >
              <BirdArt />
            </svg>
          )}
        </div>
        {children}
        <div className={`sticky z-10 -mx-6 mt-auto bg-background px-6 pb-6 pt-4 ${tabs ? "bottom-[57px] md:bottom-0" : "bottom-0"}`}>{dock}</div>
      </div>
      {tabs && <TabBar />}
    </div>
  );
}

/** While the browser's saved work is being read: the tabs stay where they are, and nothing else flashes. */
export function JourneyLoading() {
  return (
    <div aria-busy="true" className="flex min-h-[calc(100dvh-61px)] flex-col">
      <div className="flex-1" />
      <TabBar />
    </div>
  );
}

interface JourneySectionProps {
  title: string;
  /** A link or small buttons at the end of the heading row. */
  action?: ReactNode;
  children: ReactNode;
}

export function JourneySection({ title, action, children }: JourneySectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mt-6">
      <div className="flex min-h-[44px] items-center justify-between gap-4">
        <h2 id={id} className="text-lg font-extrabold leading-6 text-foreground">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
