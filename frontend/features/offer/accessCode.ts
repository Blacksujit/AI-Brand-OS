/** Browser-side storage for the access code that comes with a paid plan. Shared by the Red Pen flow and the Studio. */

const ACCESS_CODE_STORAGE_KEY = "brandos.accessCode";
/** Fired on window when a different code is saved, so the header stops showing the old plan. */
export const ACCESS_CODE_CHANGED = "plainspoke:access-code";

export function loadAccessCode(): string {
  try {
    return window.localStorage.getItem(ACCESS_CODE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveAccessCode(code: string): void {
  const changed = loadAccessCode() !== code;
  try {
    window.localStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
    if (changed) window.dispatchEvent(new Event(ACCESS_CODE_CHANGED));
  } catch {
    // Storage blocked (private mode): the code still works for this page view.
  }
}

export function forgetAccessCode(): void {
  try {
    window.localStorage.removeItem(ACCESS_CODE_STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was saved.
  }
}
