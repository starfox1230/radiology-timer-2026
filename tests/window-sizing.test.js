const test = require("node:test");
const assert = require("node:assert/strict");
const sizing = require("../window-sizing");

test("hiding controls removes their row from the window", () => {
  assert.deepEqual(sizing.sizingForControlVisibility(390, false), {
    minHeight: 220,
    height: 322,
  });
});

test("showing controls restores their row and respects the minimum", () => {
  assert.deepEqual(sizing.sizingForControlVisibility(220, true), {
    minHeight: 300,
    height: 300,
  });
});
