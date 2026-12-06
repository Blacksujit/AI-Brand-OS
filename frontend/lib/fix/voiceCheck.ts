import type { VoiceCheck } from "@/lib/fix/grounded";
import { voiceBaseline, type RewriteVoice } from "@/lib/voice/fingerprint";
import { DEFAULT_VOICE_METRICS } from "@/lib/voice/metrics";

/** The voice a request carries, with a baseline from the exemplars the server received, never from a client-sent number. */
export function voiceCheckFor(voice: RewriteVoice | undefined): VoiceCheck | undefined {
  const baseline = voice ? voiceBaseline(voice.exemplars, DEFAULT_VOICE_METRICS) : null;
  return voice && baseline !== null ? { voice, baseline, score: DEFAULT_VOICE_METRICS.genericScore } : undefined;
}
