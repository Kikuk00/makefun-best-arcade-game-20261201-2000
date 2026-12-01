// config.js — every tunable number for Wispkeeper, in one place.
// The arena is a fixed logical 960x540 field, letterboxed onto the canvas.

// Arena and timing.
export const ARENA_W = 960;
export const ARENA_H = 540;
export const FIXED_DT = 1 / 60;

// The wisp (player).
export const PLAYER_RADIUS = 14;
export const PLAYER_SPEED = 300; // px per second
export const PLAYER_ACCEL = 2400; // px per second squared
export const PLAYER_FRICTION = 6.5; // velocity damping per second
export const START_LIVES = 3;
export const HIT_INVULN_SECONDS = 2.0;

// The dash: a short burst that smashes gloom motes. Risk pays: a dash-kill
// is worth five times a shard, but a mistimed dash leaves you exposed.
export const DASH_SPEED = 780;
export const DASH_SECONDS = 0.16;
export const DASH_COOLDOWN_SECONDS = 1.1;
export const DASH_KILL_POINTS = 50;

// Star embers (pickups). A shard is worth 10 points times the combo
// multiplier; the combo grows with each shard gathered inside the window.
export const SHARD_RADIUS = 9;
export const SHARD_BASE_POINTS = 10;
export const COMBO_WINDOW_SECONDS = 3.0;
export const COMBO_MAX = 5;
export const SHARDS_PER_WAVE = 10;

// Gloom motes (hazards). Touching one costs a life.
export const MOTE_RADIUS = 16;
export const MOTE_SMALL_RADIUS = 10;
export const MOTE_BASE_SPEED = 55;
export const MOTE_SPEED_PER_WAVE = 9;
export const MOTE_SPAWN_INTERVAL_START = 2.4; // seconds between spawns, wave 1
export const MOTE_SPAWN_INTERVAL_MIN = 0.7;
export const WAVE_SECONDS = 30; // a wave lasts this long, then the next begins
export const WAVE_CLEAR_BONUS = 100; // times the wave number just cleared

// Particles and presentation.
export const PARTICLE_MAX = 320;
export const TRAIL_MAX = 26;

// Palette: deep violet night, warm ember gold, cold gloom teal.
export const COLORS = {
  nightTop: '#1b1038',
  nightBottom: '#0b0716',
  ember: '#ffc94d',
  emberHot: '#ffedb0',
  emberDim: '#b97f1e',
  wispCore: '#fff6d8',
  wispGlow: '#ffb347',
  gloom: '#37e0c8',
  gloomDark: '#0e5f58',
  gloomSpike: '#7ff5e4',
  text: '#f5edd8',
  textDim: '#b8aed6',
  danger: '#ff5d73',
  panel: 'rgba(12, 8, 28, 0.72)',
};
