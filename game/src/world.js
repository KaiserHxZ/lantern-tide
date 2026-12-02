// The world: one lantern, the tide, the beam, the pulse, the combo, the
// ember ring, the power-ups and the waves. step() advances the fixed-step
// simulation and reports what happened as event bits, so the boot code can
// play the matching sound without the world knowing about audio.

import {
  CENTRE,
  COMBO_MAX,
  COMBO_WINDOW,
  EMBER_MULTIPLIER,
  ENEMY,
  FLAWLESS_BONUS,
  LANTERN,
  LIVES,
  MAX_WAVES,
  POINTS,
  POWERUP,
  STEP,
  WAVES,
} from './config.js';
import { createRandom } from './random.js';
import {
  KIND_BLOOM,
  KIND_CRAB,
  KIND_LEVIATHAN,
  KIND_WISP,
  angleToCentre,
  distanceToCentre,
  inBeam,
  nextKind,
  patternAngle,
  spawnEnemy,
  swimEnemy,
} from './enemies.js';

export const EVENT_STUN = 1;
export const EVENT_SHATTER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_POWERUP = 32;
export const EVENT_BOSS_DOWN = 64;

/** Fresh state for a new run. */
export function freshState() {
  return {
    score: 0,
    best: 0,
    lives: LIVES,
    shield: false,
    wave: 1,
    waveState: 'fight',
    waveTimer: 0,
    spawned: 0,
    spawnTimer: 0.6,
    baseAngle: 0,
    aimAngle: -Math.PI / 2,
    beamHalf: LANTERN.beamHalfAngle,
    pulseTimer: 0,
    pulseFlash: 0,
    pulseRadius: 0,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    ember: 0,
    kills: 0,
    enemies: [],
    powerups: [],
    particles: [],
    popups: [],
    shake: 0,
    hitFlash: 0,
    invulnerable: 0,
    wideTimer: 0,
    twinCharges: 0,
    slowTimer: 0,
    flawless: true,
    bossPresent: false,
    endless: false,
    message: '',
    messageTimer: 0,
    time: 0,
  };
}

/** A world bound to one seeded random stream. */
export function createWorld(random) {
  const state = freshState();
  let rng = random;

  function waveDef() {
    if (state.wave <= MAX_WAVES) return WAVES[state.wave - 1];
    const last = WAVES[MAX_WAVES - 1];
    const extra = state.wave - MAX_WAVES;
    return {
      count: last.count + extra * 4,
      mix: last.mix,
      interval: Math.max(0.4, last.interval - extra * 0.03),
      speed: last.speed + extra * 0.06,
      pattern: extra % 2 === 0 ? 'surge' : 'spiral',
      boss: (state.wave - MAX_WAVES) % 3 === 0,
    };
  }

  function addParticles(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const speed = 60 + rng() * 160;
      state.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.5 + rng() * 0.3, maxLife: 0.8, colour, size: 2 + rng() * 4 });
    }
    if (state.particles.length > 240) state.particles.splice(0, state.particles.length - 240);
  }

  function addPopup(x, y, text, colour) {
    state.popups.push({ x, y, text, colour: colour || '#f4f1e6', life: 1.1 });
    if (state.popups.length > 14) state.popups.shift();
  }

  function award(enemy, inEmberRing) {
    const comboMult = Math.max(1, state.combo);
    let points = POINTS[enemy.kind] * comboMult;
    if (inEmberRing) points *= EMBER_MULTIPLIER;
    state.score += points;
    state.kills += 1;
    state.ember = Math.min(100, state.ember + (inEmberRing ? 12 : 5));
    addPopup(enemy.x, enemy.y - 14, `+${points}`, inEmberRing ? '#f2c94c' : '#f4f1e6');
    if (inEmberRing) addPopup(enemy.x, enemy.y + 12, 'EMBER x3', '#f2c94c');
    return points;
  }

  function maybeDropPowerup(enemy) {
    if (rng() >= POWERUP.dropChance) return;
    const kind = POWERUP.kinds[Math.floor(rng() * POWERUP.kinds.length) % POWERUP.kinds.length];
    state.powerups.push({ kind, x: enemy.x, y: enemy.y, life: POWERUP.lifeSeconds, bob: rng() * Math.PI * 2 });
  }

  function shatter(enemy, index, inEmberRing) {
    award(enemy, inEmberRing);
    addParticles(enemy.x, enemy.y, ENEMY[enemy.kind].colour, enemy.kind === KIND_LEVIATHAN ? 42 : 16);
    state.enemies.splice(index, 1);
    if (enemy.kind === KIND_BLOOM) {
      for (let i = 0; i < 2; i += 1) {
        const wisp = spawnEnemy(KIND_WISP, rng, waveDef().speed, angleToCentre(enemy));
        wisp.x = enemy.x + (i === 0 ? -26 : 26);
        wisp.y = enemy.y;
        state.enemies.push(wisp);
      }
      addPopup(enemy.x, enemy.y - 30, 'SPLIT!', '#ff6fa5');
    }
    if (enemy.kind === KIND_LEVIATHAN) {
      addPopup(enemy.x, enemy.y - 40, 'LEVIATHAN DOWN  +500', '#f2c94c');
    }
    maybeDropPowerup(enemy);
  }

  function firePulse(events) {
    if (state.pulseTimer > 0) return events;
    state.pulseTimer = LANTERN.pulseCooldown;
    state.pulseFlash = 0.28;
    const radius = state.twinCharges > 0 ? LANTERN.pulseWideRadius : LANTERN.pulseRadius;
    if (state.twinCharges > 0) state.twinCharges -= 1;
    state.pulseRadius = radius;
    let shattered = 0;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      const distance = distanceToCentre(enemy);
      if (enemy.stun <= 0 || distance > radius + enemy.radius) continue;
      if (enemy.kind === KIND_LEVIATHAN || enemy.kind === KIND_CRAB) {
        enemy.hp -= 1;
        enemy.flash = 0.25;
        enemy.stun = 0;
        addParticles(enemy.x, enemy.y, '#ffffff', 10);
        if (enemy.hp > 0) {
          addPopup(enemy.x, enemy.y - 14, enemy.kind === KIND_LEVIATHAN ? `LEVIATHAN ${enemy.hp}/3` : 'CRACKED!', '#ffffff');
          continue;
        }
        if (enemy.kind === KIND_LEVIATHAN) events |= EVENT_BOSS_DOWN;
      }
      const inEmberRing = distance < LANTERN.emberRadius;
      shatter(enemy, i, inEmberRing);
      shattered += 1;
    }
    if (shattered > 0) {
      state.combo = Math.min(COMBO_MAX, state.combo + 1);
      state.comboTimer = COMBO_WINDOW;
      state.comboBest = Math.max(state.comboBest, state.combo);
      events |= EVENT_SHATTER;
    }
    return events;
  }

  function coreHit(enemy, index, events) {
    state.enemies.splice(index, 1);
    if (state.shield) {
      state.shield = false;
      state.message = 'SHIELD BLOOM ABSORBED THE HIT!';
      state.messageTimer = 2;
      addParticles(CENTRE.x, CENTRE.y, '#7fe7ff', 30);
      return events;
    }
    if (state.invulnerable > 0) return events;
    state.lives -= 1;
    state.flawless = false;
    state.combo = 0;
    state.comboTimer = 0;
    state.shake = 0.45;
    state.hitFlash = 0.5;
    state.invulnerable = 1.2;
    state.message = 'THE TIDE TOUCHED THE LIGHT!';
    state.messageTimer = 2;
    addParticles(enemy.x, enemy.y, '#ff4d5e', 26);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.lives = 0;
      events |= EVENT_OVER;
    }
    return events;
  }

  function collectPowerup(powerup) {
    if (powerup.kind === 'wide') {
      state.wideTimer = POWERUP.wideSeconds;
      state.message = 'WIDE BEAM!';
    } else if (powerup.kind === 'twin') {
      state.twinCharges = 2;
      state.message = 'TWIN PULSE x2!';
    } else if (powerup.kind === 'shield') {
      state.shield = true;
      state.message = 'SHIELD BLOOM!';
    } else {
      state.slowTimer = POWERUP.slowSeconds;
      state.message = 'SLOW TIDE!';
    }
    state.messageTimer = 1.6;
    addParticles(powerup.x, powerup.y, '#7fe7ff', 18);
  }

  function startWave() {
    const def = waveDef();
    state.spawned = 0;
    state.spawnTimer = 0.5;
    state.baseAngle = rng() * Math.PI * 2;
    state.flawless = true;
    state.bossPresent = false;
    state.waveState = 'fight';
    if (def.boss) {
      const boss = spawnEnemy(KIND_LEVIATHAN, rng, def.speed, state.baseAngle + Math.PI);
      state.enemies.push(boss);
      state.bossPresent = true;
    }
  }

  function reset(newSeed) {
    if (newSeed !== undefined) rng = createRandom(newSeed);
    const best = state.best;
    Object.assign(state, freshState());
    state.best = best;
    startWave();
  }

  function step(dt, input, audioEvents) {
    let events = audioEvents || 0;
    state.time += dt;
    if (state.pulseTimer > 0) state.pulseTimer = Math.max(0, state.pulseTimer - dt);
    if (state.pulseFlash > 0) state.pulseFlash = Math.max(0, state.pulseFlash - dt);
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt);
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    if (state.wideTimer > 0) state.wideTimer = Math.max(0, state.wideTimer - dt);
    if (state.slowTimer > 0) state.slowTimer = Math.max(0, state.slowTimer - dt);
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
    state.beamHalf = state.wideTimer > 0 ? LANTERN.beamWideHalfAngle : LANTERN.beamHalfAngle;

    if (input.rotate !== 0) {
      state.aimAngle += input.rotate * 2.7 * dt;
      state.aimAngle = Math.atan2(Math.sin(state.aimAngle), Math.cos(state.aimAngle));
    } else if (input.aimAngle !== undefined) {
      state.aimAngle = input.aimAngle;
    }

    if (state.waveState === 'between') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        state.wave += 1;
        if (state.wave > MAX_WAVES && !state.endless) {
          state.endless = true;
          state.message = 'THE TIDE NEVER ENDS — HOW LONG CAN YOU HOLD?';
          state.messageTimer = 3;
        }
        startWave();
        events |= EVENT_WAVE;
      }
    } else {
      const def = waveDef();
      if (state.spawned < def.count) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = def.interval * (0.85 + rng() * 0.3);
          const angle = patternAngle(def.pattern, state.spawned, rng, state.baseAngle);
          state.enemies.push(spawnEnemy(nextKind(def, state.spawned, rng), rng, def.speed, angle));
          state.spawned += 1;
        }
      }
    }

    if (input.pulse) events = firePulse(events);

    const slowFactor = state.slowTimer > 0 ? POWERUP.slowFactor : 1;
    let stunnedThisStep = false;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      if (enemy.stun <= 0 && inBeam(enemy, state.aimAngle, state.beamHalf)) {
        enemy.stun = LANTERN.stunSeconds;
        stunnedThisStep = true;
      }
      if (enemy.kind === KIND_LEVIATHAN) {
        enemy.minionTimer -= dt;
        if (enemy.minionTimer <= 0 && distanceToCentre(enemy) < 420) {
          enemy.minionTimer = 5;
          state.enemies.push(spawnEnemy(KIND_WISP, rng, waveDef().speed, angleToCentre(enemy) + 0.4));
          state.enemies.push(spawnEnemy(KIND_WISP, rng, waveDef().speed, angleToCentre(enemy) - 0.4));
        }
      }
      if (enemy.stun > 0) {
        enemy.stun = Math.max(0, enemy.stun - dt);
        if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);
        continue;
      }
      const distance = swimEnemy(enemy, dt, slowFactor);
      if (distance < LANTERN.coreRadius + enemy.radius * 0.4) {
        events = coreHit(enemy, i, events);
        if (events & EVENT_OVER) return events;
      }
    }
    if (stunnedThisStep) events |= EVENT_STUN;

    for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
      const powerup = state.powerups[i];
      powerup.life -= dt;
      powerup.bob += dt * 3;
      if (powerup.life <= 0) {
        state.powerups.splice(i, 1);
        continue;
      }
      const dx = powerup.x - CENTRE.x;
      const dy = powerup.y - CENTRE.y;
      const distance = Math.hypot(dx, dy);
      powerup.x -= (dx / Math.max(1, distance)) * 12 * dt;
      powerup.y -= (dy / Math.max(1, distance)) * 12 * dt;
      if (inBeam(powerup, state.aimAngle, state.beamHalf) && distance < LANTERN.beamLength) {
        collectPowerup(powerup);
        state.powerups.splice(i, 1);
        events |= EVENT_POWERUP;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const popup = state.popups[i];
      popup.life -= dt;
      popup.y -= 28 * dt;
      if (popup.life <= 0) state.popups.splice(i, 1);
    }

    if (state.waveState === 'fight' && state.spawned >= waveDef().count && state.enemies.length === 0) {
      let bonus = 100 * state.wave;
      if (state.flawless) bonus += FLAWLESS_BONUS;
      state.score += bonus;
      addPopup(CENTRE.x, CENTRE.y - 120, `WAVE CLEAR +${bonus}${state.flawless ? ' FLAWLESS!' : ''}`, '#f2c94c');
      state.waveState = 'between';
      state.waveTimer = 2.5;
      events |= EVENT_WAVE;
    }
    return events;
  }

  return { state, step, reset, startWave, STEP };
}
