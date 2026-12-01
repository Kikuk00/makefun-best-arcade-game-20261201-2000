// shots.js — deterministic scenes for screenshots. A URL like
// ?shot=play&seed=7 freezes the game into a staged, readable moment:
// the same seed always builds the same field, so a screenshot taken
// today matches the game a player opens tomorrow.
//
//   shot=start  the title screen
//   shot=play   mid-wave play: score, lives, wave, combo, motes, embers
//   shot=dash   the wisp mid-dash, smashing a mote
//   shot=over   game over, with the final score shown
//
// Nothing here changes how the game plays; it only stages a state.

import { ARENA_W, ARENA_H } from './config.js';
import { makeMote, makeShard } from './entities.js';
import { startRun } from './game.js';

function placeMotes(game, specs) {
  game.motes = specs.map(([kind, x, y, speed]) => makeMote(kind, x, y, speed, game.rng));
}

function placeShards(game, points) {
  game.shards = points.map(([x, y]) => makeShard(x, y, game.rng));
}

/** Stage one of the named scenes on a fresh run. Returns true when a
 *  known shot was staged. */
export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;

  if (shot === 'start') {
    game.state = 'title';
    game.best = 1240;
    return true;
  }

  startRun(game);

  if (shot === 'play') {
    game.score = 1250;
    game.best = 2840;
    game.lives = 2;
    game.wave = 3;
    game.waveTime = 17;
    game.director.wave = 3;
    game.director.waveTime = 17;
    game.combo = 3;
    game.comboTimer = 2.1;
    game.embers = 42;
    game.player.x = 430;
    game.player.y = 300;
    game.player.faceX = 0.7;
    game.player.faceY = -0.7;
    game.player.trail = [
      { x: 400, y: 330 }, { x: 408, y: 322 }, { x: 416, y: 314 },
      { x: 424, y: 306 }, { x: 430, y: 300 },
    ];
    placeMotes(game, [
      ['drifter', 180, 150, 70],
      ['chaser', 700, 180, 82],
      ['drifter', 620, 420, 70],
      ['splitter', 300, 430, 64],
      ['drifter', 820, 330, 70],
      ['chaser', 120, 380, 82],
    ]);
    placeShards(game, [
      [520, 240], [560, 280], [350, 220], [680, 300],
      [250, 300], [760, 420], [480, 420], [150, 240],
    ]);
    game.bannerTime = 0;
    return true;
  }

  if (shot === 'dash') {
    game.score = 980;
    game.best = 2840;
    game.lives = 3;
    game.wave = 2;
    game.waveTime = 9;
    game.director.wave = 2;
    game.director.waveTime = 9;
    game.combo = 4;
    game.comboTimer = 2.6;
    game.embers = 31;
    game.player.x = 470;
    game.player.y = 290;
    game.player.faceX = 1;
    game.player.faceY = -0.15;
    game.player.dashTime = 0.1;
    game.player.dashCooldown = 0.8;
    game.dashCooldown = 0.8;
    game.player.dashDirX = 1;
    game.player.dashDirY = -0.15;
    game.player.trail = [
      { x: 330, y: 312 }, { x: 360, y: 308 }, { x: 390, y: 303 },
      { x: 420, y: 298 }, { x: 450, y: 293 }, { x: 470, y: 290 },
    ];
    placeMotes(game, [
      ['drifter', 560, 270, 70],
      ['chaser', 700, 150, 80],
      ['drifter', 250, 180, 64],
      ['splitter', 640, 430, 60],
      ['drifter', 180, 430, 64],
    ]);
    placeShards(game, [
      [600, 330], [380, 200], [720, 380], [300, 380], [520, 160],
    ]);
    game.popups.push({ x: 560, y: 240, text: '+50', life: 0.8, color: '#37e0c8' });
    game.bannerTime = 0;
    return true;
  }

  if (shot === 'over') {
    game.score = 2840;
    game.best = 2840;
    game.lives = 0;
    game.wave = 5;
    game.waveTime = 24;
    game.embers = 96;
    game.motesSmashed = 21;
    game.state = 'over';
    game.player.x = ARENA_W / 2;
    game.player.y = ARENA_H / 2 + 40;
    placeMotes(game, [
      ['drifter', 220, 160, 70],
      ['chaser', 720, 200, 82],
      ['drifter', 640, 420, 70],
    ]);
    placeShards(game, [[520, 240], [350, 300]]);
    return true;
  }

  return false;
}
