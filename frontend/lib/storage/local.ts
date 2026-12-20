/**
 * Browser storage port for Track A (spec 05 §5): the voice profile now, the fact vault next.
 * Pure: storage and the parser are injected, so node:test runs it with a fake.
 */

/** The part of `Storage` this needs; `window.localStorage` satisfies it. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface JsonStore<T> {
  load(): T | null;
  /** False when the browser refused the write (quota, private mode). */
  save(value: T): boolean;
  clear(): void;
}

/** One JSON value under one key. Corrupt or invalid data loads as null rather than throwing. */
export class LocalJsonStore<T> implements JsonStore<T> {
  private readonly storage: KeyValueStorage;
  private readonly key: string;
  private readonly parse: (raw: unknown) => T | null;
  private readonly onSaved: ((key: string) => void) | undefined;

  // Plain assignments, not parameter properties: node --test strips types only.
  /** `onSaved` runs after each successful save or clear (sync listens to it); a throwing listener never fails the write. */
  constructor(storage: KeyValueStorage, key: string, parse: (raw: unknown) => T | null, onSaved?: (key: string) => void) {
    this.storage = storage;
    this.key = key;
    this.parse = parse;
    this.onSaved = onSaved;
  }

  load(): T | null {
    try {
      const text = this.storage.getItem(this.key);
      return text === null ? null : this.parse(JSON.parse(text));
    } catch {
      return null;
    }
  }

  save(value: T): boolean {
    try {
      this.storage.setItem(this.key, JSON.stringify(value));
    } catch {
      return false;
    }
    this.notify();
    return true;
  }

  private notify(): void {
    try {
      this.onSaved?.(this.key);
    } catch {
      // A listener's problem is not a storage problem.
    }
  }

  clear(): void {
    try {
      this.storage.removeItem(this.key);
    } catch {
      // Storage unavailable: nothing to clear.
      return;
    }
    this.notify();
  }
}
