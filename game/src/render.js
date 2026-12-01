// render.js — everything drawn on the canvas: the night sky, the star
// embers, the gloom motes, the lantern wisp and its sparks. All art is
// drawn in code; there are no image files.

import { ARENA_W, ARENA_H, COLORS } from './config.js';

/** A field of background stars, fixed per seed so the sky never flickers. */
export function makeStarfield(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng.range(0, ARENA_W),
      y: rng.range(0, ARENA_H),
      radius: rng.range(0.6, 2.0),
      twinkle: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.6),
    });
  }
  return stars;
}

/** Paint the night: a violet gradient, twinkling stars, a soft vignette. */
export function drawBackground(ctx, stars, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA_H);
  gradient.addColorStop(0, COLORS.nightTop);
  gradient.addColorStop(1, COLORS.nightBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);

  // A faint nebula glow, upper left, so the field is never flat black.
  const nebula = ctx.createRadialGradient(200, 120, 10, 200, 120, 340);
  nebula.addColorStop(0, 'rgba(120, 80, 200, 0.20)');
  nebula.addColorStop(1, 'rgba(120, 80, 200, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);

  for (const star of stars) {
    const glow = 0.45 + 0.55 * Math.abs(Math.sin(time * star.speed + star.twinkle));
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#e8e2ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A thin ember-gold frame so the arena edge reads at a glance.
  ctx.strokeStyle = 'rgba(255, 201, 77, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, ARENA_W - 8, ARENA_H - 8);
}

/** A star ember: a four-point sparkle with a warm pulsing halo. */
export function drawShard(ctx, shard, time) {
  const pulse = 0.75 + 0.25 * Math.sin(time * 3 + shard.pulsePhase);
  const halo = ctx.createRadialGradient(shard.x, shard.y, 1, shard.x, shard.y, 26 * pulse);
  halo.addColorStop(0, 'rgba(255, 201, 77, 0.55)');
  halo.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(shard.x, shard.y, 26 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(Math.sin(time * 2 + shard.pulsePhase) * 0.3);
  ctx.fillStyle = COLORS.emberHot;
  const r = shard.radius * pulse;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.5);
  ctx.quadraticCurveTo(r * 0.35, -r * 0.35, r * 1.5, 0);
  ctx.quadraticCurveTo(r * 0.35, r * 0.35, 0, r * 1.5);
  ctx.quadraticCurveTo(-r * 0.35, r * 0.35, -r * 1.5, 0);
  ctx.quadraticCurveTo(-r * 0.35, -r * 0.35, 0, -r * 1.5);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = COLORS.ember;
  ctx.beginPath();
  ctx.arc(shard.x, shard.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

/** A gloom mote: a dark spiked blob with a cold teal core. Splitters carry
 *  a second inner ring so the player can tell them apart. */
export function drawMote(ctx, mote) {
  ctx.save();
  ctx.translate(mote.x, mote.y);
  ctx.rotate(mote.rot);
  const spikes = mote.kind === 'small' ? 7 : 9;
  const outer = mote.radius + 5;
  const inner = mote.radius * 0.72;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (i / (spikes * 2)) * Math.PI * 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = mote.kind === 'chaser' ? '#123f4a' : COLORS.gloomDark;
  ctx.fill();
  ctx.strokeStyle = COLORS.gloomSpike;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = COLORS.gloom;
  ctx.beginPath();
  ctx.arc(mote.x, mote.y, mote.radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9fff8';
  ctx.beginPath();
  ctx.arc(mote.x - mote.radius * 0.14, mote.y - mote.radius * 0.14, mote.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();

  if (mote.kind === 'splitter') {
    ctx.strokeStyle = COLORS.gloom;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.radius * 0.68, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (mote.kind === 'chaser') {
    // Chasers glare: two small eyes aimed at the wisp.
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(mote.x - 5, mote.y - 3, 1.8, 0, Math.PI * 2);
    ctx.arc(mote.x + 5, mote.y - 3, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The lantern wisp: a warm glowing flame in a little brass cage, with a
 *  fading ember trail. While invulnerable it blinks; while dashing it
 *  stretches along its dash direction. */
export function drawPlayer(ctx, player, time) {
  // Ember trail, oldest faintest.
  for (let i = player.trail.length - 1; i >= 1; i--) {
    const point = player.trail[i];
    const fade = 1 - i / player.trail.length;
    ctx.globalAlpha = fade * 0.35;
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.arc(point.x, point.y, player.radius * 0.55 * fade + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blinking = player.invuln > 0 && Math.floor(time * 12) % 2 === 0;
  if (blinking) ctx.globalAlpha = 0.35;

  const halo = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 52);
  halo.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 52, 0, Math.PI * 2);
  ctx.fill();

  const stretch = player.dashTime > 0 ? 1.35 : 1;
  const angle = Math.atan2(player.faceY, player.faceX);
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(angle);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));

  // Brass cage.
  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-player.radius, 0);
  ctx.lineTo(player.radius, 0);
  ctx.moveTo(0, -player.radius);
  ctx.lineTo(0, player.radius);
  ctx.stroke();

  // The flame inside, flickering.
  const flicker = 1 + Math.sin(time * 11) * 0.08 + Math.sin(time * 23) * 0.05;
  const flame = ctx.createRadialGradient(0, 0, 1, 0, 0, player.radius * 0.8 * flicker);
  flame.addColorStop(0, COLORS.wispCore);
  flame.addColorStop(0.6, COLORS.wispGlow);
  flame.addColorStop(1, 'rgba(255, 120, 40, 0.15)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius * 0.8 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** Sparks from pickups, smashes and hits; each fades with its life. */
export function drawParticles(ctx, particles) {
  for (const particle of particles) {
    const fade = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = fade;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * fade + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
