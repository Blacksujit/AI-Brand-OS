/**
 * Word lists for the junk filter. Data only, lower case, whole words; extend freely.
 * Common 4+-letter words come from VOICE_STOPWORDS and are joined in lib/gate/defaults.ts, not repeated here.
 */

/** Short English function words that almost every English post uses. */
export const GATE_FUNCTION_WORDS: readonly string[] = [
  "a", "all", "am", "an", "and", "any", "are", "as", "at", "be", "but", "by", "can", "day", "did", "do", "for",
  "get", "got", "had", "has", "he", "her", "his", "how", "i", "if", "in", "is", "it", "its", "me", "my", "new",
  "no", "not", "now", "of", "off", "on", "one", "or", "our", "out", "own", "she", "so", "the", "to", "too",
  "two", "up", "us", "was", "way", "we", "who", "why", "yes", "you",
];

/** Insults aimed at people. Kept short: a missed insult is acceptable, a refused real post is not (FR-004). */
// Not "stupid" or "dumb": real posts use them about ideas and mistakes. "idiot" is in a real post
// (fixtures/post-called-idiot.txt) only un-aimed, which the abuse rule leaves alone.
export const GATE_INSULTS: readonly string[] = [
  "idiot", "idiots", "moron", "morons", "loser", "losers", "scum", "trash", "garbage", "pathetic",
  "retard", "retards",
];

/** Letter rows of a QWERTY keyboard; tokens typed along a row ("asdf", "poiuy") are mash, not words. */
export const GATE_KEY_ROWS: readonly string[] = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** Words that aim a phrase at the reader or a group ("you are …", "people are …"). */
export const GATE_TARGETS: readonly string[] = [
  "you", "u", "y'all", "yall", "everyone", "everybody", "people", "guys", "folks",
];
