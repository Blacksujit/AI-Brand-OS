import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { firstPostsFree, initialOf, LOGIN_COPY, planLine } from "@/features/auth/copy";

describe("planLine", () => {
  it("counts free posts left", () => {
    assert.equal(planLine({ plan: "free", remaining: 2, limit: 3 }), "Free · 2 of 3 posts left");
    assert.equal(planLine({ plan: "free", remaining: 1, limit: 1 }), "Free · 1 of 1 post left");
  });

  it("says plainly when the free rewrites are used up", () => {
    assert.equal(planLine({ plan: "free", remaining: 0, limit: 3 }), "Free · all 3 posts used");
  });

  it("shows the last Pro day as a calendar day, whatever the reader's time zone", () => {
    assert.equal(planLine({ plan: "pro", remaining: 186, limit: 200, expiresOn: "2027-01-17" }), "Pro until Sun 17 Jan");
  });

  it("falls back to the count for a Pro code with no end date", () => {
    assert.equal(planLine({ plan: "pro", remaining: 186, limit: 200, expiresOn: null }), "Pro · 186 of 200 posts left");
  });

  it("names an expired code and omits an unknown allowance", () => {
    assert.equal(planLine({ plan: "expired" }), "Your Pro code has ended");
    assert.equal(planLine(null), null);
  });
});

describe("the sign-in offer", () => {
  it("names the free posts, one or many", () => {
    assert.equal(firstPostsFree(3), "Your first 3 posts are free.");
    assert.equal(firstPostsFree(1), "Your first post is free.");
  });

  it("says a failed Google sign-in lost nothing", () => {
    assert.equal(LOGIN_COPY.problems.failed, "Google sign-in didn't finish. Nothing was lost. Try again.");
  });
});

describe("initialOf", () => {
  it("takes the first letter of the name, else of the email", () => {
    assert.equal(initialOf("asha", "x@y.z"), "A");
    assert.equal(initialOf(null, "ravi@example.com"), "R");
    assert.equal(initialOf(null, null), "");
  });
});
