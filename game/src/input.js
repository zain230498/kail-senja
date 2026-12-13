// Keyboard and pointer input. Held input reels the line; a short tap casts, strikes
// or confirms. One-shot presses (start, pause, shop) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.
// Mouse position is kept in playfield coordinates so the world can hit-test its buttons.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOP = 4;
export const ACTION_SPOT_1 = 8;
export const ACTION_SPOT_2 = 16;
export const ACTION_SPOT_3 = 32;

/** A press shorter than this is a tap; longer is a hold (reeling, charging a cast). */
const TAP_SECONDS = 0.28;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let actions = 0;
  let held = false;
  let tap = false;
  let downAt = 0;
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let mouseDown = false;

  function pressStart(now) {
    if (held) return;
    held = true;
    downAt = now;
  }
  function pressEnd(now) {
    if (!held) return;
    held = false;
    if (now - downAt < TAP_SECONDS) tap = true;
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) pressStart(performance.now() / 1000);
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_SHOP;
    } else if (event.code === 'Digit1') {
      if (!event.repeat) actions |= ACTION_SPOT_1;
    } else if (event.code === 'Digit2') {
      if (!event.repeat) actions |= ACTION_SPOT_2;
    } else if (event.code === 'Digit3') {
      if (!event.repeat) actions |= ACTION_SPOT_3;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (CONFIRM.has(event.code)) pressEnd(performance.now() / 1000);
  });
  window.addEventListener('blur', () => {
    held = false;
    mouseDown = false;
  });

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    mouseX = (event.clientX - rect.left - ox) / scale;
    mouseY = (event.clientY - rect.top - oy) / scale;
  }

  canvas.addEventListener('pointermove', toField);
  canvas.addEventListener('pointerdown', (event) => {
    toField(event);
    mouseDown = true;
    pressStart(performance.now() / 1000);
  });
  canvas.addEventListener('pointerup', (event) => {
    toField(event);
    mouseDown = false;
    pressEnd(performance.now() / 1000);
  });
  canvas.addEventListener('pointercancel', () => {
    mouseDown = false;
    held = false;
  });

  return {
    /** True while Space or the mouse button is held down. */
    isHeld() { return held; },
    mouseDown,
    mouse() { return { x: mouseX, y: mouseY }; },
    /** One tap (short press) since the last call, if any. */
    takeTap() {
      const taken = tap;
      tap = false;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
