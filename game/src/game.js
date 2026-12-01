// game.js — the game itself: title / playing / paused / over, the score
// and combo, lives, waves, collisions and the dash that turns defence
// into attack. It owns the state; render.js and hud.js only draw it.

import {
  ARENA_W, ARENA_H, START_LIVES, SHARD_BASE_POINTS, COMBO_WINDOW_SECONDS,
  COMBO_MAX, DASH_KILL_POINTS, WAVE_CLEAR_BONUS, HIT_INVULN_SECONDS,
  PARTICLE_MAX, COLORS, WAVE_SECONDS,
} from './config.js';
import {
  makePlayer, makeShard, updatePlayer, startDash, updateMote, updateShard,
  updateParticle, makeParticle, circlesTouch,
} from './entities.js';
import { createWaveDirector, updateWaveDirector, resetWaveDirector } from './waves.js';
import { makeStarfield } from './render.js';

export function createGame(rng, audio) {
  const game = {
    state: 'title', // 'title' | 'playing' | 'paused' | 'over'
    score: 0,
    best: 0,
    lives: START_LIVES,
    wave: 1,
    waveTime: 0,
    combo: 1,
    comboTimer: 0,
    embers: 0, // shards gathered this run
    motesSmashed: 0,
    dashCooldown: 0,
    time: 0,
    bannerTime: 0, // seconds left showing the wave banner
    clearTime: 0, // seconds left showing the wave-clear bonus
    clearBonus: 0,
    popups: [], // floating "+10" texts: {x, y, text, life, color}
    particles: [],
    player: makePlayer(),
    motes: [],
    shards: [],
    director: createWaveDirector(rng),
    stars: makeStarfield(rng, 110),
    rng,
    audio,
  };
  return game;
}

/** Read the saved best score, if the browser allows it. */
export function loadBest(game) {
  try {
    const saved = window.localStorage.getItem('wispkeeper-best');
    if (saved !== null) game.best = Math.max(0, parseInt(saved, 10) || 0);
  } catch {
    game.best = 0;
  }
}

/** Save the best score, if the browser allows it. */
function saveBest(game) {
  try {
    window.localStorage.setItem('wispkeeper-best', String(game.best));
  } catch {
    // No storage, no problem: the best still shows for this session.
  }
}

/** Burst of sparks at a point, in the given colours. */
function burst(game, x, y, colors, count, speed) {
  for (let i = 0; i < count; i++) {
    if (game.particles.length >= PARTICLE_MAX) break;
    const angle = game.rng.range(0, Math.PI * 2);
    const velocity = game.rng.range(speed * 0.3, speed);
    game.particles.push(makeParticle(
      x, y,
      Math.cos(angle) * velocity, Math.sin(angle) * velocity,
      game.rng.range(0.35, 0.8),
      colors[game.rng.int(0, colors.length - 1)],
      game.rng.range(1.5, 3.5),
    ));
  }
}

function addPopup(game, x, y, text, color) {
  game.popups.push({ x, y, text, life: 0.9, color });
}

/** Start a fresh run from the title or game-over screen. */
export function startRun(game) {
  game.state = 'playing';
  game.score = 0;
  game.lives = START_LIVES;
  game.wave = 1;
  game.waveTime = 0;
  game.combo = 1;
  game.comboTimer = 0;
  game.embers = 0;
  game.motesSmashed = 0;
  game.popups = [];
  game.particles = [];
  game.player = makePlayer();
  game.motes = [];
  game.shards = [];
  resetWaveDirector(game.director);
  game.director.wave = 1;
  game.bannerTime = 2.2;
  game.clearTime = 0;
  for (let i = 0; i < 5; i++) {
    game.shards.push(makeShard(
      game.rng.range(60, ARENA_W - 60),
      game.rng.range(90, ARENA_H - 60),
      game.rng,
    ));
  }
  game.audio.unlock();
}

/** End the run: keep the best, play the line, show the final score. */
function endRun(game) {
  game.state = 'over';
  if (game.score > game.best) {
    game.best = game.score;
    saveBest(game);
  }
  burst(game, game.player.x, game.player.y, [COLORS.ember, COLORS.emberHot, '#ff8a3d'], 40, 220);
  game.audio.gameOver();
}

/** A mote hit the wisp: lose a life, or end the run. */
function takeHit(game, mote) {
  game.lives--;
  game.combo = 1;
  game.comboTimer = 0;
  game.player.invuln = HIT_INVULN_SECONDS;
  burst(game, game.player.x, game.player.y, [COLORS.danger, COLORS.ember, '#ffffff'], 26, 200);
  game.audio.hit();
  // Knock the mote away so one hit cannot chain into another.
  const dx = mote.x - game.player.x;
  const dy = mote.y - game.player.y;
  const dist = Math.hypot(dx, dy) || 1;
  mote.vx = (dx / dist) * 260;
  mote.vy = (dy / dist) * 260;
  if (game.lives <= 0) endRun(game);
}

/** A shard was gathered: points times the combo, combo climbs, timer resets. */
function collectShard(game, shard) {
  const points = SHARD_BASE_POINTS * game.combo;
  game.score += points;
  game.embers++;
  addPopup(game, shard.x, shard.y - 14, `+${points}`, COLORS.emberHot);
  burst(game, shard.x, shard.y, [COLORS.ember, COLORS.emberHot, '#ffffff'], 10, 120);
  game.audio.collect(game.combo);
  if (game.combo < COMBO_MAX) game.combo++;
  game.comboTimer = COMBO_WINDOW_SECONDS;
}

/** A dash smashed a mote: +50, and a splitter bursts into two small motes. */
function smashMote(game, index) {
  const mote = game.motes[index];
  game.motes.splice(index, 1);
  game.score += DASH_KILL_POINTS;
  game.motesSmashed++;
  addPopup(game, mote.x, mote.y - 14, `+${DASH_KILL_POINTS}`, COLORS.gloom);
  burst(game, mote.x, mote.y, [COLORS.gloom, '#d9fff8', COLORS.ember], 18, 180);
  game.audio.smash();
  if (mote.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const small = {
        kind: 'small',
        x: mote.x + game.rng.range(-14, 14),
        y: mote.y + game.rng.range(-14, 14),
        vx: game.rng.range(-140, 140),
        vy: game.rng.range(-140, 140),
        radius: 10,
        spin: game.rng.range(-3, 3),
        rot: 0,
        wobble: 0,
        speed: mote.speed * 1.5,
        born: 0,
      };
      game.motes.push(small);
    }
  }
}

/** Steering wish from keys, or toward the held mouse pointer. */
function steering(game, input, toArena) {
  const kx = input.axis('a', 'd') + input.axis('ArrowLeft', 'ArrowRight');
  const ky = input.axis('w', 's') + input.axis('ArrowUp', 'ArrowDown');
  if (kx !== 0 || ky !== 0) {
    const len = Math.hypot(kx, ky);
    return { x: kx / len, y: ky / len };
  }
  if (input.mouseHeld && input.mouseSeen) {
    const target = toArena(input.mouse.x, input.mouse.y);
    const dx = target.x - game.player.x;
    const dy = target.y - game.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 12) return { x: dx / dist, y: dy / dist };
  }
  return { x: 0, y: 0 };
}

/** One fixed step of play. toArena converts canvas CSS pixels to arena pixels. */
export function updateGame(game, input, dt, toArena) {
  game.time += dt;

  if (game.state === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed(' ') || input.wasPressed('__click')) {
      startRun(game);
    }
    return;
  }

  if (game.state === 'over') {
    if (input.wasPressed('r') || input.wasPressed('R') || input.wasPressed('Enter') || input.wasPressed('__click')) {
      startRun(game);
    }
    updateParticlesAndPopups(game, dt);
    return;
  }

  if (game.state === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
      game.state = 'playing';
    }
    if (input.wasPressed('r') || input.wasPressed('R')) startRun(game);
    return;
  }

  // Playing.
  if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
    game.state = 'paused';
    return;
  }
  if (input.wasPressed('r') || input.wasPressed('R')) {
    startRun(game);
    return;
  }
  if (input.wasPressed('m') || input.wasPressed('M')) {
    game.audio.toggleMute();
  }

  const wish = steering(game, input, toArena);
  const dashPressed = input.wasPressed(' ') || input.wasPressed('__click');
  if (dashPressed) {
    const dirX = wish.x !== 0 || wish.y !== 0 ? wish.x : game.player.faceX;
    const dirY = wish.x !== 0 || wish.y !== 0 ? wish.y : game.player.faceY;
    if (startDash(game.player, dirX, dirY)) {
      game.audio.dash();
      burst(game, game.player.x, game.player.y, [COLORS.emberHot, COLORS.ember], 8, 90);
    }
  }

  updatePlayer(game.player, wish.x, wish.y, dt);
  game.dashCooldown = game.player.dashCooldown;

  // Waves: spawn, escalate, and pay the clear bonus when one ends.
  const cleared = updateWaveDirector(game.director, game.motes, game.shards, game.rng, dt);
  game.wave = game.director.wave;
  game.waveTime = game.director.waveTime;
  if (cleared === 'wave-clear') {
    const bonus = WAVE_CLEAR_BONUS * (game.wave - 1);
    game.score += bonus;
    game.clearBonus = bonus;
    game.clearTime = 2.0;
    game.bannerTime = 2.2;
    game.audio.waveClear();
  }
  if (game.bannerTime > 0) game.bannerTime -= dt;
  if (game.clearTime > 0) game.clearTime -= dt;

  // Combo decay.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 1;
  }

  for (const mote of game.motes) updateMote(mote, game.player, dt);
  for (const shard of game.shards) updateShard(shard, dt);

  // Shards: gather on touch.
  for (let i = game.shards.length - 1; i >= 0; i--) {
    if (circlesTouch(game.player, game.shards[i])) {
      collectShard(game, game.shards[i]);
      game.shards.splice(i, 1);
    }
  }

  // Motes: dashing through one smashes it; otherwise a touch costs a life.
  const dashing = game.player.dashTime > 0;
  for (let i = game.motes.length - 1; i >= 0; i--) {
    const mote = game.motes[i];
    if (!circlesTouch(game.player, mote)) continue;
    if (dashing) {
      smashMote(game, i);
    } else if (game.player.invuln <= 0) {
      takeHit(game, mote);
      if (game.state !== 'playing') return;
    }
  }

  updateParticlesAndPopups(game, dt);
}

function updateParticlesAndPopups(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    if (!updateParticle(game.particles[i], dt)) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const popup = game.popups[i];
    popup.life -= dt;
    popup.y -= 34 * dt;
    if (popup.life <= 0) game.popups.splice(i, 1);
  }
}
