// The tide's creatures: five kinds, each with its own shape of approach, and
// the wave patterns that send them at the lantern. Enemies swim toward the
// centre; a Split Bloom bursts into two Wisps when shattered; a Shell Crab
// needs two shatters; the Gloom Leviathan boss needs three stun-and-shatter
// cycles and sheds escort Wisps as it closes in.

import { CENTRE, ENEMY, LANTERN } from './config.js';
import { pickRandom, randomAngle } from './random.js';

export const KIND_WISP = 'wisp';
export const KIND_EEL = 'eel';
export const KIND_BLOOM = 'bloom';
export const KIND_CRAB = 'crab';
export const KIND_LEVIATHAN = 'leviathan';

let nextId = 1;

/** Angle difference wrapped to [-PI, PI]. */
export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Distance from the lantern centre to an enemy. */
export function distanceToCentre(enemy) {
  return Math.hypot(enemy.x - CENTRE.x, enemy.y - CENTRE.y);
}

/** Angle from the lantern centre to an enemy. */
export function angleToCentre(enemy) {
  return Math.atan2(enemy.y - CENTRE.y, enemy.x - CENTRE.x);
}

/** Is `enemy` inside the beam cone at `aimAngle` with half-angle `half`? */
export function inBeam(enemy, aimAngle, half) {
  if (distanceToCentre(enemy) > LANTERN.beamLength + enemy.radius) return false;
  return Math.abs(angleDifference(angleToCentre(enemy), aimAngle)) <= half + Math.atan2(enemy.radius, Math.max(1, distanceToCentre(enemy)));
}

/** Build one enemy of `kind` at the tide's edge, aimed at the lantern. */
export function spawnEnemy(kind, random, speedScale, spawnAngle) {
  const spec = ENEMY[kind];
  const angle = spawnAngle !== undefined ? spawnAngle : randomAngle(random);
  const radius = LANTERN.spawnRadius + random() * 30;
  return {
    id: nextId,
    kind,
    x: CENTRE.x + Math.cos(angle) * radius,
    y: CENTRE.y + Math.sin(angle) * radius,
    radius: spec.radius,
    speed: spec.speed * speedScale * (0.9 + random() * 0.2),
    hp: spec.hp,
    stun: 0,
    wobble: random() * Math.PI * 2,
    wobbleSpeed: kind === KIND_EEL ? 3.2 : 1.4,
    zigzag: kind === KIND_EEL ? 34 : 8,
    spawnAngle: angle,
    minionTimer: kind === KIND_LEVIATHAN ? 4 : 0,
    flash: 0,
  };
}

/** The next spawn angle for a wave pattern, given how many have spawned. */
export function patternAngle(pattern, spawned, random, baseAngle) {
  if (pattern === 'spiral') {
    return baseAngle + spawned * 0.85 + (spawned % 2 === 0 ? 0 : Math.PI);
  }
  if (pattern === 'ring') {
    return (spawned / 8) * Math.PI * 2 + baseAngle;
  }
  if (pattern === 'surge') {
    return baseAngle + (spawned % 2 === 0 ? -0.35 : 0.35) + (random() - 0.5) * 0.2;
  }
  return baseAngle + (random() - 0.5) * 0.55;
}

/** The kind for the next spawn of a wave, cycling its mix. */
export function nextKind(wave, spawned, random) {
  if (wave.mix.length === 1) return wave.mix[0];
  return pickRandom(random, wave.mix);
}

/** Advance one enemy one step; returns its new distance to the centre. */
export function swimEnemy(enemy, dt, slowFactor) {
  const wobble = Math.sin(enemy.wobble) * enemy.zigzag;
  const angle = Math.atan2(CENTRE.y - enemy.y, CENTRE.x - enemy.x);
  const side = angle + Math.PI / 2;
  const speed = enemy.speed * slowFactor;
  enemy.x += Math.cos(angle) * speed * dt + Math.cos(side) * wobble * dt;
  enemy.y += Math.sin(angle) * speed * dt + Math.sin(side) * wobble * dt;
  enemy.wobble += enemy.wobbleSpeed * dt;
  if (enemy.stun > 0) enemy.stun = Math.max(0, enemy.stun - dt);
  if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);
  return distanceToCentre(enemy);
}
