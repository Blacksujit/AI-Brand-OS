"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { notifySaved } from "@/features/sync/notifySaved";
import { onSynced } from "@/features/sync/onSynced";
import { activePersonKey } from "@/features/people/activeKey";
import {
  buildVoiceProfile,
  parseVoiceProfile,
  VOICE_LIMITS,
  voicePostsProblem,
  type VoiceProfile,
} from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";
import type { VoiceSaveProblem } from "@/features/voice/copy";

export const VOICE_STORAGE_KEY = "plainspoke-voice";

export interface VoiceProfileState {
  profile: VoiceProfile | null;
  maxPosts: number;
  /** Builds and stores a profile. A posts problem blocks the save; "notStored" keeps it for this visit. */
  save(posts: readonly string[]): VoiceSaveProblem | null;
  clear(): void;
}

/** The author's voice profile in localStorage. Pro (an access code) allows more posts. */
export function useVoiceProfile(hasAccessCode: boolean): VoiceProfileState {
  const storeRef = useRef<JsonStore<VoiceProfile> | null>(null);
  const [profile, setProfile] = useState<VoiceProfile | null>(null);
  // The browser refused the last save: that profile exists only here, so a re-read must not replace it.
  const onlyHere = useRef(false);
  const maxPosts = hasAccessCode ? VOICE_LIMITS.proPosts : VOICE_LIMITS.freePosts;

  // Created after mount: window does not exist during server rendering.
  useEffect(() => {
    const key = activePersonKey(VOICE_STORAGE_KEY);
    const store = new LocalJsonStore(window.localStorage, key, parseVoiceProfile, notifySaved);
    storeRef.current = store;
    setProfile(store.load());
    return onSynced(key, () => {
      if (!onlyHere.current) setProfile(store.load());
    });
  }, []);

  const save = useCallback(
    (posts: readonly string[]): VoiceSaveProblem | null => {
      const problem = voicePostsProblem(posts, maxPosts);
      if (problem) return problem;
      const next = buildVoiceProfile(posts, new Date().toISOString(), DEFAULT_VOICE_METRICS);
      setProfile(next);
      onlyHere.current = !storeRef.current?.save(next);
      return onlyHere.current ? "notStored" : null;
    },
    [maxPosts],
  );

  const clear = useCallback((): void => {
    storeRef.current?.clear();
    onlyHere.current = false;
    setProfile(null);
  }, []);

  return { profile, maxPosts, save, clear };
}
