"use client";

import { motion, useReducedMotion } from "framer-motion";
import { scoreBand } from "@/lib/roast/band";
import type { RoastResponse } from "@/lib/roast/schema";
import { ScoreDial } from "@/features/roast/components/ScoreDial";
import { ROASTER_COPY } from "@/features/roast/copy";

interface RoastCardProps {
  result: RoastResponse;
}

/** Alternating tilt so the roast lines read like stickers slapped on a wall. */
const STICKER_TILT = ["-rotate-1", "rotate-1", "-rotate-[0.5deg]"] as const;
const STAGGER_S = 0.25;

/** The verdict: score dial, band, headline, roast lines and the plain translation. */
export function RoastCard({ result }: RoastCardProps) {
  const reduceMotion = useReducedMotion();
  const band = scoreBand(result.score);
  const { headline, lines, translation } = result.roast;

  return (
    <div className="grid items-center gap-10 md:grid-cols-[auto_1fr]">
      <div className="flex flex-col items-center gap-3">
        <ScoreDial score={result.score} color={band.color} />
        <p className="rounded-full px-4 py-1.5 text-sm font-bold text-[#141413]" style={{ backgroundColor: band.color }}>
          {band.emoji} {band.title}
        </p>
      </div>

      <div>
        <h3 className="text-2xl font-extrabold leading-tight sm:text-3xl">&ldquo;{headline}&rdquo;</h3>
        <ul className="mt-6 space-y-3">
          {lines.map((line, index) => (
            <motion.li
              key={`${index}-${line}`}
              initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.6 + index * STAGGER_S, duration: 0.3 }}
              className={`rounded-xl bg-[#F3F0EE] px-4 py-3 font-medium text-[#141413] shadow-[4px_4px_0_0_rgba(0,0,0,0.35)] ${
                STICKER_TILT[index % STICKER_TILT.length]
              }`}
            >
              {line}
            </motion.li>
          ))}
        </ul>
        <p className="mt-6 text-[#F3F0EE]/70">
          <span className="font-mono text-xs uppercase tracking-widest text-[#F3F0EE]/50">
            {ROASTER_COPY.translationLabel}
          </span>
          <span className="mt-1 block text-lg italic text-[#F3F0EE]">{translation}</span>
        </p>
        {result.source === "fallback" && <p className="mt-4 text-xs text-[#F3F0EE]/50">{ROASTER_COPY.fallbackNote}</p>}
      </div>
    </div>
  );
}
