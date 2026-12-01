// Wispkeeper — Ember Harvest: keyboard and mouse input.
// Both devices steer the same wisp. Keyboard gives crisp arcade
// movement; holding the mouse button drifts the wisp toward the
// cursor, and a click fires a dash. Keys are read as a live set so
// the game loop can poll them every fixed step.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = {
    x: 0,
    y: 0,
    inside: false,
    held: false,
    clicked: false,
  };

  function isDown(code) {
    return held.has(code);
  }

  function axisFor(negative, positive) {
    let value = 0;
    for (const code of negative) if (held.has(code)) value -= 1;
    for (const code of positive) if (held.has(code)) value += 1;
    return value;
  }

  function moveAxis() {
    return {
      x: axisFor(KEYS.left, KEYS.right),
      y: axisFor(KEYS.up, KEYS.down),
    };
  }

  function consumePressed(code) {
    if (pressed.has(code)) {
      pressed.delete(code);
      return true;
    }
    return false;
  }

  function consumeDash() {
    if (consumePressed('Space')) return true;
    if (mouse.clicked) {
      mouse.clicked = false;
      return true;
    }
    return false;
  }

  function consumeStart() {
    return consumePressed('Enter');
  }

  function consumePause() {
    return consumePressed('KeyP');
  }

  function consumeRestart() {
    return consumePressed('KeyR');
  }

  function consumeMute() {
    return consumePressed('KeyM');
  }

  function clearPressed() {
    pressed.clear();
    mouse.clicked = false;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow')) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onBlur() {
    held.clear();
    mouse.held = false;
  }

  function onMouseMove(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  }

  function onMouseDown(event) {
    const point = canvasPoint(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
    mouse.held = true;
    mouse.clicked = true;
    event.preventDefault();
  }

  function onMouseUp() {
    mouse.held = false;
  }

  function onMouseLeave() {
    mouse.inside = false;
    mouse.held = false;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('mouseleave', onMouseLeave);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    held,
    mouse,
    isDown,
    moveAxis,
    consumeDash,
    consumeStart,
    consumePause,
    consumeRestart,
    consumeMute,
    clearPressed,
  };
}
