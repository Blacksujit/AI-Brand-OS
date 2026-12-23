// Run: node --import ./test/alias.mjs --test features/home/draftScene.test.ts
// The bird marks a pasted draft, and never interrupts someone typing (spec 038 T14).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_DRAFT_SCENE, nextDraftScene } from "@/features/home/draftScene";

const DRAFT = "It was a real game changer for our team.";
const pasted = nextDraftScene(FIRST_DRAFT_SCENE, DRAFT, 1);

test("a pasted draft is marked", () => {
  assert.deepEqual(pasted, { id: 1, kind: "marks", text: DRAFT, marks: 1 });
});

test("a pasted draft with nothing to cut gets no marks scene", () => {
  assert.equal(nextDraftScene(FIRST_DRAFT_SCENE, "We closed the books in 4 days.", 0).kind, "still");
});

test("typing a whole draft letter by letter keeps one quiet scene, even past a marked phrase", () => {
  let scene = FIRST_DRAFT_SCENE;
  for (let end = 1; end <= DRAFT.length; end++) {
    scene = nextDraftScene(scene, DRAFT.slice(0, end), end > 26 ? 1 : 0);
    assert.equal(scene.kind, "still");
    assert.equal(scene.id, 1);
  }
});

test("the first edit after the marks clears them; the next edits change nothing more", () => {
  const edited = nextDraftScene(pasted, `${DRAFT}!`, 1);
  assert.deepEqual([edited.kind, edited.id], ["still", 2]);
  assert.equal(nextDraftScene(edited, `${DRAFT}!!`, 1).id, 2);
});

test("a second draft pasted over the first is marked again, even when it is shorter", () => {
  const second = nextDraftScene(pasted, "Thrilled to share our journey.", 2);
  assert.deepEqual([second.kind, second.id], ["marks", 2]);
});

test("a long cut is not a paste", () => {
  assert.equal(nextDraftScene(pasted, "It was a real game changer", 1).kind, "still");
});

test("an emptied box invites a draft again", () => {
  const cleared = nextDraftScene(pasted, "", 0);
  assert.deepEqual([cleared.kind, cleared.id], ["empty", 2]);
});

test("the same text is the same scene, so nothing plays twice", () => {
  assert.equal(nextDraftScene(pasted, DRAFT, 1), pasted);
});
