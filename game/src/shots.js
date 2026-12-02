// The screenshot scenes behind ?demo=start|play|gameover. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (aim the beam at the nearest threat, pulse when
// something is stunned or near the core), so every frame is what a real game
// looks like and the same seed always gives the same frame. The game-over
// pilot aims away and never pulses, so the tide reaches the light.

import { CENTRE, LANTERN, STEP } from './config.js';
import { angleToCentre, distanceToCentre } from './enemies.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 13;
const END_LIMIT_SECONDS = 420;
const SAMPLE = STEP;

function nearestThreat(state) {
  let best = null;
  let bestDistance = Infinity;
  for (const enemy of state.enemies) {
    const d = distanceToCentre(enemy);
    if (d < bestDistance) {
      bestDistance = d;
      best = enemy;
    }
  }
  return best;
}

function autopilot(state, canPulse) {
  const threat = nearestThreat(state);
  if (!threat) return { aimAngle: state.aimAngle, rotate: 0, pulse: false };
  const aimAngle = angleToCentre(threat);
  const stunned = state.enemies.filter((e) => e.stun > 0 && distanceToCentre(e) < LANTERN.pulseRadius);
  const threatClose = distanceToCentre(threat) < LANTERN.emberRadius + 40;
  return {
    aimAngle,
    rotate: 0,
    pulse: canPulse && (stunned.length >= 2 || threatClose) && state.pulseTimer <= 0,
  };
}

/**
 * Set `world` to the named scene (start, play or gameover; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageDemo(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'gameover' && name !== 'boss') {
    for (let i = 0; i < START_SECONDS / SAMPLE; i += 1) {
      const input = autopilot(world.state, false);
      world.step(SAMPLE, input, 0);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Play well into wave 2, then hold the beam on the nearest threat
    // without pulsing: the tide piles up on screen, some of it stunned in
    // the beam, which is the busy mid-action frame a player actually sees.
    for (let i = 0; i < 30 / SAMPLE; i += 1) {
      world.step(SAMPLE, autopilot(world.state, true), 0);
      if (world.state.lives <= 0) break;
      if (world.state.wave >= 2 && world.state.spawned >= 6) break;
    }
    for (let i = 0; i < 1.6 / SAMPLE; i += 1) {
      const held = autopilot(world.state, false);
      world.step(SAMPLE, { aimAngle: held.aimAngle, rotate: 0, pulse: false }, 0);
      if (world.state.lives <= 0) break;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'boss') {
    // Play on to wave 3, then hold the beam on the Leviathan for five
    // seconds without pulsing: the boss stays stunned in the beam while its
    // escort Wisps and the wave's spawns gather around it.
    for (let i = 0; i < 240 / SAMPLE; i += 1) {
      world.step(SAMPLE, autopilot(world.state, true), 0);
      if (world.state.lives <= 0) break;
      if (world.state.wave >= 3) break;
    }
    for (let i = 0; i < 5 / SAMPLE; i += 1) {
      const boss = world.state.enemies.find((e) => e.kind === 'leviathan');
      const aimAngle = boss ? angleToCentre(boss) : autopilot(world.state, false).aimAngle;
      world.step(SAMPLE, { aimAngle, rotate: 0, pulse: false }, 0);
      if (world.state.lives <= 0) break;
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // Phase one: play well and build a score. Phase two: the keeper falters —
  // the beam turns away and never pulses — so the tide takes the light.
  for (let i = 0; i < 14 / SAMPLE; i += 1) {
    world.step(SAMPLE, autopilot(world.state, true), 0);
    if (world.state.lives <= 0) break;
  }
  for (let i = 0; i < END_LIMIT_SECONDS / SAMPLE; i += 1) {
    world.step(SAMPLE, { aimAngle: -Math.PI / 2 + 1.2, rotate: 0, pulse: false }, 0);
    if (world.state.lives <= 0) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
