// Wispkeeper — Ember Harvest: the wave director.
// Each wave lasts thirty seconds. The spawn clock ticks faster and
// the motes get quicker as waves climb; chasers join from wave 2
// and splitters from wave 3. Clearing a wave pays 100 x the wave.

import { WAVE } from './config.js';
import { createMote } from './entities.js';
import { pickWeighted } from './random.js';

export function createWaveDirector() {
  return {
    wave: 1,
    timeLeft: WAVE.lengthSeconds,
    spawnTimer: 0.8,
    motesSpawnedThisWave: 0,
  };
}

export function resetWaveDirector(director) {
  director.wave = 1;
  director.timeLeft = WAVE.lengthSeconds;
  director.spawnTimer = 0.8;
  director.motesSpawnedThisWave = 0;
}

export function spawnIntervalForWave(wave) {
  const interval =
    WAVE.firstSpawnInterval - (wave - 1) * WAVE.spawnSpeedUpPerWave;
  return Math.max(WAVE.minSpawnInterval, interval);
}

export function kindMixForWave(wave) {
  const entries = [{ value: 'drifter', weight: 10 }];
  if (wave >= WAVE.chaserFromWave) {
    entries.push({ value: 'chaser', weight: 3 + wave });
  }
  if (wave >= WAVE.splitterFromWave) {
    entries.push({ value: 'splitter', weight: 2 + wave });
  }
  return entries;
}

export function pickMoteKind(rng, wave) {
  return pickWeighted(rng, kindMixForWave(wave));
}

export function waveClearBonus(wave) {
  return WAVE.clearBasePoints * wave;
}

// Advance the director one fixed step. Returns 'cleared' when the
// wave timer runs out, 'spawned' when a mote was added, else 'tick'.
export function updateWaveDirector(director, state, rng, dt) {
  director.timeLeft -= dt;
  if (director.timeLeft <= 0) {
    return 'cleared';
  }
  director.spawnTimer -= dt;
  if (director.spawnTimer <= 0) {
    director.spawnTimer = spawnIntervalForWave(director.wave);
    if (state.motes.length < WAVE.maxMotesAlive) {
      const kind = pickMoteKind(rng, director.wave);
      state.motes.push(createMote(kind, rng, director.wave));
      director.motesSpawnedThisWave += 1;
      return 'spawned';
    }
  }
  return 'tick';
}

export function advanceToNextWave(director, state) {
  director.wave += 1;
  director.timeLeft = WAVE.lengthSeconds;
  director.spawnTimer = 0.6;
  director.motesSpawnedThisWave = 0;
  state.motes.length = 0;
}

export function waveProgress(director) {
  return 1 - director.timeLeft / WAVE.lengthSeconds;
}
