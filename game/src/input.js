// Mouse and keyboard input. The pointer is read in logical field coordinates (the renderer
// hands them over), so a click lands on the same spot whatever the window's size. One-shot
// presses (use, pause, cycle) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Hovering a hotspot lights it and
// turns the cursor into a hand; a selected inventory item turns it into a crosshair.

import { FIELD } from './config.js';

export const ACTION_USE = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CYCLE = 4;

const USE_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const CYCLE_KEYS = new Set(['Tab']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let pointer = { x: FIELD.width / 2, y: FIELD.height / 2, inside: false };
  let clicked = null;
  let left = false;
  let right = false;

  function updatePointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { ...toLogical(event.clientX - rect.left, event.clientY - rect.top), inside: true };
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    updatePointer(event);
    clicked = { x: pointer.x, y: pointer.y };
  });

  window.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) left = true;
    else if (RIGHT_KEYS.has(event.code)) right = true;
    else if (USE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_USE;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CYCLE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CYCLE;
      event.preventDefault();
      return;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) left = false;
    else if (RIGHT_KEYS.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
  });

  return {
    /** The pointer's logical position, and whether it is over the canvas. */
    pointer() {
      return pointer;
    },
    /** The click since the last call, in logical coordinates, or null. */
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
