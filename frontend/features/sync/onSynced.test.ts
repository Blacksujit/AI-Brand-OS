import assert from "node:assert/strict";
import { it } from "node:test";
import { onSynced, SYNCED_EVENT } from "@/features/sync/onSynced";

const synced = (key?: string) => new CustomEvent(SYNCED_EVENT, { detail: { key } });
const otherTab = (key: string | null) => Object.assign(new Event("storage"), { key });

it("rereads for its own key and for everything, in this tab and from another", () => {
  const target = new EventTarget();
  let reads = 0;
  const stop = onSynced("facts", () => reads++, target);
  for (const event of [synced("facts"), synced(), otherTab("facts"), otherTab(null)]) target.dispatchEvent(event);
  assert.equal(reads, 4);
  target.dispatchEvent(synced("voice"));
  target.dispatchEvent(otherTab("voice"));
  assert.equal(reads, 4);
  stop();
  target.dispatchEvent(synced("facts"));
  target.dispatchEvent(otherTab("facts"));
  assert.equal(reads, 4);
});
