/** What the account menu needs from a Supabase user. Fields are untyped there, so each is checked. */
export interface UserLike {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

/** Long enough for real names, short enough that a pasted paragraph can't stretch the header. */
export const FIRST_NAME_MAX = 40;

const FIRST_LETTERS = /^\p{L}+/u;

/**
 * The name to greet someone by: the first word of the Google account name, else the letters
 * that open the email's local part ("meera_k99@" -> "Meera"). Undefined when neither gives a word.
 */
export function firstNameOf(user: UserLike): string | undefined {
  const meta = user.user_metadata ?? {};
  for (const field of ["full_name", "name"]) {
    const value = meta[field];
    const word = typeof value === "string" ? value.trim().split(/\s+/)[0] : "";
    if (word) return word.slice(0, FIRST_NAME_MAX);
  }
  const local = user.email?.split("@")[0] ?? "";
  const letters = FIRST_LETTERS.exec(local)?.[0];
  if (!letters) return undefined;
  return (letters.charAt(0).toUpperCase() + letters.slice(1)).slice(0, FIRST_NAME_MAX);
}
