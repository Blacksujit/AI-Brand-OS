// Run: node --import ./test/alias.mjs --test test/syncKeys.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { VAULT_STORAGE_KEY } from "@/features/vault/useFactVault";
import { VOICE_STORAGE_KEY } from "@/features/voice/useVoiceProfile";
import { SAVED_EVENT } from "@/features/sync/notifySaved";
import { VAULT_KEY, VOICE_KEY } from "@/lib/sync/client";

// The sync layer finds data by key string; if a hook renames its key, sync would silently stop covering it.
test("the sync engine's keys are the hooks' storage keys", () => {
  assert.equal(VAULT_KEY, VAULT_STORAGE_KEY);
  assert.equal(VOICE_KEY, VOICE_STORAGE_KEY);
});

test("the saved event name is the one the spec and SyncMount use", () => {
  assert.equal(SAVED_EVENT, "plainspoke:saved");
});
