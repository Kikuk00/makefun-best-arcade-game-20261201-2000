// Wispkeeper — Ember Harvest: the HUD and the big screens.
// Score top centre, lives top left, wave top right, combo and dash
// meters along the bottom. Title, pause and game-over are full
// overlays drawn on the same canvas so every screenshot is one
// honest frame of the game.

import { ARENA_WIDTH, ARENA_HEIGHT, PALETTE, LIVES, COMBO, DASH, WAVE } from './config.js';

function centerText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function leftText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function rightText(ctx, text, x, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawPanel(ctx, x, y, width, height) {
  ctx.fillStyle = PALETTE.panelFill;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();
}

function drawLanternIcon(ctx, x, y, radius, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.6)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lit ? PALETTE.wispGlow : '#3d2b57';
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(radius * 0.9, 0, 0, radius);
  ctx.quadraticCurveTo(-radius * 0.9, 0, 0, -radius);
  ctx.fill();
  ctx.fillStyle = lit ? '#241533' : '#241533';
  ctx.beginPath();
  ctx.arc(-radius * 0.28, -radius * 0.1, 1.4, 0, Math.PI * 2);
  ctx.arc(radius * 0.28, -radius * 0.1, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMeter(ctx, x, y, width, fraction, label, color) {
  ctx.fillStyle = 'rgba(10, 4, 22, 0.72)';
  ctx.strokeStyle = 'rgba(185, 168, 216, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, width, 14, 7);
  ctx.fill();
  ctx.stroke();
  const clamped = Math.max(0, Math.min(1, fraction));
  if (clamped > 0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, (width - 4) * clamped, 10, 5);
    ctx.fill();
  }
  leftText(ctx, label, x, y - 12, 'bold 12px system-ui, sans-serif', PALETTE.hudDim);
}

export function drawHud(ctx, state) {
  const wisp = state.wisp;
  // Top bar: lives left, score centre, wave right.
  leftText(ctx, 'LIVES', 22, 26, 'bold 13px system-ui, sans-serif', PALETTE.hudDim);
  for (let i = 0; i < LIVES.max; i += 1) {
    drawLanternIcon(ctx, 82 + i * 26, 26, 9, i < state.lives);
  }
  centerText(ctx, 'SCORE', ARENA_WIDTH / 2, 18, 'bold 13px system-ui, sans-serif', PALETTE.hudDim);
  centerText(ctx, String(state.score), ARENA_WIDTH / 2, 44, 'bold 30px system-ui, sans-serif', PALETTE.hudText);
  rightText(ctx, `WAVE ${state.waveDirector.wave}`, ARENA_WIDTH - 22, 26, 'bold 18px system-ui, sans-serif', PALETTE.hudText);
  const secondsLeft = Math.max(0, Math.ceil(state.waveDirector.timeLeft));
  rightText(ctx, `${secondsLeft}s`, ARENA_WIDTH - 22, 48, '13px system-ui, sans-serif', PALETTE.hudDim);

  // Bottom: combo meter left, dash meter right.
  const comboFraction = state.comboTimerLeft / COMBO.windowSeconds;
  const comboLabel = state.comboMultiplier > 1
    ? `COMBO x${state.comboMultiplier}`
    : 'COMBO';
  drawMeter(ctx, 22, ARENA_HEIGHT - 30, 170, comboFraction, comboLabel, PALETTE.emberGold);
  const dashReady = wisp.dashCooldownLeft <= 0;
  const dashFraction = dashReady ? 1 : 1 - wisp.dashCooldownLeft / DASH.cooldownSeconds;
  const dashLabel = dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING';
  drawMeter(
    ctx, ARENA_WIDTH - 192, ARENA_HEIGHT - 30, 170,
    dashFraction, dashLabel, dashReady ? '#7dffb0' : PALETTE.hudDim,
  );

  // Small hint line while the first wave is young.
  if (state.waveDirector.wave === 1 && state.elapsed < 6 && state.mode === 'playing') {
    centerText(
      ctx, 'Gather embers — dash through motes to smash them!',
      ARENA_WIDTH / 2, ARENA_HEIGHT - 58,
      '14px system-ui, sans-serif', PALETTE.hudDim,
    );
  }
}

export function drawTitleScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(10, 4, 22, 0.45)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  drawPanel(ctx, ARENA_WIDTH / 2 - 300, 92, 600, 356);
  const bob = Math.sin(time * 2) * 4;
  centerText(ctx, 'WISPKEEPER', ARENA_WIDTH / 2, 150 + bob, 'bold 52px system-ui, sans-serif', PALETTE.wispGlow);
  centerText(ctx, '— EMBER HARVEST —', ARENA_WIDTH / 2, 192, 'bold 16px system-ui, sans-serif', PALETTE.emberGold);
  centerText(ctx, 'A little lantern wisp in a dark violet night.', ARENA_WIDTH / 2, 232, '16px system-ui, sans-serif', PALETTE.hudText);
  centerText(ctx, 'Gather star embers. Dodge the gloom motes.', ARENA_WIDTH / 2, 258, '16px system-ui, sans-serif', PALETTE.hudText);
  centerText(ctx, 'Dash THROUGH a mote to smash it: +50.', ARENA_WIDTH / 2, 284, 'bold 16px system-ui, sans-serif', PALETTE.hudGold);
  centerText(ctx, 'Touch one without dashing and you lose a life.', ARENA_WIDTH / 2, 310, '16px system-ui, sans-serif', PALETTE.hudText);
  centerText(ctx, 'WASD / arrows or mouse to move  •  SPACE / click to dash', ARENA_WIDTH / 2, 352, '14px system-ui, sans-serif', PALETTE.hudDim);
  centerText(ctx, 'P pause  •  R restart  •  M mute', ARENA_WIDTH / 2, 376, '14px system-ui, sans-serif', PALETTE.hudDim);
  const blink = Math.floor(time * 1.6) % 2 === 0;
  if (blink) {
    centerText(ctx, 'PRESS ENTER OR CLICK TO PLAY', ARENA_WIDTH / 2, 420, 'bold 18px system-ui, sans-serif', PALETTE.hudText);
  }
  if (state.best > 0) {
    centerText(ctx, `BEST SCORE ${state.best}`, ARENA_WIDTH / 2, 470, 'bold 14px system-ui, sans-serif', PALETTE.hudDim);
  }
}

export function drawPauseScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 22, 0.6)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  drawPanel(ctx, ARENA_WIDTH / 2 - 220, ARENA_HEIGHT / 2 - 90, 440, 180);
  centerText(ctx, 'PAUSED', ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 40, 'bold 40px system-ui, sans-serif', PALETTE.hudText);
  centerText(ctx, `SCORE ${state.score}   •   WAVE ${state.waveDirector.wave}`, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 + 6, '16px system-ui, sans-serif', PALETTE.hudDim);
  centerText(ctx, 'P to resume  •  R to restart', ARENA_WIDTH / 2, ARENA_HEIGHT / 2 + 44, '15px system-ui, sans-serif', PALETTE.hudText);
}

export function drawGameOverScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 22, 0.55)';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  drawPanel(ctx, ARENA_WIDTH / 2 - 280, 96, 560, 348);
  centerText(ctx, 'THE LIGHT FADES', ARENA_WIDTH / 2, 152, 'bold 44px system-ui, sans-serif', PALETTE.hudDanger);
  centerText(ctx, 'GAME OVER', ARENA_WIDTH / 2, 190, 'bold 18px system-ui, sans-serif', PALETTE.hudDim);
  centerText(ctx, 'FINAL SCORE', ARENA_WIDTH / 2, 232, 'bold 14px system-ui, sans-serif', PALETTE.hudDim);
  centerText(ctx, String(state.score), ARENA_WIDTH / 2, 272, 'bold 46px system-ui, sans-serif', PALETTE.hudGold);
  centerText(ctx, `WAVE REACHED ${state.waveDirector.wave}`, ARENA_WIDTH / 2, 316, '18px system-ui, sans-serif', PALETTE.hudText);
  centerText(ctx, `EMBERS GATHERED ${state.embersGathered}   •   MOTES SMASHED ${state.motesSmashed}`, ARENA_WIDTH / 2, 344, '15px system-ui, sans-serif', PALETTE.hudDim);
  const bestLine = state.score >= state.best && state.score > 0
    ? `NEW BEST! ${state.best}`
    : `BEST ${state.best}`;
  centerText(ctx, bestLine, ARENA_WIDTH / 2, 372, 'bold 16px system-ui, sans-serif', PALETTE.emberGold);
  centerText(ctx, 'PRESS R OR ENTER TO PLAY AGAIN', ARENA_WIDTH / 2, 412, 'bold 16px system-ui, sans-serif', PALETTE.hudText);
}

export function drawFlash(ctx, alpha, color) {
  if (alpha <= 0) return;
  ctx.fillStyle = color;
  ctx.globalAlpha = Math.max(0, Math.min(0.5, alpha));
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.globalAlpha = 1;
}
