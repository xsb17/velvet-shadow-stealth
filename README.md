[![GILDED GHOST](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Rank](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)
[![Reward](https://make.fun/badge/best-stealth-game-20261216-1200/xsb17/velvet-shadow-stealth/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200)

# GILDED GHOST: The Gilded Heist

**4 distinct museum wings · 13 guards (patrols + radioing Armored Captains) ·
A\* wall-aware navigation · exact vertex-raycast vision cones · smoke cone occlusion ·
hackable security breakers & floor conduits · body dragging & shadow concealment ·
velvet carpet acoustics · Thief's Vision · roll i-frames · grapple anchors ·
chain takedowns · 14 optional gems · adaptive WebAudio soundtrack · self-test 61/61.**

One night. Four museum wings. One Imperial Crown. Nobody sees you leave.

| Your choice | The museum answers |
|---|---|
| Walk across velvet rugs vs bare marble | Velvet carpets muffle footsteps; running on marble alerts nearby guards |
| Sneak up behind a guard, press **E** | Silent takedown — chain within 4.2s for combo bonus (+100/link) |
| Press **E** on a downed guard | Drag & hide the body in a **SHADOW** alcove so patrols never spot him |
| Follow floor conduits to a **BREAKER** (**E**) | Sabotage linked chandeliers, security cameras, or laser grids |
| Press **V** or **TAB** | Thief's Vision — reveals patrol loops and conduit wiring |
| Press **SPACE** | Shadow Roll with i-frames — slip past grabs and active laser tripwires |
| Press **F** near a gold anchor | Grapple-zip across halls & lasers (or Shadow Blink when unanchored) |
| Drop a smoke veil (**Q**) | Physically severs guard and camera raycast vision cones |
| Click / **R** | Toss a distraction coin or wide-earshot glitter decoy — guards A\*-route around walls to investigate |
| Break line of sight during a chase | Leaves a **LAST SEEN** ghost silhouette; Captains radio nearby backup |

## Why it plays like real stealth

- **Exact vertex-raycast vision cones & smoke occlusion.** Every guard and camera casts rays to exact wall corners and smoke cloud tangents in real time — vision cones wrap razor-sharply around pillars and physically stop at smoke clouds.
- **A\* pathfinding & multi-archetype guard AI.** Guards navigate around walls, partitions, and corridors using an 8-way grid A\* pathfinder with line-of-sight string-pulling across 7 states (*patrol → stare → investigate → search → chase → return → down*). **Armored Captains** carry wider flashlights and radio nearby colleagues on alert.
- **Systemic security & sabotage.** Glowing floor conduits connect **Security Breakers** directly to the chandeliers, cameras, or laser grids they control. Trip a breaker to plunge a hall into darkness or kill a laser barrier permanently.
- **Light, shadow & surface acoustics.** A live **Light Gem** indicator tracks shadow alcoves, smoke cover, chandelier pools, and velvet carpets. Running on bare marble emits footstep sound waves; stepping onto velvet rugs keeps you quiet.
- **Body concealment.** Silent takedowns leave sleeping guards that patrolling colleagues will discover and report unless you drag them (**E**) into a shadow alcove (`HIDDEN`).
- **Four architecturally distinct museum wings.**
  1. **I · The Marble Gallery** — Midnight navy & gold marble, skylight moonbeams, chandelier breaker, 2 guards, 1 camera (*The Sapphire Scarab*).
  2. **II · The Amber Conservatory** — Emerald & brass sculpture hall, 2 guards + 1 Captain, 2 cameras, 2 breakers (*The Gilded Astrolabe*).
  3. **III · The Laser Vault** — Crimson & obsidian high-security laser vault, breathing tripwires with pre-ignition telegraph flicker, 2 laser-grid breakers, 2 guards + 1 Captain, 2 cameras (*The Obsidian Chalice*).
  4. **IV · The Crown Atrium** — Grand imperial royal sanctum with 3 guards + 2 Captains, 3 cameras, 3 laser barriers, 2 breakers, grapple rafters, and *The Imperial Crown*.
- **Adaptive procedural WebAudio.** Zero external audio files — a live WebAudio synth layers tension-reactive bass pulses (calm / suspicious / chase) with marble vs carpet footsteps, coin double-clinks, smoke whooshes, grapple latches, and hack chirps.

## Controls

- **WASD / Arrows** — move (**SHIFT** to sneak)
- **E** — context action: silent takedown / sabotage breaker / drag & hide body
- **SPACE** — shadow roll (i-frames through grabs & lasers)
- **F** — grapple to gold anchor (or shadow blink)
- **Q** — smoke veil (cuts vision cones)
- **Click / R** — throw distraction coin / glitter decoy
- **V / TAB** — Thief's Vision (patrol loops & conduits)
- **P** — pause · **M** — mute · **R** (on caught/pause) — retry wing

## Architecture & verification

Modular offline ES modules under `game/js/` (`constants.js`, `math.js`, `audio.js`, `levels.js`, `stealth.js`, `ai.js`, `render.js`, `ui.js`, `main.js`) with external PNG sprites under `game/assets/` and crisp custom Canvas vector UI iconography. Zero external dependencies, zero network requests.

A built-in headless self-test (`?selftest=1`) drives real keyboard input and simulation through movement, carpet vs marble acoustics, A\* routing around walls, vision cones & smoke polygon clipping, breaker sabotage (lights, cameras, lasers), Captain radio alerts, body dragging & concealment vs discovery, roll i-frames, grapple anchors on all 4 wings, blink fallback, Thief's Vision, chain combos, reachability BFS across all 4 wings, and 60-second guard patrol stability — **61/61 checks pass**.

## Screenshots

![The Crown Atrium](screenshots/1-ace.jpg)

![The Marble Gallery](screenshots/2-gallery.jpg)

![The Laser Vault](screenshots/3-crown.jpg)

![Heist Complete S Rank](screenshots/4-ghost.jpg)

## Run & package

Serve `game/` locally (e.g. `npx serve game` or any static HTTP server) and open `index.html`.
To build the entry dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).

Entry for make.fun "Make the best stealth game": https://make.fun/bounty/best-stealth-game-20261216-1200
