/** Pure scoring for the judge eval (spec 015 US3). No I/O, so it is unit-tested. */

export type Label = "generic" | "mixed" | "specific";

export interface Labelled {
  id: string;
  label: Label;
  /** Phrases a careful reader would strike, copied from the post. */
  struck: string[];
}

export interface Prediction {
  id: string;
  label: Label;
  spans: string[];
}

export const GATE = { minGainPoints: 15, maxFlipShare: 0.1 } as const;

/** The rule score on the judge's three-way scale, using the same cut points as the score bands. */
export function ruleLabel(score: number): Label {
  if (score >= 45) return "generic";
  if (score >= 20) return "mixed";
  return "specific";
}

const norm = (text: string): string => text.toLowerCase().replace(/\s+/g, " ").trim();

/** Two spans agree when one holds the other: the judge may pick a wider or narrower piece than the labeller. */
export function spansOverlap(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  return x.length > 0 && y.length > 0 && (x.includes(y) || y.includes(x));
}

export interface Report {
  posts: number;
  agreement: number;
  precision: number;
  recall: number;
  wrong: string[];
}

export function report(truth: readonly Labelled[], predictions: readonly Prediction[]): Report {
  const byId = new Map(predictions.map((p) => [p.id, p]));
  let agree = 0;
  let predicted = 0;
  let predictedHit = 0;
  let labelled = 0;
  let labelledHit = 0;
  const wrong: string[] = [];
  for (const item of truth) {
    const guess = byId.get(item.id);
    if (!guess) throw new Error(`No prediction for post ${item.id}`);
    if (guess.label === item.label) agree++;
    else wrong.push(`${item.id}: said ${guess.label}, labelled ${item.label}`);
    predicted += guess.spans.length;
    predictedHit += guess.spans.filter((s) => item.struck.some((t) => spansOverlap(s, t))).length;
    labelled += item.struck.length;
    labelledHit += item.struck.filter((t) => guess.spans.some((s) => spansOverlap(s, t))).length;
  }
  const ratio = (n: number, d: number): number => (d === 0 ? 1 : n / d);
  return {
    posts: truth.length,
    agreement: ratio(agree, truth.length),
    precision: ratio(predictedHit, predicted),
    recall: ratio(labelledHit, labelled),
    wrong,
  };
}

/** Share of posts whose label changed between repeated runs of the same judge. */
export function flipShare(runs: readonly (readonly Prediction[])[]): number {
  const labels = new Map<string, Set<Label>>();
  for (const run of runs) for (const p of run) labels.set(p.id, (labels.get(p.id) ?? new Set()).add(p.label));
  if (labels.size === 0) return 0;
  return [...labels.values()].filter((set) => set.size > 1).length / labels.size;
}

/** The ship decision from the spec: judge beats the rules by 15 points and stays stable. */
export function verdict(rules: Report, judge: Report, flips: number): { ship: boolean; reasons: string[] } {
  const gain = (judge.agreement - rules.agreement) * 100;
  const reasons: string[] = [];
  if (gain < GATE.minGainPoints) reasons.push(`gain ${gain.toFixed(1)} points, needs ${GATE.minGainPoints}`);
  if (flips > GATE.maxFlipShare) reasons.push(`${(flips * 100).toFixed(0)}% of posts changed label between runs, max ${GATE.maxFlipShare * 100}%`);
  return { ship: reasons.length === 0, reasons };
}
