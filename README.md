[![GILDED GHOST](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Rank](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Reward](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

# GILDED GHOST: The Gilded Heist

**3 museum floors · 9 guards (2+3+4) · 6 cameras (1+2+3) · laser tripwires ·
roll i-frames · grapple anchors · chain takedowns · smoke bombs ·
decoy coins · 12 optional gems · 7-state guard AI · S–D rank ·
self-test 41/41.**
Screenshot 1 is the whole pitch in one frame: a chain-takedown ×3 gold
rain under the crown, roll afterimages trailing in, a grapple line still
singing to its anchor, a smoke cloud swallowing a vision cone, and a
decoy coin glittering across the hall. Read every
guard's mind at a glance — **?** suspicious, **…** investigating, **!**
chase (screenshot 2) — slip through breathing lasers (screenshot 3), and
finish on an S-rank GHOST results screen (screenshot 4). A complete
stealth loop in one offline HTML file.

| Your choice | The museum answers |
|---|---|
| Sneak up behind a guard, press **E** | Silent takedown — he sleeps, nobody knows |
| Chain another takedown within 4s | 🔥 Combo stacks — bigger slash, gold rain, +100 per link |
| Press **SPACE** | Roll with i-frames — slip past guards, cones and lasers |
| Press **F** near a gold ⚓ anchor | Grapple-zip across the hall (no anchor: short blink) |
| Grab him from the front | Loud scuffle — nearby guards come running |
| Cross a chandelier pool | Detection fills ~5× faster |
| Hide in a ☾ shadow zone | Detection crawls; your ring turns teal |
| Throw a coin (click) | Every guard in earshot investigates the clink |
| Throw a decoy coin (**R**) | Glitter lure — guards from across the hall converge |
| Drop a smoke bomb (**Q**) | Vision cones can't see through the cloud — vanish mid-chase |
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
- **Chain takedowns.** Creep behind a guard and press **E**: a gold
  crescent slash (sprite VFX rendered with the open-source
  [anormal-vfx-pix](https://github.com/AlanUncommon/anormal-vfx-pix),
  embedded in the file) and he drops, sleeping. Drop another guard
  within the 4-second combo window and the chain stacks — 🔥 ×2, ×3…
  with a bigger slash, a shower of gold coins, screen shake, and +100
  score per link; your best chain lands on the results screen. Grab a
  guard from the front instead and it's a loud scuffle that pulls nearby
  guards in — and if a colleague finds the body, the alarm goes up.
- **Roll / dodge.** **SPACE** tucks you into a fast roll with brief
  invulnerability (i-frames) and teal afterimages: vision cones can't
  lock on, a guard's grab whiffs, and you can roll straight through a
  laser tripwire. Short cooldown keeps it honest.
- **Grapple anchors.** Gold ⚓ anchors glow on every floor. Press **F**
  and you zip along a golden chain to the nearest anchor in line of
  sight — over lasers, across lit halls, out of a chase. No anchor in
  range? F becomes a short blink in your facing direction instead.
- **Smoke bombs.** Press **Q** (2 per floor) and a cloud blooms around
  you: guard and camera cones genuinely cannot see through it — the
  sightline test fails inside the smoke — so you can break a chase or
  cross a lit hall inside your own fog.
- **Coin distractions & decoys.** Aim with the mouse, click to throw a
  coin — it arcs, clinks, and every guard in earshot walks over to
  investigate. Press **R** for the decoy coin: a bigger, glittering lure
  that pulls guards from across the hall (350px earshot) into a gold
  rain of false treasure while you slip behind them.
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
- **SPACE** — roll / dodge (i-frames + afterimages)
- **F** — grapple to a gold ⚓ anchor (or short blink)
- **E** — takedown (silent from behind, loud grab from the front; chain within 4s for combo)
- **Q** — smoke bomb (blocks vision cones, 2 per floor)
- **R** — decoy coin (glitter lure, wide earshot)
- **Mouse + click** — throw distraction coin
- **P** — pause · **M** — mute · **R** on the caught screen — retry floor

## Craft notes

Hand-painted sprites (hooded thief, flashlight guards, the crown, gems)
are embedded in the file; everything else is drawn in code on one
canvas: marble checker floors, red
carpets with gold trim, paintings, plants, pedestals, sparkle loot, particle
bursts, screen shake, alarm vignettes, and a tiny WebAudio synth for coin
clinks, gem chimes, and alarms. The screenshot scenes are staged in-engine
(`?shot=1..4`) so every image shows real gameplay states: a chain
takedown ×3 frozen at the slash's peak frame under the crown with roll
afterimages and a grapple line, guard AI states labelled ? / … / ! beside
a decoy coin, the thief grappling over the laser line under a red
DANGER meter, and the S-rank GHOST results screen with best chain combo.
A built-in self-test (`?selftest=1`) drives real keyboard input through
movement, sneaking, detection, shadow hiding, coin distraction, silent
and loud takedowns, smoke-bomb vision blocking, roll i-frames and
cooldown, grapple-to-anchor and blink fallback, chain-combo stacking and
window expiry, decoy-coin luring, laser alarms, catching, restarting,
victory, level reachability, and 60-second guard patrols — 41/41
checks pass.


## Screenshots

![Silent takedown under the crown](screenshots/1-ace.jpg)

![Marble Gallery](screenshots/2-gallery.jpg)

![Crown Atrium](screenshots/3-crown.jpg)

![S GHOST rank](screenshots/4-ghost.jpg)

## Run

Open `game/index.html` in a desktop browser — fully offline, no build step. To build the entry dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).

Entry for make.fun "Make the best stealth game": https://make.fun/bounty/best-stealth-game-20261216-1200
