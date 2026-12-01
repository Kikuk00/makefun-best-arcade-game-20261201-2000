// Wispkeeper — Ember Harvest: the things that move.
// The wisp, the gloom motes, the star embers and the spark particles
// are plain objects here; game.js owns the rules, this file owns the
// shapes of things and how they travel across the night field.

import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER,
  DASH,
  LIVES,
  MOTE,
  SHARD,
  PARTICLES,
} from './config.js';
import { range, randomAngle, randomEdgePoint, randomPointInArena } from './random.js';

export function createWisp() {
  return {
    x: PLAYER.startX,
    y: PLAYER.startY,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    facing: -Math.PI / 2,
    dashTimeLeft: 0,
    dashCooldownLeft: 0,
    invulnerableLeft: 0,
    trail: [],
    flicker: 0,
  };
}

export function resetWisp(wisp) {
  wisp.x = PLAYER.startX;
  wisp.y = PLAYER.startY;
  wisp.vx = 0;
  wisp.vy = 0;
  wisp.facing = -Math.PI / 2;
  wisp.dashTimeLeft = 0;
  wisp.dashCooldownLeft = 0;
  wisp.invulnerableLeft = 0;
  wisp.trail = [];
}

export function createMote(kind, rng, wave) {
  const edge = randomEdgePoint(rng, ARENA_WIDTH, ARENA_HEIGHT, MOTE.spawnMargin);
  const angle = randomAngle(rng);
  const base = {
    kind,
    x: edge.x,
    y: edge.y,
    vx: 0,
    vy: 0,
    angle,
    wobblePhase: rng() * Math.PI * 2,
    wobbleSpeed: range(rng, 1.1, 2.3),
    age: 0,
    seed: rng(),
  };
  if (kind === 'chaser') {
    base.radius = MOTE.chaserRadius;
    base.speed = MOTE.chaserSpeed + wave * 6;
  } else if (kind === 'splitter') {
    base.radius = MOTE.splitterRadius;
    base.speed = MOTE.splitterSpeed + wave * 4;
  } else if (kind === 'small') {
    base.radius = MOTE.smallRadius;
    base.speed = MOTE.smallSpeed + wave * 5;
    base.x = range(rng, 60, ARENA_WIDTH - 60);
    base.y = range(rng, 60, ARENA_HEIGHT - 60);
  } else {
    base.kind = 'drifter';
    base.radius = MOTE.drifterRadius;
    base.speed = range(rng, MOTE.drifterSpeedMin, MOTE.drifterSpeedMax) + wave * 5;
  }
  base.vx = Math.cos(angle) * base.speed;
  base.vy = Math.sin(angle) * base.speed;
  return base;
}

export function splitMoteIntoSmalls(mote, rng) {
  const children = [];
  for (let i = 0; i < 2; i += 1) {
    const angle = randomAngle(rng);
    children.push({
      kind: 'small',
      x: mote.x + Math.cos(angle) * 14,
      y: mote.y + Math.sin(angle) * 14,
      vx: Math.cos(angle) * MOTE.smallSpeed,
      vy: Math.sin(angle) * MOTE.smallSpeed,
      angle,
      radius: MOTE.smallRadius,
      speed: MOTE.smallSpeed,
      wobblePhase: rng() * Math.PI * 2,
      wobbleSpeed: range(rng, 1.6, 2.6),
      age: 0,
      seed: rng(),
    });
  }
  return children;
}

export function updateMote(mote, wisp, dt) {
  mote.age += dt;
  if (mote.kind === 'chaser') {
    const dx = wisp.x - mote.x;
    const dy = wisp.y - mote.y;
    const distance = Math.hypot(dx, dy) || 1;
    const want = Math.atan2(dy, dx);
    let diff = want - mote.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-MOTE.chaserTurnRate * dt, Math.min(MOTE.chaserTurnRate * dt, diff));
    mote.angle += turn;
    mote.vx = Math.cos(mote.angle) * mote.speed;
    mote.vy = Math.sin(mote.angle) * mote.speed;
  } else if (mote.kind === 'drifter' || mote.kind === 'splitter') {
    const wobble = Math.sin(mote.age * mote.wobbleSpeed + mote.wobblePhase);
    const px = -Math.sin(mote.angle);
    const py = Math.cos(mote.angle);
    mote.vx = Math.cos(mote.angle) * mote.speed + px * wobble * MOTE.wobbleAmplitude;
    mote.vy = Math.sin(mote.angle) * mote.speed + py * wobble * MOTE.wobbleAmplitude;
  }
  mote.x += mote.vx * dt;
  mote.y += mote.vy * dt;
  const margin = 60;
  if (mote.x < -margin) mote.x = ARENA_WIDTH + margin - 4;
  if (mote.x > ARENA_WIDTH + margin) mote.x = -margin + 4;
  if (mote.y < -margin) mote.y = ARENA_HEIGHT + margin - 4;
  if (mote.y > ARENA_HEIGHT + margin) mote.y = -margin + 4;
}

export function createShard(rng, wisp) {
  let point = randomPointInArena(rng, ARENA_WIDTH, ARENA_HEIGHT, 48);
  let guard = 0;
  while (Math.hypot(point.x - wisp.x, point.y - wisp.y) < 120 && guard < 12) {
    point = randomPointInArena(rng, ARENA_WIDTH, ARENA_HEIGHT, 48);
    guard += 1;
  }
  return {
    x: point.x,
    y: point.y,
    radius: SHARD.radius,
    phase: rng() * Math.PI * 2,
    spin: range(rng, 0.8, 1.6),
    age: 0,
    collected: false,
  };
}

export function updateShard(shard, wisp, dt) {
  shard.age += dt;
  const dx = wisp.x - shard.x;
  const dy = wisp.y - shard.y;
  const distance = Math.hypot(dx, dy);
  if (distance < SHARD.magnetRadius && distance > 1) {
    const pull = SHARD.magnetPull * (1 - distance / SHARD.magnetRadius);
    shard.x += (dx / distance) * pull * dt;
    shard.y += (dy / distance) * pull * dt;
  }
}

export function createParticle(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color };
}

export function burstParticles(list, x, y, count, rng, colors, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = randomAngle(rng);
    const power = range(rng, 0.3, 1) * (speed || 220);
    const life = range(rng, PARTICLES.sparkLifeMin, PARTICLES.sparkLifeMax);
    list.push(
      createParticle(
        x,
        y,
        Math.cos(angle) * power,
        Math.sin(angle) * power,
        life,
        range(rng, 2, 4.5),
        colors[Math.floor(rng() * colors.length) % colors.length],
      ),
    );
  }
  while (list.length > PARTICLES.maxParticles) list.shift();
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life -= dt;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.2 * dt;
    p.vy *= 1 - 2.2 * dt;
  }
}

export function updateWispTrail(wisp) {
  wisp.trail.unshift({ x: wisp.x, y: wisp.y, life: 0.35 });
  if (wisp.trail.length > DASH.trailLength) wisp.trail.pop();
  for (const dot of wisp.trail) dot.life -= 0.016;
  wisp.trail = wisp.trail.filter((dot) => dot.life > 0);
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function circlesOverlap(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}

export function clampWispToArena(wisp) {
  const r = wisp.radius;
  if (wisp.x < r) {
    wisp.x = r;
    wisp.vx = Math.max(0, wisp.vx);
  }
  if (wisp.x > ARENA_WIDTH - r) {
    wisp.x = ARENA_WIDTH - r;
    wisp.vx = Math.min(0, wisp.vx);
  }
  if (wisp.y < r) {
    wisp.y = r;
    wisp.vy = Math.max(0, wisp.vy);
  }
  if (wisp.y > ARENA_HEIGHT - r) {
    wisp.y = ARENA_HEIGHT - r;
    wisp.vy = Math.min(0, wisp.vy);
  }
}

export function knockWispAway(wisp, fromX, fromY) {
  const dx = wisp.x - fromX;
  const dy = wisp.y - fromY;
  const distance = Math.hypot(dx, dy) || 1;
  wisp.vx = (dx / distance) * LIVES.knockbackSpeed;
  wisp.vy = (dy / distance) * LIVES.knockbackSpeed;
  wisp.invulnerableLeft = LIVES.invulnerableSeconds;
}
