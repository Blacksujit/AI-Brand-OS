/** Word lists for the roast summary fact guard (spec 032). Kept apart from logic, like the other word lists. */

/** English number words and their values. "lakh"/"crore" are multipliers used in Indian posts. */
export const NUMBER_WORDS: Readonly<Record<string, number>> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1_000, lakh: 100_000, crore: 10_000_000, million: 1_000_000, billion: 1_000_000_000,
};

/** Words naming where a post went or how it was measured. Each entry lists the forms that count as the same fact. */
export const FACT_WORD_GROUPS: readonly (readonly string[])[] = [
  ["linkedin"],
  ["twitter", "tweet", "tweets", "tweeted", "tweeting"],
  ["threads"],
  ["instagram"],
  ["facebook"],
  ["youtube"],
  ["substack"],
  ["newsletter", "newsletters"],
  ["view", "views", "viewed"],
  ["like", "likes", "liked"],
  ["comment", "comments", "commented"],
  ["reply", "replies", "replied"],
  ["follower", "followers"],
  ["impression", "impressions"],
  ["repost", "reposts", "reposted"],
  ["share", "shares", "shared"],
  ["click", "clicks", "clicked"],
  ["connection", "connections"],
  ["subscriber", "subscribers"],
];
