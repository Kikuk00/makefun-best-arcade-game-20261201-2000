// Wispkeeper — Ember Harvest: every tunable number in one place.
// The arena is a fixed 960x540 night field; the page letterboxes it.

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 540;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 300,
  drag: 3.4,
  mouseSteerAccel: 3000,
  mouseSteerMax: 330,
  startX: ARENA_WIDTH / 2,
  startY: ARENA_HEIGHT / 2,
};

export const DASH = {
  cooldownSeconds: 1.1,
  burstSeconds: 0.18,
  burstSpeed: 640,
  smashPoints: 50,
  trailLength: 14,
};

export const LIVES = {
  start: 3,
  max: 3,
  invulnerableSeconds: 2.0,
  knockbackSpeed: 420,
};

export const COMBO = {
  windowSeconds: 3.0,
  shardBasePoints: 10,
  maxMultiplier: 5,
};

export const WAVE = {
  lengthSeconds: 30,
  clearBasePoints: 100,
  firstSpawnInterval: 1.5,
  minSpawnInterval: 0.42,
  spawnSpeedUpPerWave: 0.12,
  maxMotesAlive: 26,
  chaserFromWave: 2,
  splitterFromWave: 3,
};

export const SHARD = {
  radius: 11,
  targetOnField: 6,
  respawnDelaySeconds: 0.6,
  magnetRadius: 110,
  magnetPull: 520,
  bobAmplitude: 3,
};

export const MOTE = {
  drifterRadius: 17,
  drifterSpeedMin: 55,
  drifterSpeedMax: 110,
  chaserRadius: 18,
  chaserSpeed: 128,
  chaserTurnRate: 2.4,
  splitterRadius: 22,
  splitterSpeed: 78,
  smallRadius: 11,
  smallSpeed: 165,
  spawnMargin: 36,
  wobbleAmplitude: 34,
  wobbleFrequency: 1.7,
};

export const PARTICLES = {
  smashBurst: 22,
  collectBurst: 10,
  hitBurst: 26,
  waveClearBurst: 40,
  maxParticles: 320,
  sparkLifeMin: 0.35,
  sparkLifeMax: 0.9,
};

export const PALETTE = {
  skyTop: '#1a0b33',
  skyMid: '#2b1155',
  skyBottom: '#12071f',
  starWhite: '#f4efff',
  emberGold: '#ffc94d',
  emberCore: '#fff3c4',
  emberOrange: '#ff9a3d',
  wispBody: '#ffe9a8',
  wispGlow: '#ffd76a',
  wispFlame: '#ff8c42',
  moteBody: '#241533',
  moteEdge: '#4b2a6e',
  moteEye: '#ff4d6d',
  moteEyeChaser: '#ff2e4d',
  moteEyeSplitter: '#c77dff',
  hudText: '#f6efff',
  hudDim: '#b9a8d8',
  hudDanger: '#ff5d73',
  hudGold: '#ffd76a',
  panelFill: 'rgba(16, 6, 32, 0.82)',
  panelEdge: '#6d4bb0',
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  dash: ['Space'],
  start: ['Enter'],
  pause: ['KeyP'],
  restart: ['KeyR'],
  mute: ['KeyM'],
};

export const STORAGE_BEST_KEY = 'wispkeeper-best-score';
export const DEFAULT_SHOT_SEED = 7;
