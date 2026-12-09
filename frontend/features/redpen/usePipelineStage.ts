"use client";

import { useEffect, useState } from "react";
import { activeStage, STAGE_MS } from "@/lib/flow/stages";

/** Index of the named stage a running wait is on; restarts from the first stage each time the component mounts. */
export function usePipelineStage(stageCount: number): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Date.now() - started), 500);
    return () => window.clearInterval(timer);
  }, []);
  return activeStage(elapsed, stageCount, STAGE_MS);
}
