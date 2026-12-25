"use client";

import type { ReactNode } from "react";
import { useDesk } from "@/features/layout/useDesk";

interface JourneyActionsProps {
  /** The one main button. It sets its own width: `w-full desk:w-auto`. */
  button: ReactNode;
  /** Small actions, each a JOURNEY_LINK. */
  links?: ReactNode;
}

/** The main button and its links: links above it in the dock, after it on a desk. The tab order follows what is seen. */
export function JourneyActions({ button, links }: JourneyActionsProps) {
  const desk = useDesk();
  const row = links && <div className="flex flex-wrap gap-x-6 desk:gap-x-8">{links}</div>;
  return (
    <div className="desk:flex desk:flex-wrap desk:items-center desk:gap-x-8 desk:gap-y-2">
      {!desk && row}
      {button}
      {desk && row}
    </div>
  );
}
