// hud.js — the heads-up display and the screens around play: the title,
// the wave banner, the pause card and the game-over card. The HUD keeps
// the arcade contract visible at all times: score across the top, lives in
// a corner, the wave number in the other corner.

import { ARENA_W, ARENA_H, COLORS, COMBO_WINDOW_SECONDS, DASH_COOLDOWN_SECONDS, WAVE_SECONDS } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function centerText(ctx, text, y, size, color, bold) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, ARENA_W / 2, y);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255, 201, 77, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

/** The in-play HUD: score top centre, lives top left, wave top right,
 *  combo and dash meters along the bottom. */
export function drawHud(ctx, state) {
  // Score, big, top centre.
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`SCORE ${state.score}`, ARENA_W / 2, 12);
  ctx.font = `14px ${FONT}`;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`BEST ${state.best}`, ARENA_W / 2, 50);

  // Lives, top left: little lantern flames, one per life.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText('LIVES', 16, 16);
  for (let i = 0; i < state.lives; i++) {
    const x = 24 + i * 30;
    const y = 48;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.emberHot;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`CREDITS ${state.lives}`, 16, 66);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`WAVE ${state.wave}`, ARENA_W - 16, 14);
  const waveProgress = state.waveTime / WAVE_SECONDS;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(ARENA_W - 156, 46, 140, 6);
  ctx.fillStyle = COLORS.ember;
  ctx.fillRect(ARENA_W - 156, 46, 140 * Math.min(1, waveProgress), 6);

  // Combo meter, bottom left: only while a combo is alive.
  if (state.combo > 1) {
    ctx.textAlign = 'left';
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillStyle = COLORS.ember;
    ctx.fillText(`COMBO x${state.combo}`, 16, ARENA_H - 46);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(16, ARENA_H - 24, 140, 6);
    ctx.fillStyle = COLORS.ember;
    ctx.fillRect(16, ARENA_H - 24, 140 * (state.comboTimer / COMBO_WINDOW_SECONDS), 6);
  }

  // Dash readiness, bottom right.
  ctx.textAlign = 'right';
  const dashReady = state.dashCooldown <= 0;
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = dashReady ? COLORS.ember : COLORS.textDim;
  ctx.fillText(dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH…', ARENA_W - 16, ARENA_H - 46);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(ARENA_W - 156, ARENA_H - 24, 140, 6);
  ctx.fillStyle = dashReady ? COLORS.ember : '#7a6f9e';
  const dashFill = dashReady ? 1 : 1 - state.dashCooldown / DASH_COOLDOWN_SECONDS;
  ctx.fillRect(ARENA_W - 156, ARENA_H - 24, 140 * dashFill, 6);
}

/** The title screen: name, the one rule, the controls, start prompt. */
export function drawTitle(ctx, best, time) {
  ctx.fillStyle = 'rgba(8, 5, 20, 0.45)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  centerText(ctx, 'WISPKEEPER', 130, 64, COLORS.ember, true);
  centerText(ctx, '— EMBER HARVEST —', 178, 22, COLORS.textDim, false);
  centerText(ctx, 'Gather the star embers. Dodge the gloom motes.', 232, 20, COLORS.text, false);
  centerText(ctx, 'Dash THROUGH a mote to smash it — +50, but mistime it and it costs a life.', 262, 18, COLORS.textDim, false);

  panel(ctx, ARENA_W / 2 - 250, 300, 500, 108);
  centerText(ctx, 'MOVE  —  WASD / ARROWS or hold the MOUSE', 326, 17, COLORS.text, false);
  centerText(ctx, 'DASH  —  SPACE or CLICK', 356, 17, COLORS.text, false);
  centerText(ctx, 'PAUSE  P      MUTE  M      RESTART  R', 386, 17, COLORS.textDim, false);

  const blink = Math.floor(time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS ENTER OR CLICK TO PLAY', 452, 22, COLORS.emberHot, true);
  if (best > 0) centerText(ctx, `BEST SCORE ${best}`, 492, 16, COLORS.textDim, false);
}

/** The wave banner, shown briefly as a new wave begins. */
export function drawWaveBanner(ctx, wave, alpha) {
  ctx.globalAlpha = alpha;
  centerText(ctx, `WAVE ${wave}`, ARENA_H / 2 - 40, 52, COLORS.ember, true);
  centerText(ctx, wave === 1 ? 'The night wakes up…' : 'Faster. Hungrier. Brighter embers.', ARENA_H / 2 + 8, 19, COLORS.text, false);
  ctx.globalAlpha = 1;
}

/** A floating score popup is drawn by the game, not the HUD; this is the
 *  small "wave cleared" bonus line. */
export function drawWaveClear(ctx, wave, bonus, alpha) {
  ctx.globalAlpha = alpha;
  centerText(ctx, `WAVE ${wave} CLEARED  +${bonus}`, 120, 26, COLORS.emberHot, true);
  ctx.globalAlpha = 1;
}

/** The pause card. */
export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8, 5, 20, 0.6)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  panel(ctx, ARENA_W / 2 - 220, ARENA_H / 2 - 80, 440, 160);
  centerText(ctx, 'PAUSED', ARENA_H / 2 - 36, 40, COLORS.text, true);
  centerText(ctx, 'Press P to keep playing, or R to restart', ARENA_H / 2 + 18, 18, COLORS.textDim, false);
}

/** Game over: the final score front and centre, with the wave reached and
 *  the best score, and the instant-restart prompt. */
export function drawGameOver(ctx, state, time) {
  ctx.fillStyle = 'rgba(8, 5, 20, 0.62)';
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  panel(ctx, ARENA_W / 2 - 260, 110, 520, 300);
  centerText(ctx, 'GAME OVER', 168, 46, COLORS.danger, true);
  centerText(ctx, 'The gloom takes the last ember…', 212, 18, COLORS.textDim, false);
  centerText(ctx, `FINAL SCORE  ${state.score}`, 268, 34, COLORS.emberHot, true);
  centerText(ctx, `WAVE REACHED  ${state.wave}      EMBERS  ${state.embers}`, 312, 18, COLORS.text, false);
  centerText(ctx, `BEST SCORE  ${state.best}`, 342, 18, COLORS.textDim, false);
  const blink = Math.floor(time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', 384, 20, COLORS.ember, true);
}
