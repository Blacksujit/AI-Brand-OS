/** Tells the sync layer that a stored key changed on this device (spec 034 section 9). Browser only. */
export const SAVED_EVENT = "plainspoke:saved";

export function notifySaved(key: string): void {
  window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: { key } }));
}
