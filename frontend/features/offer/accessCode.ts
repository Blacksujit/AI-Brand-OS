/** Browser-side storage for the access code that comes with a paid plan. Shared by the Red Pen flow and the Studio. */

const ACCESS_CODE_STORAGE_KEY = "brandos.accessCode";

export function loadAccessCode(): string {
  try {
    return window.localStorage.getItem(ACCESS_CODE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveAccessCode(code: string): void {
  try {
    window.localStorage.setItem(ACCESS_CODE_STORAGE_KEY, code);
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
