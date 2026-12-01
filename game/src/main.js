// Wispkeeper — Ember Harvest: boot and the fixed-step loop.
// The arena is always 960x540 internally and letterboxed onto the
// page; the simulation advances in exact 1/60 s steps so the game
// feels identical on every machine. Screenshot scenes freeze the
// loop and paint one staged frame instead.

import { ARENA_WIDTH, ARENA_HEIGHT } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createGame, updateGame, renderGame, loadBestScore } from './game.js';
import { shotFromUrl, applyShot } from './shots.js';

const STEP_SECONDS = 1 / 60;
const MAX_STEPS_PER_FRAME = 5;

function fitCanvasToWindow(canvas) {
  const scale = Math.min(
    window.innerWidth / ARENA_WIDTH,
    window.innerHeight / ARENA_HEIGHT,
  );
  const width = Math.floor(ARENA_WIDTH * scale);
  const height = Math.floor(ARENA_HEIGHT * scale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = ARENA_WIDTH;
  canvas.height = ARENA_HEIGHT;
  fitCanvasToWindow(canvas);
  window.addEventListener('resize', () => fitCanvasToWindow(canvas));

  const state = createGame();
  loadBestScore(state);
  document.title = 'Wispkeeper — Ember Harvest';
  const input = createInput(canvas);
  const sounds = createSoundBank();

  // A click or keypress anywhere wakes the audio context.
  window.addEventListener('pointerdown', () => sounds.unlock(), { passive: true });
  window.addEventListener('keydown', () => sounds.unlock());

  const shot = shotFromUrl(new URL(window.location.href));
  if (shot) {
    applyShot(state, shot);
    renderGame(ctx, state);
    document.title = `Wispkeeper — ${shot.name}`;
    return;
  }

  let lastTime = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsedMs = Math.min(250, now - lastTime);
    lastTime = now;
    accumulator += elapsedMs / 1000;
    let steps = 0;
    while (accumulator >= STEP_SECONDS && steps < MAX_STEPS_PER_FRAME) {
      updateGame(state, input, sounds, STEP_SECONDS);
      accumulator -= STEP_SECONDS;
      steps += 1;
    }
    if (steps === MAX_STEPS_PER_FRAME) accumulator = 0;
    renderGame(ctx, state);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
