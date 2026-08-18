(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.TimerCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MINUTE = 60 * 1000;
  const DEFAULT_DURATIONS = Object.freeze(
    Array.from({ length: 15 }, (_, index) => index + 1),
  );

  function clampMinutes(value) {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed)) return 1;
    return Math.min(999, Math.max(1, parsed));
  }

  function createState(overrides = {}) {
    const selectedMinutes = clampMinutes(overrides.selectedMinutes ?? 8);
    const durations = Array.isArray(overrides.durations)
      ? overrides.durations.slice(0, 15).map(clampMinutes)
      : [...DEFAULT_DURATIONS];

    while (durations.length < 15) durations.push(durations.length + 1);

    return {
      version: 1,
      selectedMinutes,
      durations,
      elapsedMs: Math.max(0, Number(overrides.elapsedMs) || 0),
      elapsedStartedAt: Number.isFinite(overrides.elapsedStartedAt)
        ? overrides.elapsedStartedAt
        : null,
      remainingMs: Math.max(
        0,
        Number.isFinite(overrides.remainingMs)
          ? overrides.remainingMs
          : selectedMinutes * MINUTE,
      ),
      countdownStartedAt: Number.isFinite(overrides.countdownStartedAt)
        ? overrides.countdownStartedAt
        : null,
      running: Boolean(overrides.running),
    };
  }

  function snapshot(state, now = Date.now()) {
    const elapsedDelta =
      state.running && Number.isFinite(state.elapsedStartedAt)
        ? Math.max(0, now - state.elapsedStartedAt)
        : 0;
    const countdownDelta =
      state.running && Number.isFinite(state.countdownStartedAt)
        ? Math.max(0, now - state.countdownStartedAt)
        : 0;

    return {
      elapsedMs: Math.max(0, state.elapsedMs + elapsedDelta),
      remainingMs: Math.max(0, state.remainingMs - countdownDelta),
    };
  }

  function start(state, now = Date.now()) {
    if (state.running) return createState(state);
    return createState({
      ...state,
      running: true,
      elapsedStartedAt: now,
      countdownStartedAt: state.remainingMs > 0 ? now : null,
    });
  }

  function pause(state, now = Date.now()) {
    if (!state.running) return createState(state);
    const current = snapshot(state, now);
    return createState({
      ...state,
      ...current,
      running: false,
      elapsedStartedAt: null,
      countdownStartedAt: null,
    });
  }

  function resetCountdown(state, minutes, now = Date.now()) {
    const current = snapshot(state, now);
    const selectedMinutes = clampMinutes(minutes);
    return createState({
      ...state,
      selectedMinutes,
      elapsedMs: current.elapsedMs,
      elapsedStartedAt: state.running ? now : null,
      remainingMs: selectedMinutes * MINUTE,
      countdownStartedAt: state.running ? now : null,
    });
  }

  function resetStudy(state, now = Date.now(), autoStart = true) {
    return createState({
      ...state,
      elapsedMs: 0,
      elapsedStartedAt: autoStart ? now : null,
      remainingMs: state.selectedMinutes * MINUTE,
      countdownStartedAt: autoStart ? now : null,
      running: autoStart,
    });
  }

  function setElapsed(state, elapsedMs, now = Date.now()) {
    const current = snapshot(state, now);
    const nextElapsedMs = Math.max(0, Math.floor(Number(elapsedMs) || 0));
    return createState({
      ...state,
      ...current,
      elapsedMs: nextElapsedMs,
      elapsedStartedAt: state.running ? now : null,
      countdownStartedAt:
        state.running && current.remainingMs > 0 ? now : null,
    });
  }

  function replaceDuration(state, index, minutes) {
    const durations = [...state.durations];
    if (index >= 0 && index < durations.length) {
      durations[index] = clampMinutes(minutes);
    }
    return createState({ ...state, durations });
  }

  function formatClock(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function countdownPresentation(selectedMinutes, remainingMs) {
    const remaining = Math.max(0, Number(remainingMs) || 0);
    if (remaining <= 0) return { phase: "expired", color: null };
    if (remaining <= 20_000) return { phase: "urgent", color: null };
    if (remaining <= 120_000) return { phase: "warming", color: null };

    const total = clampMinutes(selectedMinutes) * MINUTE;
    const progress = Math.min(
      1,
      Math.max(0, (total - remaining) / Math.max(1, total - 120_000)),
    );
    const red = Math.floor(30 + progress * 40);
    const greenBlue = Math.floor(30 - progress * 30);
    return {
      phase: "progress",
      color: `rgb(${red}, ${greenBlue}, ${greenBlue})`,
    };
  }

  return {
    MINUTE,
    createState,
    snapshot,
    start,
    pause,
    resetCountdown,
    resetStudy,
    setElapsed,
    replaceDuration,
    formatClock,
    countdownPresentation,
  };
});
