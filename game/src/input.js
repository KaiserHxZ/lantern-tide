// Keyboard and mouse input, read fresh every frame. The mouse aims the beam
// from the lantern; A/D and the arrow keys rotate it instead; Space or a
// click fires a pulse; P pauses, R restarts, Enter confirms, M mutes.

import { CENTRE, FIELD } from './config.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PULSE = 'pulse';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';
export const ACTION_MUTE = 'mute';

/** Attach listeners to `canvas` and return the live input state. */
export function createInput(canvas) {
  const state = {
    aimAngle: -Math.PI / 2,
    mouseAiming: false,
    rotateDirection: 0,
    pressed: new Set(),
    justPressed: new Set(),
    clicked: false,
  };

  function aimFromPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((clientY - rect.top) / rect.height) * FIELD.height;
    state.aimAngle = Math.atan2(y - CENTRE.y, x - CENTRE.x);
    state.mouseAiming = true;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    state.justPressed.add(key);
    state.pressed.add(key);
    if (key === ' ') event.preventDefault();
    if (key === 'ArrowLeft' || key === 'ArrowRight') event.preventDefault();
  }

  function onKeyUp(event) {
    state.pressed.delete(event.key);
  }

  function onPointerMove(event) {
    aimFromPointer(event.clientX, event.clientY);
  }

  function onPointerDown(event) {
    aimFromPointer(event.clientX, event.clientY);
    state.clicked = true;
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    state,
    /** The rotation the held keys ask for this frame: -1, 0 or 1. */
    rotation() {
      const left = state.pressed.has('a') || state.pressed.has('A') || state.pressed.has('ArrowLeft');
      const right = state.pressed.has('d') || state.pressed.has('D') || state.pressed.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** True once for each press of `key`, then cleared by endFrame(). */
    wasPressed(key) {
      return state.justPressed.has(key);
    },
    /** True once for a click or a fresh Space press, then cleared. */
    pulseRequested() {
      return state.clicked || state.justPressed.has(' ');
    },
    confirmRequested() {
      return state.justPressed.has('Enter') || state.justPressed.has(' ');
    },
    /** Clear the once-per-frame flags after the frame has read them. */
    endFrame() {
      state.justPressed.clear();
      state.clicked = false;
    },
  };
}
