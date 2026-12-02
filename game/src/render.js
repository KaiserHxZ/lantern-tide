// The renderer: everything the player sees is drawn here on one canvas —
// the night sea, the lantern and its beam, the tide's creatures, the
// particles, and the HUD. The HUD is drawn on every screen, so the score,
// the flames, the wave number and the combo are always readable at a glance.

import { CENTRE, ENEMY, FIELD, FONT, LANTERN, MAX_WAVES, PALETTE } from './config.js';
import { KIND_BLOOM, KIND_CRAB, KIND_EEL, KIND_LEVIATHAN, KIND_WISP, distanceToCentre } from './enemies.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function flameIcon(ctx, x, y, size, lit, shield) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.9, -size * 0.2, size * 0.7, size * 0.7, 0, size);
  ctx.bezierCurveTo(-size * 0.7, size * 0.7, -size * 0.9, -size * 0.2, 0, -size);
  ctx.fillStyle = lit ? '#ffb63d' : '#3a2c22';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, size * 0.25, size * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = lit ? '#fff3c4' : '#241a12';
  ctx.fill();
  if (shield) {
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.45, 0, Math.PI * 2);
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSea(ctx, state, stars, time) {
  const gradient = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 40, CENTRE.x, CENTRE.y, 620);
  gradient.addColorStop(0, '#0e2f47');
  gradient.addColorStop(0.55, PALETTE.sea);
  gradient.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#cfe8ff';
  for (const star of stars) {
    const twinkle = 0.35 + 0.3 * Math.sin(time * 1.5 + star.phase);
    ctx.globalAlpha = twinkle * star.brightness;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(46, 120, 158, 0.35)';
  ctx.lineWidth = 2;
  for (const ripple of [250, 330, 410, 490]) {
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, ripple + 6 * Math.sin(time + ripple), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([10, 14]);
  ctx.strokeStyle = PALETTE.emberRing;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, LANTERN.emberRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.emberRing;
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('EMBER RING — x3 POINTS INSIDE', CENTRE.x, CENTRE.y - LANTERN.emberRadius - 10);
}

function drawBeam(ctx, state) {
  const half = state.beamHalf;
  const length = LANTERN.beamLength;
  const a0 = state.aimAngle - half;
  const a1 = state.aimAngle + half;
  const gradient = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 30, CENTRE.x, CENTRE.y, length);
  gradient.addColorStop(0, 'rgba(255, 215, 106, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 215, 106, 0.05)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(CENTRE.x, CENTRE.y);
  ctx.arc(CENTRE.x, CENTRE.y, length, a0, a1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 243, 196, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(CENTRE.x + Math.cos(a0) * 60, CENTRE.y + Math.sin(a0) * 60);
  ctx.lineTo(CENTRE.x + Math.cos(a0) * length, CENTRE.y + Math.sin(a0) * length);
  ctx.moveTo(CENTRE.x + Math.cos(a1) * 60, CENTRE.y + Math.sin(a1) * 60);
  ctx.lineTo(CENTRE.x + Math.cos(a1) * length, CENTRE.y + Math.sin(a1) * length);
  ctx.stroke();
  if (state.pulseFlash > 0) {
    const alpha = state.pulseFlash / 0.28;
    ctx.strokeStyle = `rgba(255, 243, 196, ${0.9 * alpha})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, state.pulseRadius * (1 - alpha * 0.25), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLantern(ctx, state, time) {
  const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 8, CENTRE.x, CENTRE.y, 130);
  glow.addColorStop(0, 'rgba(255, 243, 196, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 215, 106, 0.35)');
  glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(CENTRE.x - 34, CENTRE.y + 62);
  ctx.lineTo(CENTRE.x - 24, CENTRE.y - 30);
  ctx.lineTo(CENTRE.x + 24, CENTRE.y - 30);
  ctx.lineTo(CENTRE.x + 34, CENTRE.y + 62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a6a8a';
  ctx.fillRect(CENTRE.x - 30, CENTRE.y + 18, 60, 10);
  ctx.fillRect(CENTRE.x - 28, CENTRE.y - 8, 56, 8);
  ctx.fillStyle = '#1b3547';
  ctx.fillRect(CENTRE.x - 26, CENTRE.y - 58, 52, 30);
  ctx.fillStyle = PALETTE.lantern;
  const flicker = 1 + 0.08 * Math.sin(time * 7);
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y - 43, 15 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0a2438';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(CENTRE.x - 26, CENTRE.y - 58);
  ctx.lineTo(CENTRE.x + 26, CENTRE.y - 58);
  ctx.moveTo(CENTRE.x, CENTRE.y - 72);
  ctx.lineTo(CENTRE.x, CENTRE.y - 58);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y - 72, 7, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fill();
  if (state.shield) {
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, LANTERN.coreRadius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = '#f4f1e6';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('THE LAST LIGHT', CENTRE.x, CENTRE.y + 82);
}

function drawEnemy(ctx, enemy, time) {
  const spec = ENEMY[enemy.kind];
  const stunned = enemy.stun > 0;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const facing = Math.atan2(CENTRE.y - enemy.y, CENTRE.x - enemy.x);
  ctx.rotate(facing);
  if (stunned) {
    ctx.shadowColor = '#ffd76a';
    ctx.shadowBlur = 22;
  }
  if (enemy.kind === KIND_WISP) {
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-4, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = spec.colour;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-enemy.radius, 0);
    ctx.quadraticCurveTo(-enemy.radius - 18, 10 * Math.sin(time * 4 + enemy.wobble), -enemy.radius - 26, 0);
    ctx.stroke();
  } else if (enemy.kind === KIND_EEL) {
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.moveTo(enemy.radius + 8, 0);
    ctx.lineTo(-enemy.radius, -enemy.radius * 0.7);
    ctx.lineTo(-enemy.radius * 0.4, 0);
    ctx.lineTo(-enemy.radius, enemy.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6, -4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_BLOOM) {
    for (let petal = 0; petal < 6; petal += 1) {
      const a = (petal / 6) * Math.PI * 2 + time;
      ctx.fillStyle = spec.colour;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13, Math.sin(a) * 13, 12, 7, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_CRAB) {
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const a = (side / 6) * Math.PI * 2;
      const px = Math.cos(a) * enemy.radius;
      const py = Math.sin(a) * enemy.radius;
      if (side === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = enemy.hp >= 2 ? '#ffe9c4' : '#7a3b12';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#1b3547';
    ctx.beginPath();
    ctx.arc(8, -5, 4, 0, Math.PI * 2);
    ctx.arc(8, 5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === KIND_LEVIATHAN) {
    ctx.fillStyle = spec.colour;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a6ff';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ff4d5e';
    ctx.beginPath();
    ctx.arc(20, -16, 7, 0, Math.PI * 2);
    ctx.arc(20, 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('I'.repeat(enemy.hp), 0, 8);
  }
  ctx.restore();
  if (enemy.kind === KIND_LEVIATHAN) {
    // The name stays upright: it is drawn after the facing rotation ends.
    ctx.fillStyle = '#c9a6ff';
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('LEVIATHAN', enemy.x, enemy.y - enemy.radius - 12);
  }
  if (stunned) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('STUNNED', 0, -enemy.radius - 12);
    ctx.restore();
  }
  if (enemy.flash > 0) {
    ctx.save();
    ctx.globalAlpha = enemy.flash * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerup(ctx, powerup, time) {
  const bob = Math.sin(powerup.bob) * 4;
  const labels = { wide: 'W', twin: 'T', shield: 'S', slow: 'Z' };
  const names = { wide: 'WIDE BEAM', twin: 'TWIN PULSE', shield: 'SHIELD', slow: 'SLOW TIDE' };
  ctx.save();
  ctx.translate(powerup.x, powerup.y + bob);
  ctx.fillStyle = '#0a2438';
  ctx.strokeStyle = '#7fe7ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.font = 'bold 20px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[powerup.kind], 0, 1);
  ctx.font = 'bold 12px ' + FONT;
  // Near the top of the screen the name goes under the icon, not off-screen.
  ctx.fillText(names[powerup.kind], 0, powerup.y < 130 ? 30 : -28);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

function drawHud(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 16, 31, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 74);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px ' + FONT;
  ctx.fillText(`SCORE  ${String(state.score).padStart(6, '0')}`, CENTRE.x, 44);
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillText('FLAMES', 24, 24);
  for (let i = 0; i < 3; i += 1) {
    flameIcon(ctx, 108 + i * 34, 44, 13, i < state.lives, state.shield && i === state.lives);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px ' + FONT;
  ctx.fillText(`BEST ${best}`, 24, 64);
  ctx.textAlign = 'right';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  const waveLabel = state.wave <= MAX_WAVES ? `WAVE  ${state.wave} / ${MAX_WAVES}` : `WAVE  ${state.wave}  (ENDLESS)`;
  ctx.fillText(waveLabel, FIELD.width - 24, 40);
  ctx.font = '15px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`KILLS ${state.kills}`, FIELD.width - 24, 64);
  ctx.textAlign = 'center';
  if (state.combo > 1) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(`COMBO x${state.combo}`, CENTRE.x, 66);
  }
  const emberWidth = 180;
  ctx.fillStyle = '#24384a';
  ctx.fillRect(CENTRE.x - emberWidth / 2, 78, emberWidth, 8);
  ctx.fillStyle = PALETTE.emberRing;
  ctx.fillRect(CENTRE.x - emberWidth / 2, 78, (emberWidth * state.ember) / 100, 8);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px ' + FONT;
  ctx.fillText('EMBER', CENTRE.x, 100);
  if (state.pulseTimer > 0) {
    ctx.fillStyle = '#24384a';
    ctx.fillRect(CENTRE.x - 60, 104, 120, 5);
    ctx.fillStyle = '#7fe7ff';
    ctx.fillRect(CENTRE.x - 60, 104, 120 * (1 - state.pulseTimer / 0.55), 5);
  }
  ctx.restore();
}

function drawOverlay(ctx, title, lines, hint, colour) {
  ctx.fillStyle = 'rgba(4, 16, 31, 0.78)';
  ctx.fillRect(0, 150, FIELD.width, 420);
  ctx.strokeStyle = colour || PALETTE.emberRing;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 150, FIELD.width - 48, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = colour || PALETTE.text;
  ctx.font = 'bold 58px ' + FONT;
  ctx.fillText(title, CENTRE.x, 230);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '22px ' + FONT;
  lines.forEach((line, i) => {
    ctx.fillText(line, CENTRE.x, 290 + i * 38);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '19px ' + FONT;
  ctx.fillText(hint, CENTRE.x, 540);
}

/** Create a renderer bound to `canvas` and its seeded starfield. */
export function createRenderer(canvas, random) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      size: 1 + random() * 2,
      brightness: 0.4 + random() * 0.6,
      phase: random() * Math.PI * 2,
    });
  }

  function draw(state, screen, best, time) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 18);
    }
    drawSea(ctx, state, stars, time);
    drawBeam(ctx, state);
    for (const powerup of state.powerups) drawPowerup(ctx, powerup, time);
    const sorted = [...state.enemies].sort((a, b) => distanceToCentre(a) - distanceToCentre(b));
    for (const enemy of sorted) drawEnemy(ctx, enemy, time);
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawLantern(ctx, state, time);
    for (const popup of state.popups) {
      ctx.globalAlpha = Math.min(1, popup.life);
      ctx.fillStyle = popup.colour;
      ctx.font = 'bold 20px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(popup.text, popup.x, Math.max(112, popup.y));
    }
    ctx.globalAlpha = 1;
    if (state.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 77, 94, ${state.hitFlash * 0.35})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (state.messageTimer > 0 && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, CENTRE.x, 150);
    }
    ctx.restore();
    drawHud(ctx, state, best);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Mouse / A D: aim beam    Click / Space: pulse    P: pause    M: mute', 24, FIELD.height - 16);
    ctx.textAlign = 'right';
    ctx.fillText(state.waveState === 'between' ? 'NEXT WAVE…' : 'HOLD THE LIGHT', FIELD.width - 24, FIELD.height - 16);

    if (screen === SCREEN_TITLE) {
      // Two translucent bands, not one big box, so the lantern and the beam
      // stay visible between the title and the start hint.
      ctx.fillStyle = 'rgba(4, 16, 31, 0.78)';
      ctx.fillRect(0, 150, FIELD.width, 190);
      ctx.strokeStyle = PALETTE.emberRing;
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 150, FIELD.width - 48, 190);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 58px ' + FONT;
      ctx.fillText('LANTERN TIDE', CENTRE.x, 215);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + FONT;
      ctx.fillText('Keeper of the Last Light — aim the beam, stun the tide, pulse to shatter it.', CENTRE.x, 262);
      ctx.fillText('Stunned creatures inside the gold EMBER RING score x3. Chain shatters for COMBO x8.', CENTRE.x, 296);
      ctx.fillText('9 waves. 5 creatures. A Leviathan guards waves 3, 6 and 9.', CENTRE.x, 330);
      ctx.fillStyle = 'rgba(4, 16, 31, 0.78)';
      ctx.fillRect(0, 500, FIELD.width, 70);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '19px ' + FONT;
      ctx.fillText('Press ENTER or CLICK to light the lantern', CENTRE.x, 542);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay(ctx, 'PAUSED', [`Score ${state.score}  •  Wave ${state.wave}  •  Flames ${state.lives}`], 'Press P to return to the tide  •  R to restart', '#7fe7ff');
    } else if (screen === SCREEN_OVER) {
      drawOverlay(ctx, 'GAME OVER', [
        `FINAL SCORE  ${state.score}`,
        `BEST  ${Math.max(best, state.score)}  •  WAVE REACHED  ${state.wave}  •  KILLS  ${state.kills}  •  BEST COMBO x${state.comboBest}`,
        state.score >= best && state.score > 0 ? 'A NEW BEST — THE LIGHT REMEMBERS.' : 'The tide took the light. Light it again.',
      ], 'Press R or ENTER to play again', '#ff4d5e');
    }
  }

  return { draw };
}
