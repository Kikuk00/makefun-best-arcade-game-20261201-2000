// input.js — keyboard and mouse, both steering the same wisp.
// Keyboard: WASD or arrows to drift, Space or click to dash, Enter to start,
// P to pause, R to restart, M to mute. Mouse: hold to steer toward the
// cursor, click (or Space) to dash.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered: cleared once per frame
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseSeen = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouseDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    mouseSeen = true;
    mouseDown = true;
    pressed.add('__click');
  });
  window.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** True while the named key is held. */
    down(key) {
      return keys.has(key);
    },
    /** True once, on the frame the named key (or '__click') went down. */
    wasPressed(key) {
      return pressed.has(key);
    },
    /** Forget this frame's edge presses; call at the end of each update. */
    endFrame() {
      pressed.clear();
    },
    /** -1/0/+1 steering from keys on one axis. */
    axis(negative, positive) {
      return (keys.has(positive) ? 1 : 0) - (keys.has(negative) ? 1 : 0);
    },
    /** True while the pointer button is held. */
    get mouseHeld() {
      return mouseDown;
    },
    /** True once the pointer has moved over the canvas at least once. */
    get mouseSeen() {
      return mouseSeen;
    },
    /** Pointer position in CSS pixels relative to the canvas. */
    get mouse() {
      return { x: mouseX, y: mouseY };
    },
  };
}
