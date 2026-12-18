[![GILDED GHOST](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Rank](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Reward](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

# GILDED GHOST: The Gilded Heist

**3 museum floors · 9 guards (2+3+4) · 6 cameras (1+2+3) · laser tripwires ·
12 optional gems · 6-state guard AI · S–D rank · self-test 22/22.**
Raycast vision cones you can read at a glance (screenshot 1), shadow zones
that truly hide you (screenshots 1–2), coin distractions, breathing lasers
around the crown (screenshot 3), and an S-rank GHOST results screen
(screenshot 4) — a complete stealth loop in one offline HTML file.

**One night. Three museum floors. One crown. Nobody sees you leave.**

GILDED GHOST is a complete top-down stealth game in a single self-contained
HTML file — no assets, no downloads, no network. Open it and you're already
inside the museum.

## The fantasy

You are a hooded thief in a marble museum after closing time. Every floor
holds a treasure on a pedestal — a relic, then a vault prize, then the crown
itself — watched by patrolling guards with flashlight vision cones, sweeping
security cameras, and breathing laser tripwires. Steal the treasure, reach
the EXIT door, and vanish. Get grabbed and the museum keeps its gold.

## Why it plays like real stealth

- **Honest vision cones.** Guard and camera cones are raycast against the
  walls in real time — what you see is exactly what they see. Cones shift
  gold → orange → red as suspicion builds, with a "?" / "!" over the guard's
  head and a detection eye in the HUD.
- **Light is a mechanic, not decoration.** Chandelier pools expose you
  (detection fills ~5× faster); dashed ☾ SHADOW zones hide you. Your ring
  turns teal when you're hidden.
- **Noise matters.** Running near a guard raises suspicion; sneaking
  (SHIFT) is slower, silent, and harder to spot.
- **Coin distractions.** Aim with the mouse, click to throw a coin — it arcs,
  clinks, and every guard in earshot walks over to investigate while you
  slip behind them.
- **Lasers breathe.** Tripwires cycle on/off; cross on the exhale or trigger
  an alarm that pulls every guard to your position.
- **Guards think in states.** Patrol → stare → investigate → chase your last
  known position → search → return. Break line of sight and you can lose
  them; get touched and you're caught.

## Structure

Three escalating floors — The Marble Gallery (2 guards, 1 camera), The Laser
Vault (3 guards, 2 cameras, 3 tripwires), The Crown Atrium (4 guards,
3 cameras, lasers around the crown chamber) — plus 12 optional gems for
greedy ghosts. The run ends with a rank medallion: S · GHOST for a flawless
never-seen heist down to D · LOUD TOURIST, scored on time, alarms, and loot.

## Controls (also taught on the title screen and HUD)

- **WASD / arrows** — move
- **SHIFT** — sneak
- **Mouse + click** — throw distraction coin
- **R** — restart floor · **P** — pause · **M** — mute

## Craft notes

Everything is drawn in code on one canvas: marble checker floors, red
carpets with gold trim, paintings, plants, pedestals, sparkle loot, particle
bursts, screen shake, alarm vignettes, and a tiny WebAudio synth for coin
clinks, gem chimes, and alarms. The screenshot scenes are staged in-engine
(`?shot=1..4`) so every image shows real gameplay states: the title over the
crown atrium, a suspicious guard's cone sweeping past the relic, the thief
frozen at the laser line under a red DANGER meter, and the S-rank GHOST
results screen. A built-in self-test (`?selftest=1`) drives real keyboard
input through movement, sneaking, detection, shadow hiding, coin
distraction, laser alarms, catching, restarting, victory, level
reachability, and 60-second guard patrols — 22/22 checks pass.


## Screenshots

![Ace: hide in shadow, dodge cones, steal the crown](screenshots/1-ace.jpg)

![Marble Gallery](screenshots/2-gallery.jpg)

![Crown Atrium](screenshots/3-crown.jpg)

![S GHOST rank](screenshots/4-ghost.jpg)

## Run

Open `game/index.html` in a desktop browser — fully offline, no build step. To build the entry dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).

Entry for make.fun "Make the best stealth game": https://make.fun/bounty/best-stealth-game-20261216-1200
