// Wispkeeper — Ember Harvest: deterministic screenshot scenes.
// ?shot=play | title | dash | gameover (with ?seed=) stages a fixed
// moment of the real game so screenshots are reproducible renders
// of the game's own code, never a mock-up.

import { makeRng } from './random.js';
import { createMote, createShard, burstParticles } from './entities.js';
import { PALETTE, DEFAULT_SHOT_SEED } from './config.js';
import { resetRun } from './game.js';

export const SHOT_NAMES = ['play', 'title', 'dash', 'gameover'];

export function shotFromUrl(url) {
  const params = new URLSearchParams(url.search);
  const shot = params.get('shot') || '';
  if (!SHOT_NAMES.includes(shot)) return null;
  const seedText = params.get('seed');
  const seed = seedText === null ? DEFAULT_SHOT_SEED : parseInt(seedText, 10) || DEFAULT_SHOT_SEED;
  return { name: shot, seed };
}

function stageField(state, seed) {
  state.rng = makeRng(seed);
  resetRun(state);
  // A busy mid-wave field: embers scattered, motes closing in.
  state.wisp.x = 470;
  state.wisp.y = 290;
  state.wisp.vx = 120;
  state.wisp.vy = -40;
  state.wisp.facing = -0.6;
  state.motes = [];
  const kinds = ['drifter', 'drifter', 'chaser', 'drifter', 'splitter', 'chaser', 'drifter'];
  const spots = [
    { x: 640, y: 200 }, { x: 300, y: 160 }, { x: 700, y: 360 },
    { x: 210, y: 400 }, { x: 560, y: 120 }, { x: 820, y: 260 }, { x: 380, y: 430 },
  ];
  for (let i = 0; i < kinds.length; i += 1) {
    const mote = createMote(kinds[i], state.rng, 2);
    mote.x = spots[i].x;
    mote.y = spots[i].y;
    mote.angle = Math.atan2(state.wisp.y - mote.y, state.wisp.x - mote.x);
    state.motes.push(mote);
  }
  state.shards = [];
  const shardSpots = [
    { x: 540, y: 240 }, { x: 380, y: 300 }, { x: 620, y: 330 },
    { x: 250, y: 220 }, { x: 740, y: 180 }, { x: 460, y: 420 },
  ];
  for (const spot of shardSpots) {
    const shard = createShard(state.rng, state.wisp);
    shard.x = spot.x;
    shard.y = spot.y;
    shard.phase = 0.4;
    state.shards.push(shard);
  }
  burstParticles(
    state.particles, 540, 240, 10, state.rng,
    [PALETTE.emberGold, '#ffffff'],
    140,
  );
}

export function applyShot(state, shot) {
  const seed = shot.seed;
  if (shot.name === 'title') {
    state.mode = 'title';
    state.best = 1240;
    stageField(state, seed);
    state.mode = 'title';
    state.score = 0;
    state.lives = 3;
    return;
  }
  if (shot.name === 'gameover') {
    stageField(state, seed);
    state.mode = 'over';
    state.score = 1240;
    state.best = 1240;
    state.lives = 0;
    state.waveDirector.wave = 4;
    state.embersGathered = 41;
    state.motesSmashed = 18;
    return;
  }
  if (shot.name === 'dash') {
    stageField(state, seed);
    state.mode = 'playing';
    state.score = 860;
    state.comboCount = 4;
    state.comboMultiplier = 4;
    state.comboTimerLeft = 2.1;
    state.waveDirector.wave = 3;
    state.waveDirector.timeLeft = 17;
    state.embersGathered = 22;
    state.motesSmashed = 9;
    // The wisp mid-dash, aimed straight at the nearest mote.
    const target = state.motes[2];
    state.wisp.x = 600;
    state.wisp.y = 330;
    state.wisp.dashTimeLeft = 0.12;
    state.wisp.dashCooldownLeft = 0.4;
    state.wisp.facing = Math.atan2(target.y - 600, target.x - 330);
    state.wisp.vx = Math.cos(state.wisp.facing) * 640;
    state.wisp.vy = Math.sin(state.wisp.facing) * 640;
    state.wisp.trail = [
      { x: 540, y: 300, life: 0.3 },
      { x: 560, y: 310, life: 0.28 },
      { x: 580, y: 320, life: 0.24 },
    ];
    return;
  }
  // Default: play — a lively mid-action moment in wave 2.
  stageField(state, seed);
  state.mode = 'playing';
  state.score = 320;
  state.comboCount = 3;
  state.comboMultiplier = 3;
  state.comboTimerLeft = 2.4;
  state.waveDirector.wave = 2;
  state.waveDirector.timeLeft = 21;
  state.embersGathered = 11;
  state.motesSmashed = 3;
}
