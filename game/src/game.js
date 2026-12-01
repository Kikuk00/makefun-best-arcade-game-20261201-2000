// Wispkeeper — Ember Harvest: the game itself.
// States: title, playing, paused, over. Owns the score, the combo,
// the lives, the collisions and the dash — the rules that make the
// risk pay. Rendering lives in render.js and hud.js; this file
// only decides what happens and when.

import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER,
  DASH,
  LIVES,
  COMBO,
  WAVE,
  SHARD,
  PARTICLES,
  PALETTE,
  STORAGE_BEST_KEY,
} from './config.js';
import { makeRng } from './random.js';
import {
  createWisp,
  resetWisp,
  createShard,
  updateShard,
  updateMote,
  splitMoteIntoSmalls,
  burstParticles,
  updateParticles,
  updateWispTrail,
  circlesOverlap,
  clampWispToArena,
  knockWispAway,
} from './entities.js';
import {
  createWaveDirector,
  resetWaveDirector,
  updateWaveDirector,
  advanceToNextWave,
  waveClearBonus,
} from './waves.js';
import { createStarfield, drawWorld } from './render.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawGameOverScreen, drawFlash } from './hud.js';

export function createGame() {
  const rng = makeRng(20261201);
  return {
    mode: 'title',
    rng,
    stars: createStarfield(makeRng(77), 110),
    wisp: createWisp(),
    motes: [],
    shards: [],
    particles: [],
    waveDirector: createWaveDirector(),
    score: 0,
    best: 0,
    lives: LIVES.start,
    comboCount: 0,
    comboMultiplier: 1,
    comboTimerLeft: 0,
    embersGathered: 0,
    motesSmashed: 0,
    elapsed: 0,
    time: 0,
    hitFlash: 0,
    clearFlash: 0,
    shardRespawnTimer: 0,
    bestLoaded: false,
  };
}

export function loadBestScore(state) {
  if (state.bestLoaded) return;
  state.bestLoaded = true;
  try {
    const stored = window.localStorage.getItem(STORAGE_BEST_KEY);
    const parsed = stored === null ? 0 : parseInt(stored, 10);
    state.best = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch (error) {
    state.best = 0;
  }
}

export function saveBestScore(state) {
  if (state.score > state.best) state.best = state.score;
  try {
    window.localStorage.setItem(STORAGE_BEST_KEY, String(state.best));
  } catch (error) {
    // Private browsing or a blocked store: the in-memory best stands.
  }
}

export function resetRun(state) {
  resetWisp(state.wisp);
  resetWaveDirector(state.waveDirector);
  state.motes = [];
  state.particles = [];
  state.shards = [];
  for (let i = 0; i < SHARD.targetOnField; i += 1) {
    state.shards.push(createShard(state.rng, state.wisp));
  }
  state.score = 0;
  state.lives = LIVES.start;
  state.comboCount = 0;
  state.comboMultiplier = 1;
  state.comboTimerLeft = 0;
  state.embersGathered = 0;
  state.motesSmashed = 0;
  state.elapsed = 0;
  state.hitFlash = 0;
  state.clearFlash = 0;
  state.shardRespawnTimer = 0;
}

export function startGame(state, sounds) {
  loadBestScore(state);
  resetRun(state);
  state.mode = 'playing';
  if (sounds) sounds.playStart();
}

export function endGame(state, sounds) {
  state.mode = 'over';
  saveBestScore(state);
  if (sounds) sounds.playGameOver();
}

function awardShard(state, sounds) {
  state.comboCount += 1;
  state.comboMultiplier = Math.min(COMBO.maxMultiplier, state.comboCount);
  state.comboTimerLeft = COMBO.windowSeconds;
  state.score += COMBO.shardBasePoints * state.comboMultiplier;
  state.embersGathered += 1;
  if (sounds) sounds.playCollect(state.comboMultiplier);
}

function smashMote(state, mote, sounds) {
  state.score += DASH.smashPoints;
  state.motesSmashed += 1;
  burstParticles(
    state.particles, mote.x, mote.y, PARTICLES.smashBurst, state.rng,
    [PALETTE.emberGold, PALETTE.moteEyeSplitter, '#ffffff'],
    260,
  );
  if (sounds) sounds.playSmash();
}

function loseLife(state, mote, sounds) {
  state.lives -= 1;
  state.comboCount = 0;
  state.comboMultiplier = 1;
  state.comboTimerLeft = 0;
  state.hitFlash = 0.45;
  knockWispAway(state.wisp, mote.x, mote.y);
  burstParticles(
    state.particles, state.wisp.x, state.wisp.y, PARTICLES.hitBurst, state.rng,
    [PALETTE.hudDanger, PALETTE.wispGlow, '#ffffff'],
    280,
  );
  if (sounds) sounds.playHit();
  if (state.lives <= 0) {
    endGame(state, sounds);
  }
}

function updateWispMovement(state, input, dt) {
  const wisp = state.wisp;
  const axis = input.moveAxis();
  if (axis.x !== 0 || axis.y !== 0) {
    const length = Math.hypot(axis.x, axis.y) || 1;
    wisp.vx += (axis.x / length) * PLAYER.accel * dt;
    wisp.vy += (axis.y / length) * PLAYER.accel * dt;
  } else if (input.mouse.held && input.mouse.inside) {
    const dx = input.mouse.x - wisp.x;
    const dy = input.mouse.y - wisp.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 10) {
      wisp.vx += (dx / distance) * PLAYER.mouseSteerAccel * dt;
      wisp.vy += (dy / distance) * PLAYER.mouseSteerAccel * dt;
    }
  }
  const dragFactor = Math.max(0, 1 - PLAYER.drag * dt);
  wisp.vx *= dragFactor;
  wisp.vy *= dragFactor;
  const speed = Math.hypot(wisp.vx, wisp.vy);
  const cap = wisp.dashTimeLeft > 0 ? DASH.burstSpeed : PLAYER.maxSpeed;
  if (speed > cap) {
    wisp.vx = (wisp.vx / speed) * cap;
    wisp.vy = (wisp.vy / speed) * cap;
  }
  wisp.x += wisp.vx * dt;
  wisp.y += wisp.vy * dt;
  clampWispToArena(wisp);
  if (speed > 24) {
    wisp.facing = Math.atan2(wisp.vy, wisp.vx);
  }
  wisp.flicker += dt;
  updateWispTrail(wisp);
}

function tryDash(state, input, sounds) {
  const wisp = state.wisp;
  if (wisp.dashCooldownLeft > 0 || wisp.dashTimeLeft > 0) return;
  let dx = wisp.vx;
  let dy = wisp.vy;
  const speed = Math.hypot(dx, dy);
  if (speed < 24) {
    if (input.mouse.inside) {
      dx = input.mouse.x - wisp.x;
      dy = input.mouse.y - wisp.y;
    } else {
      dx = Math.cos(wisp.facing);
      dy = Math.sin(wisp.facing);
    }
  }
  const length = Math.hypot(dx, dy) || 1;
  wisp.vx = (dx / length) * DASH.burstSpeed;
  wisp.vy = (dy / length) * DASH.burstSpeed;
  wisp.facing = Math.atan2(wisp.vy, wisp.vx);
  wisp.dashTimeLeft = DASH.burstSeconds;
  wisp.dashCooldownLeft = DASH.cooldownSeconds;
  burstParticles(
    state.particles, wisp.x, wisp.y, 8, state.rng,
    [PALETTE.wispGlow, '#ffffff'],
    160,
  );
  if (sounds) sounds.playDash();
}

function updateCollisions(state, sounds) {
  const wisp = state.wisp;
  const dashing = wisp.dashTimeLeft > 0;
  // Shards: gather on touch, magnet already pulls them close.
  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    const shard = state.shards[i];
    if (circlesOverlap(wisp, shard)) {
      burstParticles(
        state.particles, shard.x, shard.y, PARTICLES.collectBurst, state.rng,
        [PALETTE.emberGold, PALETTE.emberCore, '#ffffff'],
        200,
      );
      state.shards.splice(i, 1);
      awardShard(state, sounds);
      state.shardRespawnTimer = SHARD.respawnDelaySeconds;
    }
  }
  // Motes: dashing smashes, otherwise a touch costs a life.
  for (let i = state.motes.length - 1; i >= 0; i -= 1) {
    const mote = state.motes[i];
    if (!circlesOverlap(wisp, mote)) continue;
    if (dashing) {
      const children = mote.kind === 'splitter'
        ? splitMoteIntoSmalls(mote, state.rng)
        : [];
      state.motes.splice(i, 1);
      smashMote(state, mote, sounds);
      for (const child of children) state.motes.push(child);
      if (children.length > 0) {
        burstParticles(
          state.particles, mote.x, mote.y, 10, state.rng,
          [PALETTE.moteEyeSplitter, '#ffffff'],
          180,
        );
      }
    } else if (wisp.invulnerableLeft <= 0) {
      state.motes.splice(i, 1);
      loseLife(state, mote, sounds);
      if (state.mode !== 'playing') return;
    }
  }
}

function updatePlaying(state, input, sounds, dt) {
  state.elapsed += dt;
  const wisp = state.wisp;
  if (wisp.dashTimeLeft > 0) wisp.dashTimeLeft -= dt;
  if (wisp.dashCooldownLeft > 0) wisp.dashCooldownLeft -= dt;
  if (wisp.invulnerableLeft > 0) wisp.invulnerableLeft -= dt;
  if (state.hitFlash > 0) state.hitFlash -= dt;
  if (state.clearFlash > 0) state.clearFlash -= dt;

  if (state.comboTimerLeft > 0) {
    state.comboTimerLeft -= dt;
    if (state.comboTimerLeft <= 0) {
      state.comboCount = 0;
      state.comboMultiplier = 1;
    }
  }

  if (input.consumeDash()) tryDash(state, input, sounds);
  updateWispMovement(state, input, dt);

  for (const shard of state.shards) updateShard(shard, wisp, dt);
  for (const mote of state.motes) updateMote(mote, wisp, dt);
  updateParticles(state.particles, dt);

  if (state.shardRespawnTimer > 0) {
    state.shardRespawnTimer -= dt;
    if (state.shardRespawnTimer <= 0 && state.shards.length < SHARD.targetOnField) {
      state.shards.push(createShard(state.rng, wisp));
    }
  } else if (state.shards.length < SHARD.targetOnField) {
    state.shards.push(createShard(state.rng, wisp));
  }

  const waveResult = updateWaveDirector(state.waveDirector, state, state.rng, dt);
  if (waveResult === 'cleared') {
    const bonus = waveClearBonus(state.waveDirector.wave);
    state.score += bonus;
    state.clearFlash = 0.4;
    burstParticles(
      state.particles, ARENA_WIDTH / 2, ARENA_HEIGHT / 2,
      PARTICLES.waveClearBurst, state.rng,
      [PALETTE.emberGold, '#7dffb0', '#ffffff'],
      320,
    );
    if (sounds) sounds.playWaveClear();
    advanceToNextWave(state.waveDirector, state);
  }

  updateCollisions(state, sounds);
}

export function updateGame(state, input, sounds, dt) {
  state.time += dt;
  if (input.consumeMute() && sounds) {
    sounds.toggleMute();
  }
  if (state.mode === 'title') {
    if (input.consumeStart() || input.consumeDash()) {
      startGame(state, sounds);
    }
    return;
  }
  if (state.mode === 'playing') {
    if (input.consumePause()) {
      state.mode = 'paused';
      input.clearPressed();
      return;
    }
    if (input.consumeRestart()) {
      startGame(state, sounds);
      return;
    }
    updatePlaying(state, input, sounds, dt);
    return;
  }
  if (state.mode === 'paused') {
    if (input.consumePause() || input.consumeStart()) {
      state.mode = 'playing';
      input.clearPressed();
      return;
    }
    if (input.consumeRestart()) {
      startGame(state, sounds);
    }
    return;
  }
  // Game over: R or Enter restarts instantly.
  if (input.consumeRestart() || input.consumeStart() || input.consumeDash()) {
    startGame(state, sounds);
  }
}

export function renderGame(ctx, state) {
  drawWorld(ctx, state, state.time);
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state, state.time);
    return;
  }
  drawHud(ctx, state);
  if (state.mode === 'paused') drawPauseScreen(ctx, state);
  if (state.mode === 'over') drawGameOverScreen(ctx, state);
  if (state.hitFlash > 0) drawFlash(ctx, state.hitFlash, '#ff2e4d');
  if (state.clearFlash > 0) drawFlash(ctx, state.clearFlash, '#ffd76a');
}
