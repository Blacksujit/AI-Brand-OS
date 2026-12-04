"use client";

import { useEffect, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";

interface ScoreDialProps {
  score: number;
  color: string;
}

const RADIUS = 80;
const STROKE = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const DURATION_S = 1.2;

/** Ring gauge that counts up to the score. Respects reduced-motion preferences. */
export function ScoreDial({ score, color }: ScoreDialProps) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? score : 0);

  useEffect(() => {
    if (reduceMotion) {
      setShown(score);
      return;
    }
    const controls = animate(0, score, {
      duration: DURATION_S,
      ease: "easeOut",
      onUpdate: (value) => setShown(Math.round(value)),
    });
    return () => controls.stop();
  }, [score, reduceMotion]);

  const size = (RADIUS + STROKE) * 2;
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Slop score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={STROKE} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - score / 100) }}
          transition={{ duration: reduceMotion ? 0 : DURATION_S, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-6xl font-extrabold tabular-nums leading-none">{shown}</span>
        <span className="mt-1 text-sm opacity-60">/ 100 slop</span>
      </div>
    </div>
  );
}
