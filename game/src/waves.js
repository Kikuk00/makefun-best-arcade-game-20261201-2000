// waves.js — the wave director: what spawns, how fast, and when a wave
// ends. Each wave lasts WAVE_SECONDS; the next one spawns motes faster,
// moves them quicker, and mixes in chasers, then splitters. Shards are
// topped up so there is always something worth chasing.

import {
  ARENA_W, ARENA_H, MOTE_BASE_SPEED, MOTE_SPEED_PER_WAVE,
  MOTE_SPAWN_INTERVAL_START, MOTE_SPAWN_INTERVAL_MIN, WAVE_SECONDS,
  SHARDS_PER_WAVE,
} from './config.js';
import { makeMote, makeShard } from './entities.js';

export function createWaveDirector(rng) {
  return {
    wave: 1,
    waveTime: 0, // seconds into the current wave
    spawnTimer: 1.2,
    shardsSpawnedThisWave: 0,
  };
}

/** Difficulty for a wave number: spawn interval, mote speed, kind mix. */
export function difficultyFor(wave) {
  return {
    spawnInterval: Math.max(
      MOTE_SPAWN_INTERVAL_MIN,
      MOTE_SPAWN_INTERVAL_START - (wave - 1) * 0.28,
    ),
    moteSpeed: MOTE_BASE_SPEED + (wave - 1) * MOTE_SPEED_PER_WAVE,
    chaserChance: Math.min(0.45, (wave - 1) * 0.09),
    splitterChance: wave >= 3 ? Math.min(0.3, (wave - 2) * 0.07) : 0,
  };
}

/** Pick a mote kind for this wave. */
function pickKind(difficulty, rng) {
  const roll = rng.float();
  if (roll < difficulty.splitterChance) return 'splitter';
  if (roll < difficulty.splitterChance + difficulty.chaserChance) return 'chaser';
  return 'drifter';
}

/** A spawn point just outside one edge of the arena, so motes drift in. */
function edgeSpawn(rng) {
  const side = rng.int(0, 3);
  const margin = 30;
  if (side === 0) return { x: rng.range(0, ARENA_W), y: -margin };
  if (side === 1) return { x: ARENA_W + margin, y: rng.range(0, ARENA_H) };
  if (side === 2) return { x: rng.range(0, ARENA_W), y: ARENA_H + margin };
  return { x: -margin, y: rng.range(0, ARENA_H) };
}

/** Advance the director one step. Returns 'wave-clear' when the wave ends,
 *  otherwise null. Appends spawned motes/shards to the given arrays. */
export function updateWaveDirector(director, motes, shards, rng, dt) {
  const difficulty = difficultyFor(director.wave);
  director.waveTime += dt;
  director.spawnTimer -= dt;

  if (director.spawnTimer <= 0) {
    director.spawnTimer = difficulty.spawnInterval * rng.range(0.8, 1.2);
    const at = edgeSpawn(rng);
    motes.push(makeMote(pickKind(difficulty, rng), at.x, at.y, difficulty.moteSpeed, rng));
  }

  // Keep shards on the field: top the wave up to its quota.
  const wanted = Math.min(SHARDS_PER_WAVE, 4 + director.wave);
  if (shards.length < wanted && director.shardsSpawnedThisWave < SHARDS_PER_WAVE + director.wave) {
    shards.push(makeShard(
      rng.range(60, ARENA_W - 60),
      rng.range(90, ARENA_H - 60),
      rng,
    ));
    director.shardsSpawnedThisWave++;
  }

  if (director.waveTime >= WAVE_SECONDS) {
    director.wave++;
    director.waveTime = 0;
    director.spawnTimer = 1.0;
    director.shardsSpawnedThisWave = 0;
    return 'wave-clear';
  }
  return null;
}

/** Reset the director for a fresh run. */
export function resetWaveDirector(director) {
  director.wave = 1;
  director.waveTime = 0;
  director.spawnTimer = 1.2;
  director.shardsSpawnedThisWave = 0;
}
