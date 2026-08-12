"use strict";

const CONTROL_ROW_HEIGHT = 68;
const MIN_WIDTH = 220;
const MIN_HEIGHT_WITH_CONTROLS = 300;
const MIN_HEIGHT_WITHOUT_CONTROLS = 220;

function sizingForControlVisibility(currentHeight, visible) {
  const minHeight = visible
    ? MIN_HEIGHT_WITH_CONTROLS
    : MIN_HEIGHT_WITHOUT_CONTROLS;
  const adjustedHeight = Number(currentHeight) +
    (visible ? CONTROL_ROW_HEIGHT : -CONTROL_ROW_HEIGHT);
  return {
    minHeight,
    height: Math.max(minHeight, adjustedHeight),
  };
}

module.exports = {
  CONTROL_ROW_HEIGHT,
  MIN_WIDTH,
  MIN_HEIGHT_WITH_CONTROLS,
  MIN_HEIGHT_WITHOUT_CONTROLS,
  sizingForControlVisibility,
};
