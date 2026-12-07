/** What the speaker reads when a recording doesn't become text. Data only; one line each: what was wrong, what to do. */
export const TALK_MESSAGES = {
  badAudio: "We can't read that recording. Record it again, or type instead.",
  tooBig: "That recording is too large. Record a shorter one, or type instead.",
  notHeard: "We didn't hear any words. Check your microphone and try again, or type instead.",
  limit: "That's all the recordings for today. You can still type.",
  offline: "Recording is offline right now. You can still type.",
  failed: "We couldn't turn that into text. Try again, or type instead.",
  micRefused: "Your browser blocked the microphone. Allow it in the site settings, or type instead.",
  micMissing: "We couldn't find a microphone. Connect one, or type instead.",
  micFailed: "The microphone stopped working. Close other apps that use it and try again, or type instead.",
  tooShort: "That's too short for a post. Add a sentence or two, or record it again.",
  unreadable: "We can't make a post out of this. Correct the text, or record it again.",
  abuse: "We don't write posts that attack people. Change the text, or record it again.",
} as const;

/** Why a confirmed transcript was refused, or null when the server's own message fits (an outage, say). */
export function spokenRefusal(status: number, reason?: string): string | null {
  if (status === 400) return TALK_MESSAGES.tooShort;
  if (status !== 422) return null;
  return reason === "abuse" ? TALK_MESSAGES.abuse : TALK_MESSAGES.unreadable;
}
