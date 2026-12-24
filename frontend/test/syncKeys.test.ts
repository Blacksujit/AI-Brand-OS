// Run: node --import ./test/alias.mjs --test test/syncKeys.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { VAULT_STORAGE_KEY } from "@/features/vault/useFactVault";
import { VOICE_STORAGE_KEY } from "@/features/voice/useVoiceProfile";
import { SAVED_EVENT } from "@/features/sync/notifySaved";
import { VAULT_KEY, VOICE_KEY } from "@/lib/sync/client";
import { RECENT_POSTS_STORAGE_KEY } from "@/features/posts/useRecentPosts";
import { PERSON_LOCAL_KEYS, PERSON_TAB_KEYS } from "@/features/people/usePeople";

// The sync layer finds data by key string; if a hook renames its key, sync would silently stop covering it.
test("the sync engine's keys are the hooks' storage keys", () => {
  assert.equal(VAULT_KEY, VAULT_STORAGE_KEY);
  assert.equal(VOICE_KEY, VOICE_STORAGE_KEY);
});

// Removing a client clears exactly these keys; a per-person store missing here would outlive the client (spec 036).
test("removing a person clears their vault, voice and recent posts", () => {
  assert.deepEqual([...PERSON_LOCAL_KEYS].sort(), [RECENT_POSTS_STORAGE_KEY, VAULT_STORAGE_KEY, VOICE_STORAGE_KEY].sort());
});

test("removing a person clears everything of theirs in the tab", () => {
  for (const key of ["plainspoke.flow", "plainspoke.homeDraft", "plainspoke.pickedFacts", "plainspoke.unsavedFacts"]) {
    assert.ok((PERSON_TAB_KEYS as readonly string[]).includes(key), key);
  }
});

test("the saved event name is the one the spec and SyncMount use", () => {
  assert.equal(SAVED_EVENT, "plainspoke:saved");
});
