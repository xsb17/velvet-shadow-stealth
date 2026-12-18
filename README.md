[![GILDED GHOST](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Rank](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Reward](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

# GILDED GHOST: The Gilded Heist

**3 museum floors · 9 guards (2+3+4) · 6 cameras (1+2+3) · laser tripwires ·
silent takedowns · 12 optional gems · 7-state guard AI · S–D rank ·
self-test 26/26.**
Screenshot 1 is the whole pitch in one frame: a gold slash mid-takedown
under the crown, a suspicious guard's cone sweeping past. Read every
guard's mind at a glance — **?** suspicious, **…** investigating, **!**
chase (screenshot 2) — slip through breathing lasers (screenshot 3), and
finish on an S-rank GHOST results screen (screenshot 4). A complete
stealth loop in one offline HTML file.

| Your choice | The museum answers |
|---|---|
| Sneak up behind a guard, press **E** | Silent takedown — he sleeps, nobody knows |
| Grab him from the front | Loud scuffle — nearby guards come running |
| Cross a chandelier pool | Detection fills ~5× faster |
| Hide in a ☾ shadow zone | Detection crawls; your ring turns teal |
| Throw a coin | Every guard in earshot investigates the clink |
| Trip a laser | Alarm — all guards converge on you |
| Leave a body to be found | His colleague raises the alarm |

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
- **Silent takedowns.** Creep behind a guard and press **E**: a gold
  crescent slash (sprite VFX rendered with the open-source
  [anormal-vfx-pix](https://github.com/AlanUncommon/anormal-vfx-pix),
  embedded in the file) and he drops, sleeping. Grab him from the front
  instead and it's a loud scuffle that pulls nearby guards in — and if a
  colleague finds the body, the alarm goes up.
- **Coin distractions.** Aim with the mouse, click to throw a coin — it arcs,
  clinks, and every guard in earshot walks over to investigate while you
  slip behind them.
- **Lasers breathe.** Tripwires cycle on/off; cross on the exhale or trigger
  an alarm that pulls every guard to your position.
- **Guards think in states.** Patrol → stare (**?**) → investigate (**…**) →
  chase your last known position (**!**) → search → return → down. The icon
  over each head and the suspicion arc tell you exactly what he knows.
  Break line of sight and you can lose them; get touched and you're caught.

## Structure

Three escalating floors — The Marble Gallery (2 guards, 1 camera), The Laser
Vault (3 guards, 2 cameras, 3 tripwires), The Crown Atrium (4 guards,
3 cameras, lasers around the crown chamber) — plus 12 optional gems for
greedy ghosts. The run ends with a rank medallion: S · GHOST for a flawless
never-seen heist down to D · LOUD TOURIST, scored on time, alarms, and loot.

## Controls (also taught on the title screen and HUD)

- **WASD / arrows** — move
- **SHIFT** — sneak
- **E** — takedown (silent from behind, loud grab from the front)
- **Mouse + click** — throw distraction coin
- **R** — restart floor · **P** — pause · **M** — mute

## Craft notes

Everything is drawn in code on one canvas: marble checker floors, red
carpets with gold trim, paintings, plants, pedestals, sparkle loot, particle
bursts, screen shake, alarm vignettes, and a tiny WebAudio synth for coin
clinks, gem chimes, and alarms. The screenshot scenes are staged in-engine
(`?shot=1..4`) so every image shows real gameplay states: the title over the
crown atrium, a silent takedown frozen at the slash's peak frame under the crown, guard
AI states labelled ? / … / !, the thief at the laser line under a red
DANGER meter, and the S-rank GHOST results screen. A built-in self-test
(`?selftest=1`) drives real keyboard input through movement, sneaking,
detection, shadow hiding, coin distraction, silent and loud takedowns,
laser alarms, catching, restarting, victory, level reachability, and
60-second guard patrols — 26/26 checks pass.


## Screenshots

![Silent takedown under the crown](screenshots/1-ace.jpg)

![Marble Gallery](screenshots/2-gallery.jpg)

![Crown Atrium](screenshots/3-crown.jpg)

![S GHOST rank](screenshots/4-ghost.jpg)

## Run

Open `game/index.html` in a desktop browser — fully offline, no build step. To build the entry dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).

Entry for make.fun "Make the best stealth game": https://make.fun/bounty/best-stealth-game-20261216-1200
