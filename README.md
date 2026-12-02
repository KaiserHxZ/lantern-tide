# Lantern Tide — Keeper of the Last Light

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/KaiserHxZ/lantern-tide/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/KaiserHxZ/lantern-tide/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game. You are the keeper of the last lantern on a night
sea. The tide sends glowing creatures at the light from every direction.
Aim the lantern beam to stun them, then pulse to shatter them before they
touch the core. Every creature that reaches the lantern costs one flame.
Lose all 3 flames and the light goes out.

## Controls

- **Mouse** — move to aim the beam; **click** to pulse.
- **A / D** or **Left / Right arrows** — rotate the beam (keyboard play).
- **Space** — pulse (also starts the game).
- **Enter** — start / play again.
- **P** — pause and resume. **R** — instant restart. **M** — mute.

## Measurable numbers

- **9 waves**, then endless waves with rising speed and counts. Wave 1 sends
  8 creatures; wave 8 sends 28. Spawn interval tightens from 1.15 s to 0.55 s
  and swim speed rises from x1.00 to x1.50 by wave 9.
- **5 enemy types**: Drift Wisp (10 pts), Dart Eel (20 pts, zigzags),
  Split Bloom (30 pts, bursts into 2 Wisps), Shell Crab (50 pts, needs
  2 shatters), Gloom Leviathan boss (500 pts, 3 stun-and-shatter cycles,
  sheds escort Wisps, guards waves 3, 6 and 9).
- **7 named systems**: Beam Stun, Pulse Shatter, Ember Ring (x3 points
  inside the gold ring), Combo (x1 to x8, 2.5 s window), Power-ups
  (Wide Beam, Twin Pulse, Shield Bloom, Slow Tide), Flawless Wave Bonus
  (+250), and the Wave Director (stream, spiral, ring and surge patterns).
- **Scoring**: base points x combo multiplier, x3 inside the Ember Ring;
  wave-clear bonus 100 x wave number; +250 flawless bonus for clearing a
  wave without losing a flame. Best score is kept in the browser.
- **3 flames** (lives). A Shield Bloom absorbs one core hit.
- **Deterministic**: `?seed=N` replays the same tide. `?demo=start|play|gameover`
  stages reproducible screenshot scenes from the real rules.

## Play offline

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No network request is made: plain Canvas and vanilla JavaScript,
procedural Web Audio sound, no libraries, no images, no fonts to download.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and game loop;
  `game/src/world.js` — rules, scoring and waves; `game/src/enemies.js` —
  creature kinds and spawn patterns; `game/src/render.js` — all canvas
  drawing and the HUD; `game/src/audio.js` — synthesised sound;
  `game/src/input.js` — keyboard and mouse; `game/src/config.js` — tuning
  and wave table; `game/src/random.js` — seeded random; `game/src/shots.js`
  — reproducible screenshot scenes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
