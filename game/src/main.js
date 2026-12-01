// main.js — boot and the fixed-step loop. The canvas fills the window;
// the arena is a fixed 960x540 field, letterboxed and scaled, so the game
// looks the same at any window size. ?seed= picks the RNG seed (7 by
// default); ?shot= stages a deterministic screenshot scene.

import { ARENA_W, ARENA_H, FIXED_DT, COLORS } from './config.js';
import { createRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame, updateGame, loadBest } from './game.js';
import { drawBackground, drawShard, drawMote, drawPlayer, drawParticles } from './render.js';
import { drawHud, drawTitle, drawWaveBanner, drawWaveClear, drawPaused, drawGameOver } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;

const rng = createRng(seed);
const input = createInput(canvas);
const audio = createAudio();
const game = createGame(rng, audio);
loadBest(game);

// A staged screenshot scene freezes play: no updates, just the frame.
const staged = applyShot(game, params);

// The arena transform: scale to fit, centred, with letterbox bars.
let view = { scale: 1, offsetX: 0, offsetY: 0 };
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const scale = Math.min(width / ARENA_W, height / ARENA_H);
  view = {
    scale: scale * dpr,
    offsetX: (width - ARENA_W * scale) / 2 * dpr,
    offsetY: (height - ARENA_H * scale) / 2 * dpr,
  };
}
window.addEventListener('resize', resize);
resize();

/** Convert canvas CSS pixels to arena pixels. */
function toArena(cssX, cssY) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = view.scale / dpr;
  return {
    x: (cssX - view.offsetX / dpr) / scale,
    y: (cssY - view.offsetY / dpr) / scale,
  };
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#06040d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);

  drawBackground(ctx, game.stars, game.time);
  for (const shard of game.shards) drawShard(ctx, shard, game.time);
  for (const mote of game.motes) drawMote(ctx, mote);
  drawParticles(ctx, game.particles);
  if (game.state !== 'title') drawPlayer(ctx, game.player, game.time);

  // Floating score popups.
  for (const popup of game.popups) {
    ctx.globalAlpha = Math.min(1, popup.life / 0.4);
    ctx.font = 'bold 18px "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;

  if (game.state === 'playing' || game.state === 'paused') drawHud(ctx, game);
  if (game.bannerTime > 0 && game.state === 'playing') {
    drawWaveBanner(ctx, game.wave, Math.min(1, game.bannerTime));
  }
  if (game.clearTime > 0 && game.state === 'playing') {
    drawWaveClear(ctx, game.wave - 1, game.clearBonus, Math.min(1, game.clearTime));
  }
  if (game.state === 'title') drawTitle(ctx, game.best, game.time);
  if (game.state === 'paused') drawPaused(ctx);
  if (game.state === 'over') drawGameOver(ctx, game, game.time);
}

function announce() {
  if (!statusLine) return;
  const text = game.state === 'playing'
    ? `Score ${game.score}, wave ${game.wave}, ${game.lives} lives.`
    : game.state === 'over'
      ? `Game over. Final score ${game.score}.`
      : 'Wispkeeper. Press Enter to play.';
  if (statusLine.textContent !== text) statusLine.textContent = text;
}

let last = performance.now();
let accumulator = 0;
let announcedAt = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let elapsed = (now - last) / 1000;
  last = now;
  if (elapsed > 0.25) elapsed = 0.25; // a hiccup never fast-forwards the game

  if (!staged) {
    accumulator += elapsed;
    while (accumulator >= FIXED_DT) {
      updateGame(game, input, FIXED_DT, toArena);
      input.endFrame();
      accumulator -= FIXED_DT;
    }
    // Edge presses that arrived between steps are consumed once per frame.
    input.endFrame();
  }
  if (now - announcedAt > 1000) {
    announcedAt = now;
    announce();
  }
  draw();
}

requestAnimationFrame(frame);
