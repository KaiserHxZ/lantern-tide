// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over. A click or Enter starts; R restarts
// instantly from anywhere; P pauses mid-wave.
//
// ?seed=N fixes the tide's pattern. ?demo=start|play|gameover|boss (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { BEST_KEY, CENTRE, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_HIT, EVENT_OVER, EVENT_POWERUP, EVENT_SHATTER, EVENT_STUN, EVENT_WAVE } from './world.js';
import { createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageDemo } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, createRandom(seed ^ 0x51ab));
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runDemo(name) {
  const scene = stageDemo(name, world);
  window.__demoState = world.state;
  window.__demoScene = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, Math.max(scene.best, readBest()), performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Hold the light.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    audio.gameOver();
    announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const frameSeconds = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    elapsed += frameSeconds;

    if (input.wasPressed('m')) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (input.wasPressed('r') || input.wasPressed('R')) {
      audio.unlock();
      startGame();
      input.endFrame();
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (input.confirmRequested() || input.state.clicked) {
        audio.unlock();
        startGame();
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('p') || input.wasPressed('P')) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        const rotate = input.rotation();
        const aimAngle = rotate !== 0 ? undefined : input.state.aimAngle;
        accumulator += frameSeconds;
        let guard = 0;
        while (accumulator >= STEP && guard < 8) {
          const events = world.step(STEP, {
            aimAngle,
            rotate,
            pulse: input.pulseRequested(),
          }, 0);
          if (events & EVENT_STUN) audio.stun();
          if (events & EVENT_SHATTER) audio.shatter(Math.max(1, world.state.combo));
          if (events & EVENT_POWERUP) audio.powerup();
          if (events & EVENT_WAVE) audio.waveHorn();
          if (events & EVENT_HIT) {
            audio.coreHit();
            announce(`The tide touched the light. ${world.state.lives} flames left.`);
          }
          if (events & EVENT_OVER) {
            endGame();
            break;
          }
          accumulator -= STEP;
          guard += 1;
        }
        if (accumulator > STEP) accumulator = 0;
      }
    } else if (screen === SCREEN_PAUSED) {
      if (input.wasPressed('p') || input.wasPressed('P')) {
        screen = SCREEN_PLAY;
        last = performance.now();
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (input.confirmRequested()) {
        audio.unlock();
        startGame();
      }
    }

    if (screen === SCREEN_PLAY && input.state.clicked) audio.unlock();
    renderer.draw(world.state, screen, best, elapsed);
    input.endFrame();
  }

  announce('Lantern Tide. Press Enter to play.');
  requestAnimationFrame(frame);
}

if (demo) runDemo(demo);
else runGame();
