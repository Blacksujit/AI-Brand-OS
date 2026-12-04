/** Browser-side storage for the access code a paid pack comes with. Shared by the Red Pen flow and the Studio. */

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
