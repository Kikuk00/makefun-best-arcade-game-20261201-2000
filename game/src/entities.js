// entities.js — the things that live in the arena: the wisp, gloom motes,
// star embers and the sparks they leave behind. Each factory makes a plain
// object; each update function moves one kind by one fixed step.

import {
  ARENA_W, ARENA_H, PLAYER_RADIUS, PLAYER_SPEED, PLAYER_ACCEL,
  PLAYER_FRICTION, DASH_SPEED, DASH_SECONDS, DASH_COOLDOWN_SECONDS,
  MOTE_RADIUS, MOTE_SMALL_RADIUS, SHARD_RADIUS, TRAIL_MAX,
} from './config.js';

/** The lantern wisp the player steers. */
export function makePlayer() {
  return {
    x: ARENA_W / 2,
    y: ARENA_H / 2 + 60,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    faceX: 0,
    faceY: -1,
    dashTime: 0, // seconds of dash left
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    invuln: 0, // seconds of post-hit protection left
    trail: [], // past positions for the ember trail
  };
}

/** A gloom mote. kind: 'drifter' (straight), 'chaser' (slowly homes in),
 *  'splitter' (bursts into two small motes when dash-smashed). */
export function makeMote(kind, x, y, speed, rng) {
  const angle = rng ? rng.range(0, Math.PI * 2) : 0;
  return {
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: kind === 'small' ? MOTE_SMALL_RADIUS : MOTE_RADIUS,
    spin: rng ? rng.range(-2.4, 2.4) : 0,
    rot: rng ? rng.range(0, Math.PI * 2) : 0,
    wobble: rng ? rng.range(0, Math.PI * 2) : 0,
    speed,
    born: 0,
  };
}

/** A star ember to gather. pulsePhase staggers the glow. */
export function makeShard(x, y, rng) {
  return {
    x,
    y,
    radius: SHARD_RADIUS,
    vx: rng ? rng.range(-14, 14) : 0,
    vy: rng ? rng.range(-10, 10) : 0,
    pulsePhase: rng ? rng.range(0, Math.PI * 2) : 0,
    age: 0,
  };
}

/** One spark of a burst: position, velocity, life, colour, size. */
export function makeParticle(x, y, vx, vy, life, color, size) {
  return { x, y, vx, vy, life, maxLife: life, color, size };
}

/** Move the wisp one step. steerX/steerY is the -1..1 wish direction;
 *  while dashing the wisp flies straight along its dash direction. */
export function updatePlayer(player, steerX, steerY, dt) {
  if (player.dashTime > 0) {
    player.dashTime -= dt;
    player.vx = player.dashDirX * DASH_SPEED;
    player.vy = player.dashDirY * DASH_SPEED;
  } else {
    player.vx += steerX * PLAYER_ACCEL * dt;
    player.vy += steerY * PLAYER_ACCEL * dt;
    const damp = Math.max(0, 1 - PLAYER_FRICTION * dt);
    player.vx *= damp;
    player.vy *= damp;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER_SPEED) {
      player.vx = (player.vx / speed) * PLAYER_SPEED;
      player.vy = (player.vy / speed) * PLAYER_SPEED;
    }
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  // The arena walls are soft: the wisp slides along them, never leaves.
  if (player.x < player.radius) { player.x = player.radius; player.vx = Math.max(0, player.vx); }
  if (player.x > ARENA_W - player.radius) { player.x = ARENA_W - player.radius; player.vx = Math.min(0, player.vx); }
  if (player.y < player.radius) { player.y = player.radius; player.vy = Math.max(0, player.vy); }
  if (player.y > ARENA_H - player.radius) { player.y = ARENA_H - player.radius; player.vy = Math.min(0, player.vy); }
  const moving = Math.hypot(player.vx, player.vy);
  if (moving > 20) {
    player.faceX = player.vx / moving;
    player.faceY = player.vy / moving;
  }
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  player.trail.unshift({ x: player.x, y: player.y });
  if (player.trail.length > TRAIL_MAX) player.trail.pop();
}

/** Start a dash in the wisp's facing direction (or the given one). */
export function startDash(player, dirX, dirY) {
  if (player.dashCooldown > 0 || player.dashTime > 0) return false;
  const len = Math.hypot(dirX, dirY) || 1;
  player.dashDirX = dirX / len;
  player.dashDirY = dirY / len;
  player.dashTime = DASH_SECONDS;
  player.dashCooldown = DASH_COOLDOWN_SECONDS;
  return true;
}

/** Move one mote one step. Chasers bend toward the wisp; drifters wander;
 *  all of them bounce softly off the arena walls. */
export function updateMote(mote, player, dt) {
  mote.born += dt;
  mote.rot += mote.spin * dt;
  mote.wobble += dt;
  if (mote.kind === 'chaser') {
    const dx = player.x - mote.x;
    const dy = player.y - mote.y;
    const dist = Math.hypot(dx, dy) || 1;
    const steer = 90 * dt; // turn rate, px/s^2 toward the wisp
    mote.vx += (dx / dist) * steer;
    mote.vy += (dy / dist) * steer;
    const speed = Math.hypot(mote.vx, mote.vy);
    const cap = mote.speed * 1.35;
    if (speed > cap) {
      mote.vx = (mote.vx / speed) * cap;
      mote.vy = (mote.vy / speed) * cap;
    }
  } else {
    // Drifters wander: a slow sine wobble keeps their paths readable.
    const wob = Math.sin(mote.wobble * 1.7) * 22 * dt;
    mote.vx += wob * 0.4;
    mote.vy += wob * 0.2;
  }
  mote.x += mote.vx * dt;
  mote.y += mote.vy * dt;
  if (mote.x < mote.radius) { mote.x = mote.radius; mote.vx = Math.abs(mote.vx); }
  if (mote.x > ARENA_W - mote.radius) { mote.x = ARENA_W - mote.radius; mote.vx = -Math.abs(mote.vx); }
  if (mote.y < mote.radius) { mote.y = mote.radius; mote.vy = Math.abs(mote.vy); }
  if (mote.y > ARENA_H - mote.radius) { mote.y = ARENA_H - mote.radius; mote.vy = -Math.abs(mote.vy); }
}

/** Drift a shard one step; shards bounce gently inside the arena. */
export function updateShard(shard, dt) {
  shard.age += dt;
  shard.x += shard.vx * dt;
  shard.y += shard.vy * dt;
  if (shard.x < shard.radius || shard.x > ARENA_W - shard.radius) shard.vx *= -1;
  if (shard.y < shard.radius || shard.y > ARENA_H - shard.radius) shard.vy *= -1;
  shard.x = Math.min(Math.max(shard.x, shard.radius), ARENA_W - shard.radius);
  shard.y = Math.min(Math.max(shard.y, shard.radius), ARENA_H - shard.radius);
}

/** Advance particles one step; returns false once a particle has died. */
export function updateParticle(particle, dt) {
  particle.life -= dt;
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= Math.max(0, 1 - 3 * dt);
  particle.vy *= Math.max(0, 1 - 3 * dt);
  return particle.life > 0;
}

/** True when two circles touch. */
export function circlesTouch(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}
