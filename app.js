(function () {
  "use strict";

  const STORAGE_KEY = "radiology-timer-2026-state";
  const core = window.TimerCore;
  const elapsedDisplay = document.querySelector("#elapsed-display");
  const countdownDisplay = document.querySelector("#countdown-display");
  const elapsedCard = document.querySelector("#elapsed-card");
  const countdownCard = document.querySelector("#countdown-card");
  const toggleButton = document.querySelector("#toggle-button");
  const controlsVisibilityButton = document.querySelector(
    "#controls-visibility-button",
  );
  const durationOverlay = document.querySelector("#duration-overlay");
  const durationGrid = document.querySelector("#duration-grid");
  const studyOverlay = document.querySelector("#study-overlay");
  const elapsedEditOverlay = document.querySelector("#elapsed-edit-overlay");
  const elapsedHoursInput = document.querySelector("#elapsed-hours");
  const elapsedMinutesInput = document.querySelector("#elapsed-minutes");
  const elapsedSecondsInput = document.querySelector("#elapsed-seconds");
  const applyElapsedEditButton = document.querySelector("#apply-elapsed-edit");
  const cancelElapsedEditButton = document.querySelector("#cancel-elapsed-edit");
  const restartStudyButton = document.querySelector("#restart-study");
  const cancelStudyButton = document.querySelector("#cancel-study");
  const minimizeButton = document.querySelector("#minimize-button");
  const closeButton = document.querySelector("#close-button");

  let state = loadState();
  let controlsVisible = localStorage.getItem("controls-visible") !== "false";
  let editingIndex = null;
  let holdTimer = null;
  let didLongPress = false;
  let elapsedHoldTimer = null;
  let didElapsedLongPress = false;

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return core.createState(stored || {});
    } catch {
      return core.createState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function icon(name) {
    document.body.dataset.control = name;
  }

  function render() {
    const current = core.snapshot(state);
    elapsedDisplay.textContent = core.formatClock(current.elapsedMs);
    countdownDisplay.textContent = core.formatClock(current.remainingMs);
    document.body.classList.toggle("is-running", state.running);

    const presentation = core.countdownPresentation(
      state.selectedMinutes,
      current.remainingMs,
    );
    countdownCard.classList.remove("warming", "urgent", "expired");
    countdownCard.style.removeProperty("background-color");
    if (presentation.phase === "progress") {
      countdownCard.style.backgroundColor = presentation.color;
    } else {
      countdownCard.classList.add(presentation.phase);
    }

    icon(state.running ? "pause" : "play");
  }

  function applyControlsVisibility(resizeWindow) {
    document.body.classList.toggle("controls-hidden", !controlsVisible);
    controlsVisibilityButton.setAttribute(
      "aria-label",
      controlsVisible ? "Hide play and pause control" : "Show play and pause control",
    );
    localStorage.setItem("controls-visible", String(controlsVisible));
    if (resizeWindow) window.desktop?.setControlsVisible(controlsVisible);
  }

  function toggleRunning() {
    state = state.running ? core.pause(state) : core.start(state);
    saveState();
    render();
  }

  function openOverlay(overlay) {
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("visible"));
  }

  function closeOverlay(overlay) {
    overlay.classList.remove("visible");
    window.setTimeout(() => {
      if (!overlay.classList.contains("visible")) overlay.hidden = true;
    }, 150);
  }

  function buildDurationGrid() {
    durationGrid.replaceChildren();
    state.durations.forEach((minutes, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "duration-choice";
      button.textContent = minutes;
      button.setAttribute("aria-label", `${minutes} minutes`);
      if (minutes === state.selectedMinutes) button.classList.add("selected");

      button.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        didLongPress = false;
        clearTimeout(holdTimer);
        holdTimer = window.setTimeout(() => {
          didLongPress = true;
          editDuration(button, index);
        }, 650);
      });
      for (const eventName of ["pointerup", "pointercancel", "pointerleave"]) {
        button.addEventListener(eventName, () => clearTimeout(holdTimer));
      }
      button.addEventListener("click", () => {
        if (didLongPress || editingIndex !== null) return;
        state = core.resetCountdown(state, minutes);
        saveState();
        closeOverlay(durationOverlay);
        render();
      });
      durationGrid.append(button);
    });
  }

  function editDuration(button, index) {
    if (editingIndex !== null) return;
    editingIndex = index;
    button.classList.add("editing");
    const input = document.createElement("input");
    input.type = "number";
    input.min = "1";
    input.max = "999";
    input.value = String(state.durations[index]);
    input.setAttribute("aria-label", "Custom minutes");
    button.replaceChildren(input);
    input.focus();
    input.select();

    const finish = (save) => {
      if (editingIndex === null) return;
      if (save) state = core.replaceDuration(state, index, input.value);
      editingIndex = null;
      saveState();
      buildDurationGrid();
    };
    input.addEventListener("click", (event) => event.stopPropagation());
    input.addEventListener("blur", () => finish(true), { once: true });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") input.blur();
      if (event.key === "Escape") finish(false);
    });
  }

  function clearElapsedHold() {
    window.clearTimeout(elapsedHoldTimer);
    elapsedHoldTimer = null;
  }

  function openElapsedEditor() {
    const current = core.snapshot(state);
    const totalSeconds = Math.floor(current.elapsedMs / 1000);
    elapsedHoursInput.value = String(Math.floor(totalSeconds / 3600));
    elapsedMinutesInput.value = String(Math.floor((totalSeconds % 3600) / 60));
    elapsedSecondsInput.value = String(totalSeconds % 60);
    openOverlay(elapsedEditOverlay);
    elapsedHoursInput.focus();
    elapsedHoursInput.select();
  }

  function closeElapsedEditor() {
    didElapsedLongPress = false;
    closeOverlay(elapsedEditOverlay);
  }

  function readElapsedTime() {
    const values = [
      { input: elapsedHoursInput, maximum: Number.POSITIVE_INFINITY },
      { input: elapsedMinutesInput, maximum: 59 },
      { input: elapsedSecondsInput, maximum: 59 },
    ];
    const parts = values.map(({ input, maximum }) => {
      if (input.value.trim() === "") return null;
      const value = Number(input.value);
      if (!Number.isInteger(value) || value < 0 || value > maximum) return null;
      return value;
    });
    if (parts.some((value) => value === null)) return null;
    return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
  }

  function applyElapsedEdit() {
    const elapsedMs = readElapsedTime();
    if (elapsedMs === null) {
      window.alert("Enter a valid time: hours 0 or more, and minutes and seconds from 0 to 59.");
      return;
    }
    state = core.setElapsed(state, elapsedMs);
    saveState();
    closeElapsedEditor();
    render();
  }

  elapsedCard.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    didElapsedLongPress = false;
    clearElapsedHold();
    elapsedHoldTimer = window.setTimeout(() => {
      didElapsedLongPress = true;
      openElapsedEditor();
    }, 650);
  });
  for (const eventName of ["pointerup", "pointercancel", "pointerleave"]) {
    elapsedCard.addEventListener(eventName, clearElapsedHold);
  }
  elapsedCard.addEventListener("click", () => {
    if (didElapsedLongPress) {
      didElapsedLongPress = false;
      return;
    }
    openOverlay(studyOverlay);
  });
  countdownCard.addEventListener("click", () => {
    buildDurationGrid();
    openOverlay(durationOverlay);
  });
  toggleButton.addEventListener("click", toggleRunning);
  controlsVisibilityButton.addEventListener("click", () => {
    controlsVisible = !controlsVisible;
    applyControlsVisibility(true);
  });

  restartStudyButton.addEventListener("click", () => {
    state = core.resetStudy(state, Date.now(), true);
    saveState();
    closeOverlay(studyOverlay);
    render();
  });
  cancelStudyButton.addEventListener("click", () => closeOverlay(studyOverlay));
  cancelElapsedEditButton.addEventListener("click", closeElapsedEditor);
  applyElapsedEditButton.addEventListener("click", applyElapsedEdit);

  for (const overlay of [durationOverlay, studyOverlay, elapsedEditOverlay]) {
    overlay.addEventListener("click", (event) => {
      if (event.target !== overlay) return;
      if (overlay === elapsedEditOverlay) closeElapsedEditor();
      else closeOverlay(overlay);
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    closeOverlay(durationOverlay);
    closeOverlay(studyOverlay);
    closeElapsedEditor();
    clearElapsedHold();
  });

  for (const input of [elapsedHoursInput, elapsedMinutesInput, elapsedSecondsInput]) {
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") applyElapsedEdit();
      if (event.key === "Escape") closeElapsedEditor();
    });
  }

  minimizeButton.addEventListener("click", () => window.desktop?.minimize());
  closeButton.addEventListener("click", () => {
    if (state.running) state = core.pause(state);
    saveState();
    window.desktop?.close();
  });

  window.addEventListener("beforeunload", () => {
    if (state.running) state = core.pause(state);
    saveState();
  });

  applyControlsVisibility(!controlsVisible);
  render();
  window.setInterval(render, 200);
})();
