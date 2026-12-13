/** How long a wait stays on one named stage before moving to the next. */
export const STAGE_MS = 3500;

/**
 * Which stage a wait is on after `elapsedMs`. The requests report no progress, so this is time only: it moves down
 * the list and holds on the last stage, and the screen never marks a stage as finished.
 */
export function activeStage(elapsedMs: number, stageCount: number, stageMs: number = STAGE_MS): number {
  if (stageCount <= 0) return 0;
  const index = Math.floor(Math.max(0, elapsedMs) / stageMs);
  return Math.min(index, stageCount - 1);
}
