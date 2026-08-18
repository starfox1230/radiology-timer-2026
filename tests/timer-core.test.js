const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../timer-core");

test("both clocks advance together", () => {
  const started = core.start(core.createState(), 1_000);
  assert.deepEqual(core.snapshot(started, 11_000), {
    elapsedMs: 10_000,
    remainingMs: 470_000,
  });
});

test("resetting the countdown preserves elapsed study time", () => {
  const started = core.start(core.createState(), 1_000);
  const reset = core.resetCountdown(started, 3, 61_000);
  assert.deepEqual(core.snapshot(reset, 71_000), {
    elapsedMs: 70_000,
    remainingMs: 170_000,
  });
});

test("countdown stops at zero while study time continues", () => {
  const started = core.start(core.createState({ selectedMinutes: 1 }), 1_000);
  assert.deepEqual(core.snapshot(started, 121_000), {
    elapsedMs: 120_000,
    remainingMs: 0,
  });
});

test("new study resets both clocks and starts immediately", () => {
  const old = core.createState({ elapsedMs: 500_000, remainingMs: 10_000 });
  const fresh = core.resetStudy(old, 5_000, true);
  assert.deepEqual(core.snapshot(fresh, 8_000), {
    elapsedMs: 3_000,
    remainingMs: 477_000,
  });
});

test("setting elapsed time preserves the countdown and keeps a running study running", () => {
  const started = core.start(core.createState(), 1_000);
  const adjusted = core.setElapsed(started, 3_661_000, 11_000);
  assert.deepEqual(core.snapshot(adjusted, 21_000), {
    elapsedMs: 3_671_000,
    remainingMs: 460_000,
  });
});

test("setting elapsed time while paused stays paused", () => {
  const paused = core.pause(core.start(core.createState(), 1_000), 11_000);
  const adjusted = core.setElapsed(paused, 90_000, 99_000);
  assert.deepEqual(core.snapshot(adjusted, 99_000), {
    elapsedMs: 90_000,
    remainingMs: 470_000,
  });
  assert.equal(adjusted.running, false);
});

test("pause freezes both clocks", () => {
  const started = core.start(core.createState(), 1_000);
  const paused = core.pause(started, 11_000);
  assert.deepEqual(core.snapshot(paused, 99_000), {
    elapsedMs: 10_000,
    remainingMs: 470_000,
  });
});

test("clock formatting grows to hours", () => {
  assert.equal(core.formatClock(0), "00:00");
  assert.equal(core.formatClock(65_000), "01:05");
  assert.equal(core.formatClock(3_661_000), "1:01:01");
});

test("countdown presentation follows the original color phases", () => {
  assert.deepEqual(core.countdownPresentation(8, 480_000), {
    phase: "progress",
    color: "rgb(30, 30, 30)",
  });
  assert.deepEqual(core.countdownPresentation(8, 300_000), {
    phase: "progress",
    color: "rgb(50, 15, 15)",
  });
  assert.equal(core.countdownPresentation(8, 120_000).phase, "warming");
  assert.equal(core.countdownPresentation(8, 20_000).phase, "urgent");
  assert.equal(core.countdownPresentation(8, 0).phase, "expired");
});
