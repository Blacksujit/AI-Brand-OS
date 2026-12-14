import type { GenericnessReport } from "@/lib/voice/genericness";

const VERDICT_TEXT: Record<GenericnessReport["verdict"], string> = {
  human: "Reads like a person",
  mixed: "Some template smell",
  generic: "Reads like a template",
};

const VERDICT_COLOR: Record<GenericnessReport["verdict"], string> = {
  human: "bg-emerald-500",
  mixed: "bg-amber-500",
  generic: "bg-red-500",
};

interface MeterRowProps {
  title: string;
  report: GenericnessReport;
}

function MeterRow({ title, report }: MeterRowProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sm font-medium">{title}</span>
        <span className="font-mono text-sm">
          {report.score}/100 · <span className="text-muted-foreground">{VERDICT_TEXT[report.verdict]}</span>
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={report.score}
        aria-label={`${title} generic score`}
      >
        <div className={`h-full ${VERDICT_COLOR[report.verdict]}`} style={{ width: `${Math.max(report.score, 2)}%` }} />
      </div>
      {report.signals.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {report.signals.map((signal) => (
            <li key={signal.label} className="rounded-full border border-border/20 px-2 py-0.5 text-xs text-muted-foreground">
              {signal.label}
              {signal.hits.length > 0 && `: ${signal.hits.slice(0, 3).join(", ")}`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface GenericMeterProps {
  before: GenericnessReport;
  after: GenericnessReport;
}

/** Before/after generic-ness score. Lower is better. */
export function GenericMeter({ before, after }: GenericMeterProps) {
  return (
    <section className="rounded-2xl border border-border/10 bg-card p-6" aria-labelledby="meter-title">
      <h3 id="meter-title" className="font-semibold">
        Generic-o-meter <span className="font-normal text-muted-foreground">(lower is better)</span>
      </h3>
      <div className="mt-4 space-y-5">
        <MeterRow title="Your past posts" report={before} />
        <MeterRow title="Your new posts" report={after} />
      </div>
    </section>
  );
}
