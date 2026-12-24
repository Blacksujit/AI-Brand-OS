"use client";

import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { BirdStage, Scene } from "@/features/bird/birdStage";
import { useBirdScene, type BirdRefs } from "@/features/bird/useBirdScene";
import { journeyBird } from "@/features/layout/bird";
import { FIRST_DRAFT_SCENE, nextDraftScene, type DraftScene } from "@/features/home/draftScene";

/** The bird flies to this many marks; the rest are struck together, so a long draft doesn't take a minute. */
const VISITS = 3;

interface DraftBird {
  bird: BirdRefs<HTMLDivElement>;
  scene: DraftScene;
  noteRef: RefObject<HTMLSpanElement | null>;
  /** False when the draft fills the sheet and the note would sit on its words. */
  noteFits: boolean;
  /** For LivePenInput: the marks for this text are on the sheet now. */
  onMarked: (text: string, marks: number) => void;
}

/** The bird over the first draft box: "start here" on an empty sheet, ink through a pasted draft. */
export function useDraftBird(desk: boolean): DraftBird {
  const [scene, setScene] = useState(FIRST_DRAFT_SCENE);
  const [crowded, setCrowded] = useState<number | null>(null);
  const noteRef = useRef<HTMLSpanElement>(null);
  const onMarked = useCallback((text: string, marks: number) => setScene((shown) => nextDraftScene(shown, text, marks)), []);

  const bird = useBirdScene<HTMLDivElement>({
    scene: String(scene.id),
    ...journeyBird(desk),
    load: () => (stage: BirdStage): Scene => {
      const note = noteRef.current ? stage.write(noteRef.current) : [];
      if (scene.kind !== "marks") return { steps: note };
      const marks = [...(bird.stageRef.current?.querySelectorAll("mark") ?? [])];
      const linesOf = (some: readonly Element[]) => some.flatMap((mark) => stage.lines(mark));
      return { steps: [...stage.strike(linesOf(marks.slice(0, VISITS))), stage.strikeAtOnce(linesOf(marks.slice(VISITS))), ...note] };
    },
  });

  const { stageRef } = bird;
  useLayoutEffect(() => {
    if (scene.kind !== "marks") return;
    const measure = (): void => {
      const note = noteRef.current;
      const lastWords = stageRef.current?.querySelector("[data-draft-mirror]")?.lastElementChild;
      if (note && lastWords && lastWords.getBoundingClientRect().bottom > note.getBoundingClientRect().top) setCrowded(scene.id);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [scene.id, scene.kind, stageRef]);

  return { bird, scene, noteRef, noteFits: crowded !== scene.id, onMarked };
}
