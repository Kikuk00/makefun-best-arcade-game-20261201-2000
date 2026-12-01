// Wispkeeper — Ember Harvest: every pixel of art, drawn in code.
// A dark violet night, a glowing lantern wisp, golden star embers
// and gloom motes with angry eyes. No images, no fonts from the
// network — the canvas and the system font stack do all of it.

import { ARENA_WIDTH, ARENA_HEIGHT, PALETTE } from './config.js';

export function createStarfield(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng() * ARENA_WIDTH,
      y: rng() * ARENA_HEIGHT,
      radius: 0.6 + rng() * 1.5,
      twinkleSpeed: 0.6 + rng() * 2.2,
      phase: rng() * Math.PI * 2,
      warm: rng() < 0.25,
    });
  }
  return stars;
}

function drawNightSky(ctx, stars, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA_HEIGHT);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Soft nebula blooms, fixed in place, barely moving.
  ctx.save();
  ctx.globalAlpha = 0.16;
  const blooms = [
    { x: 180, y: 120, r: 150, color: '#7b4dff' },
    { x: 780, y: 400, r: 170, color: '#b14dff' },
    { x: 500, y: 80, r: 120, color: '#4d7dff' },
  ];
  for (const bloom of blooms) {
    const glow = ctx.createRadialGradient(
      bloom.x, bloom.y, 0, bloom.x, bloom.y, bloom.r,
    );
    glow.addColorStop(0, bloom.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bloom.x, bloom.y, bloom.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Twinkling stars.
  for (const star of stars) {
    const shimmer = 0.45 + 0.55 * Math.abs(Math.sin(time * star.twinkleSpeed + star.phase));
    ctx.globalAlpha = shimmer;
    ctx.fillStyle = star.warm ? '#ffe9c4' : PALETTE.starWhite;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawArenaFrame(ctx, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 110, 220, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, ARENA_WIDTH - 12, ARENA_HEIGHT - 12);
  ctx.strokeStyle = 'rgba(150, 110, 220, 0.12)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, ARENA_WIDTH - 20, ARENA_HEIGHT - 20);
  // Gentle vignette so the eye stays on the centre of the field.
  const vignette = ctx.createRadialGradient(
    ARENA_WIDTH / 2, ARENA_HEIGHT / 2, ARENA_HEIGHT * 0.42,
    ARENA_WIDTH / 2, ARENA_HEIGHT / 2, ARENA_HEIGHT * 0.95,
  );
  vignette.addColorStop(0, 'rgba(8, 3, 16, 0)');
  vignette.addColorStop(1, 'rgba(8, 3, 16, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.restore();
}

export function drawShard(ctx, shard) {
  const bob = Math.sin(shard.age * 2.4 + shard.phase) * 3;
  const pulse = 1 + 0.12 * Math.sin(shard.age * 4 + shard.phase);
  const x = shard.x;
  const y = shard.y + bob;
  const r = shard.radius * pulse;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(shard.age * shard.spin) * 0.35);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.6);
  glow.addColorStop(0, 'rgba(255, 201, 77, 0.55)');
  glow.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Four-point star.
  ctx.fillStyle = PALETTE.emberGold;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
  ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
  ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
  ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
  ctx.fill();
  ctx.fillStyle = PALETTE.emberCore;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function moteEyeColor(kind) {
  if (kind === 'chaser') return PALETTE.moteEyeChaser;
  if (kind === 'splitter') return PALETTE.moteEyeSplitter;
  return PALETTE.moteEye;
}

export function drawMote(ctx, mote, time) {
  const r = mote.radius;
  const wobble = Math.sin(time * 3 + mote.seed * 9) * 0.08;
  ctx.save();
  ctx.translate(mote.x, mote.y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
  glow.addColorStop(0, 'rgba(75, 42, 110, 0.5)');
  glow.addColorStop(1, 'rgba(75, 42, 110, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // Lumpy gloom body.
  ctx.fillStyle = PALETTE.moteBody;
  ctx.strokeStyle = PALETTE.moteEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const lump = 1 + wobble * Math.sin(angle * 3 + mote.seed * 6);
    const px = Math.cos(angle) * r * lump;
    const py = Math.sin(angle) * r * lump;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Angry eyes that track the wisp's direction.
  const lookX = Math.cos(mote.angle) * r * 0.22;
  const lookY = Math.sin(mote.angle) * r * 0.22;
  const eyeColor = moteEyeColor(mote.kind);
  const eyeOffsets = mote.kind === 'splitter'
    ? [{ x: -r * 0.38, y: -r * 0.28 }, { x: r * 0.38, y: -r * 0.28 }, { x: 0, y: r * 0.3 }]
    : [{ x: -r * 0.34, y: -r * 0.18 }, { x: r * 0.34, y: -r * 0.18 }];
  for (const offset of eyeOffsets) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(offset.x + lookX, offset.y + lookY, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0b2e';
    ctx.beginPath();
    ctx.arc(offset.x + lookX, offset.y + lookY, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  // Splitter cracks.
  if (mote.kind === 'splitter') {
    ctx.strokeStyle = 'rgba(199, 125, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, r * 0.1);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(r * 0.5, r * 0.05);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWisp(ctx, wisp, time) {
  const blinking = wisp.invulnerableLeft > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  // Golden trail.
  for (let i = wisp.trail.length - 1; i >= 0; i -= 1) {
    const dot = wisp.trail[i];
    const fade = Math.max(0, dot.life / 0.35);
    ctx.globalAlpha = fade * 0.45;
    ctx.fillStyle = PALETTE.wispGlow;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, wisp.radius * 0.55 * fade + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = blinking ? 0.35 : 1;
  const glowRadius = wisp.radius * (wisp.dashTimeLeft > 0 ? 5.2 : 4.1);
  const glow = ctx.createRadialGradient(
    wisp.x, wisp.y, 0, wisp.x, wisp.y, glowRadius,
  );
  glow.addColorStop(0, 'rgba(255, 215, 106, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 140, 66, 0.18)');
  glow.addColorStop(1, 'rgba(255, 140, 66, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(wisp.x, wisp.y, glowRadius, 0, Math.PI * 2);
  ctx.fill();
  // Lantern body: a warm flame teardrop.
  const flicker = 1 + 0.06 * Math.sin(time * 9 + wisp.flicker);
  ctx.translate(wisp.x, wisp.y);
  ctx.rotate(wisp.facing + Math.PI / 2);
  ctx.scale(flicker, 1 / flicker);
  const body = ctx.createLinearGradient(0, -wisp.radius, 0, wisp.radius);
  body.addColorStop(0, PALETTE.wispBody);
  body.addColorStop(0.6, PALETTE.wispGlow);
  body.addColorStop(1, PALETTE.wispFlame);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -wisp.radius * 1.25);
  ctx.quadraticCurveTo(wisp.radius * 0.95, -wisp.radius * 0.1, wisp.radius * 0.62, wisp.radius * 0.55);
  ctx.quadraticCurveTo(0, wisp.radius * 1.05, -wisp.radius * 0.62, wisp.radius * 0.55);
  ctx.quadraticCurveTo(-wisp.radius * 0.95, -wisp.radius * 0.1, 0, -wisp.radius * 1.25);
  ctx.fill();
  // Lantern cap and happy face.
  ctx.fillStyle = '#7a4a1f';
  ctx.fillRect(-wisp.radius * 0.42, -wisp.radius * 1.32, wisp.radius * 0.84, wisp.radius * 0.3);
  ctx.fillStyle = '#241533';
  ctx.beginPath();
  ctx.arc(-wisp.radius * 0.28, -wisp.radius * 0.1, 1.8, 0, Math.PI * 2);
  ctx.arc(wisp.radius * 0.28, -wisp.radius * 0.1, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#241533';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, wisp.radius * 0.12, wisp.radius * 0.26, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const fade = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * fade + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state, time) {
  drawNightSky(ctx, state.stars, time);
  for (const shard of state.shards) drawShard(ctx, shard);
  for (const mote of state.motes) drawMote(ctx, mote, time);
  drawParticles(ctx, state.particles);
  drawWisp(ctx, state.wisp, time);
  drawArenaFrame(ctx, time);
}
