// Entry point: state orchestration, fixed-dt simulation loop, input handling,
// clean in-engine screenshot staging (?shot=1..4), and full self-test (?selftest=1).

import { W, H, TAU, P_RADIUS, SPEED, TIMING, STEALTH } from './constants.js';
import {
  clamp, lerp, dist, turnToward, setSeed, rnd, collideWalls, buildNavGrid,
  computeVisionCone, findPath,
} from './math.js';
import { LEVELS } from './levels.js';
import { SFX } from './audio.js';
import {
  say, floatText, burst, coinRain, spawnFx, computePlayerVisibility,
  tryInteract, dropBody, throwCoin, throwDecoy, throwSmoke, tryRoll,
  tryGrapple, tryVision,
} from './stealth.js';
import { updateGuard, updateSecurityDevices, updateFlyingCoins } from './ai.js';
import { invalidateFloorCache } from './render.js';
import { renderFrame } from './ui.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');

export const G = {
  screen: 'title',
  level: 0,
  levelData: LEVELS[0],
  nav: null,
  time: 0,
  totalTime: 0,
  alarms: 0,
  spotted: false,
  lootGot: 0,
  lootTotal: 0,
  coins: 0,
  smokeBombs: 2,
  takedowns: 0,
  bodiesHidden: 0,
  sabotages: 0,
  combo: 0,
  comboT: 0,
  bestCombo: 0,
  comboBonus: 0,
  visionT: 0,
  visionCd: 0,
  shake: 0,
  flash: 0,
  msg: '',
  msgT: 0,
  detection: 0,
  paused: false,
  shotMode: 0,
  showPromptInShot: false,
  endStats: null,
  player: null,
  guards: [],
  cams: [],
  lasers: [],
  lights: [],
  terminals: [],
  loot: [],
  particles: [],
  texts: [],
  coinsFlying: [],
  pings: [],
  fx: [],
  smokes: [],
  ghosts: [],
  grappleLine: null,
  lkp: null,
  keys: {},
  mouse: { x: W * 0.5, y: H * 0.5, down: false },
};

export function loadLevel(idx, keepTotals = false) {
  const L = LEVELS[idx];
  G.level = idx;
  G.levelData = L;
  G.nav = buildNavGrid(L.walls);
  invalidateFloorCache();

  G.time = 0;
  G.detection = 0;
  G.paused = false;
  G.visionT = 0;
  G.visionCd = 0;
  G.lkp = null;

  G.player = {
    x: L.start[0], y: L.start[1],
    px: L.start[0], py: L.start[1],
    face: -Math.PI / 2,
    sneak: false, moving: false, speedNow: 0, stepT: 0, walkCycle: 0,
    hasRelic: false, vis: 1, inShadow: false, inLight: false, inSmoke: false, onCarpet: false,
    rollT: 0, rollCd: 0, rollDx: 0, rollDy: -1, invulnT: 0, ghostT: 0,
    grappleT: 0, grappleCd: 0, grappleSx: 0, grappleSy: 0, grappleTx: 0, grappleTy: 0,
    dragging: null,
  };

  G.coins = L.coins;
  G.smokeBombs = L.smokes ?? 2;
  G.particles = [];
  G.texts = [];
  G.coinsFlying = [];
  G.pings = [];
  G.fx = [];
  G.smokes = [];
  G.ghosts = [];
  G.grappleLine = null;
  G.combo = 0;
  G.comboT = 0;

  G.lights = L.lights.map((lt) => ({ x: lt.x, y: lt.y, r: lt.r, on: lt.on !== false }));
  G.terminals = (L.terminals || []).map((tm) => ({ ...tm, hacked: false }));
  G.guards = L.guards.map((g) => ({
    role: g.role || 'guard',
    x: g.path[0][0], y: g.path[0][1],
    path: g.path, wp: 1 % g.path.length, speed: g.speed,
    face: Math.atan2(g.path[1][1] - g.path[0][1], g.path[1][0] - g.path[0][0]),
    state: 'patrol', suspicion: 0, waitT: 0, lookT: 0, stateT: 0,
    tx: 0, ty: 0, lastX: 0, lastY: 0, loseT: 0, scanPh: rnd() * TAU,
    navPath: [], navIdx: 0, returnIdx: 0, walkCycle: 0, radioFxT: 0,
    downT: 0, found: false, hidden: false,
  }));
  G.cams = L.cams.map((c) => ({
    x: c.x, y: c.y, base: c.base, sweep: c.sweep, face: c.base,
    suspicion: 0, cool: 0, disabled: false,
  }));
  G.lasers = L.lasers.map((l) => ({
    x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, ph: l.ph,
    on: true, warn: false, cool: 0, disabled: false,
  }));
  G.loot = L.loot.map((l) => ({
    x: l[0], y: l[1], kind: l[2], got: false, ph: rnd() * TAU,
  }));

  if (!keepTotals) {
    G.totalTime = 0;
    G.alarms = 0;
    G.lootGot = 0;
    G.spotted = false;
    G.takedowns = 0;
    G.bodiesHidden = 0;
    G.sabotages = 0;
    G.bestCombo = 0;
    G.comboBonus = 0;
    G.lootTotal = LEVELS.reduce((acc, lv) => acc + lv.loot.filter((x) => x[2] === 'gem').length, 0);
  }
  G.msg = '';
  G.msgT = 0;
}

function onCaught() {
  G.screen = 'caught';
  G.shake = 12;
  G.flash = 0.8;
  SFX.caught();
  burst(G, G.player.x, G.player.y, '#ff4757', 38, 220);
}

function levelComplete() {
  burst(G, G.player.x, G.player.y, '#5ff2d6', 48, 230);
  SFX.win();
  if (G.level >= LEVELS.length - 1) {
    G.screen = 'victory';
    computeStats();
  } else {
    G.screen = 'leveldone';
  }
}

export function computeStats() {
  const t = G.totalTime;
  let score = 3600
    - Math.floor(t) * 5
    - G.alarms * 380
    + G.lootGot * 220
    + G.takedowns * 140
    + G.bodiesHidden * 120
    + G.sabotages * 150
    + G.comboBonus
    + (!G.spotted && G.alarms === 0 ? 1000 : 0);
  score = Math.max(100, score);

  let rank;
  if (!G.spotted && G.alarms === 0) {
    rank = G.takedowns >= 4 ? 'S · SHADOW BLADE' : 'S · GHOST';
  } else if (score > 3400) {
    rank = 'A · PHANTOM';
  } else if (score > 2300) {
    rank = 'B · SHADOW';
  } else if (score > 1400) {
    rank = 'C · PICKPOCKET';
  } else {
    rank = 'D · LOUD TOURIST';
  }

  G.endStats = {
    time: t,
    alarms: G.alarms,
    loot: G.lootGot,
    lootTotal: G.lootTotal,
    score,
    rank,
    spotted: G.spotted,
    takedowns: G.takedowns,
    bodiesHidden: G.bodiesHidden,
    sabotages: G.sabotages,
    bestCombo: G.bestCombo,
    comboBonus: G.comboBonus,
  };
}

export function update(dt) {
  if (G.screen !== 'play' || G.paused) return;
  G.time += dt;
  G.totalTime += dt;
  if (G.msgT > 0) G.msgT -= dt;
  G.shake = Math.max(0, G.shake - dt * 26);
  G.flash = Math.max(0, G.flash - dt * 1.6);

  const p = G.player;
  const k = G.keys;
  const walls = G.levelData.walls;
  p.px = p.x;
  p.py = p.y;

  if (p.invulnT > 0) p.invulnT = Math.max(0, p.invulnT - dt);
  if (p.rollCd > 0) p.rollCd = Math.max(0, p.rollCd - dt);
  if (p.grappleCd > 0) p.grappleCd = Math.max(0, p.grappleCd - dt);
  if (G.visionT > 0) G.visionT = Math.max(0, G.visionT - dt);
  if (G.visionCd > 0) G.visionCd = Math.max(0, G.visionCd - dt);
  if (G.comboT > 0) {
    G.comboT -= dt;
    if (G.comboT <= 0) G.combo = 0;
  }
  if (G.grappleLine) {
    G.grappleLine.t += dt;
    if (G.grappleLine.t > G.grappleLine.dur) G.grappleLine = null;
  }

  let mx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
  let my = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
  p.sneak = !!k['shift'];
  p.moving = !!(mx || my);

  if (p.grappleT > 0) {
    p.grappleT -= dt;
    const gt = clamp(1 - p.grappleT / TIMING.GRAPPLE_DUR, 0, 1);
    const ge = 1 - Math.pow(1 - gt, 3);
    p.x = lerp(p.grappleSx, p.grappleTx, ge);
    p.y = lerp(p.grappleSy, p.grappleTy, ge);
    p.face = Math.atan2(p.grappleTy - p.grappleSy, p.grappleTx - p.grappleSx);
    p.moving = true;
    p.speedNow = SPEED.GRAPPLE;
    p.ghostT -= dt;
    if (p.ghostT <= 0) {
      p.ghostT = 0.024;
      G.ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0, life: 0.38 });
    }
    burst(G, p.x, p.y, '#ffd76a', 2, 85);
    if (p.grappleT <= 0) {
      p.x = p.grappleTx;
      p.y = p.grappleTy;
      collideWalls(p, P_RADIUS, walls);
      burst(G, p.x, p.y, '#ffd76a', 20, 195);
      G.pings.push({ x: p.x, y: p.y, r: 8, max: 110, t: 0, kind: 'coin' });
    }
  } else if (p.rollT > 0) {
    p.rollT -= dt;
    p.moving = true;
    p.speedNow = SPEED.ROLL;
    p.x += p.rollDx * SPEED.ROLL * dt;
    p.y += p.rollDy * SPEED.ROLL * dt;
    p.face = Math.atan2(p.rollDy, p.rollDx);
    collideWalls(p, P_RADIUS, walls);
    p.ghostT -= dt;
    if (p.ghostT <= 0) {
      p.ghostT = 0.026;
      G.ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0, life: 0.38 });
    }
    burst(G, p.x, p.y + 8, '#5ff2d6', 2, 70);
  } else if (p.moving) {
    const m = Math.hypot(mx, my);
    mx /= m;
    my /= m;
    const spd = p.dragging ? SPEED.DRAG : p.sneak ? SPEED.SNEAK : SPEED.WALK;
    p.speedNow = spd;
    p.x += mx * spd * dt;
    p.y += my * spd * dt;
    p.face = turnToward(p.face, Math.atan2(my, mx), 14 * dt);
    collideWalls(p, P_RADIUS, walls);
    p.walkCycle += spd * dt * 0.095;
    p.stepT -= dt;
    if (p.stepT <= 0) {
      p.stepT = p.sneak ? 0.44 : 0.27;
      if (!p.sneak) {
        SFX.step(p.onCarpet);
        if (!p.onCarpet) {
          G.pings.push({ x: p.x, y: p.y, r: 6, max: 52, t: 0, kind: 'step' });
        }
      }
    }
  } else {
    p.speedNow = 0;
  }

  // Pull dragged downed guard cleanly behind thief
  if (p.dragging) {
    const b = p.dragging;
    const tx = p.x - Math.cos(p.face) * 24;
    const ty = p.y - Math.sin(p.face) * 24;
    b.x = lerp(b.x, tx, clamp(dt * 14, 0, 1));
    b.y = lerp(b.y, ty, clamp(dt * 14, 0, 1));
    collideWalls(b, P_RADIUS, walls);
  }

  computePlayerVisibility(G);

  // Loot pickup
  for (const l of G.loot) {
    if (l.got) continue;
    if (dist(p.x, p.y, l.x, l.y) < 30) {
      l.got = true;
      if (l.kind === 'gem') {
        G.lootGot++;
        SFX.gem();
        floatText(G, l.x, l.y - 24, '+ GEM', '#5ff2d6');
        burst(G, l.x, l.y, '#5ff2d6', 18, 130);
      } else {
        p.hasRelic = true;
        SFX.relic();
        floatText(G, l.x, l.y - 28, `${G.levelData.relicName} STOLEN!`, '#ffd76a');
        burst(G, l.x, l.y, '#ffd76a', 40, 210);
        say(G, 'Treasure secured — slip to the EXIT door!', 3.0);
      }
    }
  }

  // Exit door check
  const ex = G.levelData.exit;
  if (dist(p.x, p.y, ex[0], ex[1]) < 40) {
    if (p.hasRelic) {
      levelComplete();
      return;
    }
    if (G.msgT <= 0) say(G, `Locked — steal ${G.levelData.relicName} first.`, 1.8);
  }

  updateSecurityDevices(G, dt);
  for (const g of G.guards) updateGuard(G, g, dt, onCaught);

  G.detection = Math.max(
    0,
    ...G.guards.map((g) => g.suspicion),
    ...G.cams.map((c) => c.suspicion),
  );
  SFX.updateAmbient(dt, G.detection, G.guards.some((g) => g.state === 'chase'));

  updateFlyingCoins(G, dt);

  for (const pg of G.pings) {
    pg.t += dt;
    pg.r += dt * (pg.kind === 'vision' ? 520 : pg.kind === 'coin' || pg.kind === 'alarm' ? 250 : 120);
  }
  G.pings = G.pings.filter((pg) => pg.r < pg.max);

  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < f.dur);

  for (const sm of G.smokes) {
    sm.t += dt;
    sm.r = Math.min(106, 26 + sm.t * 95);
  }
  G.smokes = G.smokes.filter((sm) => sm.t < sm.dur);

  for (const pt of G.particles) {
    pt.t += dt;
    if (pt.grav) pt.vy += pt.grav * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.92;
    if (!pt.grav) pt.vy *= 0.92;
  }
  G.particles = G.particles.filter((pt) => pt.t < pt.life);

  for (const gh of G.ghosts) gh.t += dt;
  G.ghosts = G.ghosts.filter((gh) => gh.t < gh.life);

  for (const ft of G.texts) {
    ft.t += dt;
    ft.y -= dt * 32;
  }
  G.texts = G.texts.filter((ft) => ft.t < ft.dur);
}

// =========================================================================
// Controls & Flow Helpers
// =========================================================================
export function startGame() {
  loadLevel(0, false);
  G.screen = 'intro';
}

export function nextLevel() {
  loadLevel(G.level + 1, true);
  G.screen = 'intro';
}

export function restartLevel() {
  const keep = {
    totalTime: G.totalTime,
    alarms: G.alarms,
    lootGot: G.lootGot,
    spotted: G.spotted,
    takedowns: G.takedowns,
    bodiesHidden: G.bodiesHidden,
    sabotages: G.sabotages,
    bestCombo: G.bestCombo,
    comboBonus: G.comboBonus,
  };
  const gemsHere = G.loot.filter((l) => l.got && l.kind === 'gem').length;
  loadLevel(G.level, true);
  Object.assign(G, keep);
  G.lootGot = Math.max(0, keep.lootGot - gemsHere);
  G.screen = 'play';
}

function fitCanvas() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  cv.style.width = `${W * s}px`;
  cv.style.height = `${H * s}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGame(e) {
  const r = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}

cv.addEventListener('mousemove', (e) => {
  const pt = toGame(e);
  G.mouse.x = pt.x;
  G.mouse.y = pt.y;
});

cv.addEventListener('mousedown', (e) => {
  SFX.ensure();
  const pt = toGame(e);
  G.mouse.x = pt.x;
  G.mouse.y = pt.y;
  G.mouse.down = true;
  if (G.screen === 'title') startGame();
  else if (G.screen === 'intro') G.screen = 'play';
  else if (G.screen === 'play' && !G.paused) throwCoin(G, pt.x, pt.y);
  else if (G.screen === 'leveldone') nextLevel();
  else if (G.screen === 'victory') startGame();
  else if (G.screen === 'caught') restartLevel();
});

window.addEventListener('mouseup', () => { G.mouse.down = false; });

window.addEventListener('keydown', (e) => {
  SFX.ensure();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
    e.preventDefault();
  }
  G.keys[k] = true;
  if (e.key === 'Shift') G.keys['shift'] = true;

  if (k === 'm') {
    SFX.muted = !SFX.muted;
    say(G, SFX.muted ? 'Audio muted' : 'Audio enabled', 1.2);
  }
  if (k === 'p' && G.screen === 'play') G.paused = !G.paused;
  if (k === 'r' && (G.screen === 'caught' || (G.screen === 'play' && G.paused))) restartLevel();
  else if (k === 'r' && G.screen === 'play') throwDecoy(G);
  if (k === 'e' && G.screen === 'play') tryInteract(G);
  if (k === 'f' && G.screen === 'play') tryGrapple(G);
  if (k === 'q' && G.screen === 'play') throwSmoke(G);
  if ((k === 'v' || k === 'tab') && G.screen === 'play' && !e.repeat) tryVision(G);
  if (k === ' ' && G.screen === 'play' && !e.repeat) tryRoll(G);

  if (k === 'enter' || (k === ' ' && G.screen !== 'play')) {
    if (G.screen === 'title') startGame();
    else if (G.screen === 'intro') G.screen = 'play';
    else if (G.screen === 'leveldone') nextLevel();
    else if (G.screen === 'victory') startGame();
    else if (G.screen === 'caught') restartLevel();
  }
  if (G.shotMode && ['1', '2', '3', '4'].includes(k)) stageShot(+k);
});

window.addEventListener('keyup', (e) => {
  G.keys[e.key.toLowerCase()] = false;
  if (e.key === 'Shift') G.keys['shift'] = false;
});

// =========================================================================
// Clean In-Engine Screenshot Staging (?shot=1..4) — Zero Marketing Banners
// =========================================================================
export function stageShot(n) {
  G.shotMode = n;
  G.showPromptInShot = false;
  setSeed(987654);

  if (n === 1) {
    // COVER SHOT — Wing IV: The Crown Atrium climactic stealth heist moment
    loadLevel(3, false);
    G.screen = 'play';
    G.time = 0.6; // lasers ON
    updateSecurityDevices(G, 0);

    const p = G.player;
    p.x = 550; p.y = 382; p.face = -Math.PI * 0.36; p.invulnT = 0.28;
    // Sleek grapple cable zipping cleanly across the lower atrium over the left laser
    G.grappleLine = { x1: 414, y1: 520, x2: 550, y2: 382, t: 0.06, dur: 0.42, anchored: true };
    for (let i = 1; i <= 4; i++) {
      G.ghosts.push({
        x: lerp(550, 414, i * 0.22),
        y: lerp(382, 520, i * 0.22),
        face: -Math.PI * 0.36,
        t: i * 0.065,
        life: 0.38,
      });
    }
    // Smoke cloud visibly severing the right security camera's cone!
    G.smokes.push({ x: 1054, y: 404, r: 96, t: 1.5, dur: 9, seed: 1.8 });
    G.cams[2].face = Math.PI + 0.08;
    G.cams[1].face = 0.12;
    G.cams[0].face = Math.PI / 2 - 0.14;

    // Guards: Captain in north hall alerted by glitter decoy; downed guard hidden in SW shadow
    G.guards[0].x = 768; G.guards[0].y = 414; G.guards[0].face = 2.75; G.guards[0].suspicion = 0.44; G.guards[0].state = 'stare';
    G.guards[1].x = 200; G.guards[1].y = 602; G.guards[1].face = 0.3; G.guards[1].state = 'down'; G.guards[1].hidden = true;
    G.guards[2].x = 1140; G.guards[2].y = 250; G.guards[2].face = 2.45; G.guards[2].suspicion = 0.12;
    G.guards[3].x = 830; G.guards[3].y = 148; G.guards[3].face = 2.9; G.guards[3].suspicion = 0.2;
    G.guards[4].x = 468; G.guards[4].y = 588; G.guards[4].face = -2.4; G.guards[4].state = 'investigate'; G.guards[4].suspicion = 0.5;

    // Decoy coin glittering on the west floor
    G.coinsFlying.push({ x0: 414, y0: 520, x1: 312, y1: 446, x: 355, y: 478, t: 0.62, landed: false, kind: 'decoy' });
    G.pings.push({ x: 312, y: 446, r: 62, max: 330, t: 0, kind: 'coin' });
    coinRain(G, 550, 382, 16);
    G.combo = 2; G.comboT = 3.2;
    G.lootGot = 9; G.totalTime = 164; G.detection = 0.44;
    G.msg = ''; G.msgT = 0;
    computePlayerVisibility(G);
  } else if (n === 2) {
    // WING I — The Marble Gallery: pure stealth takedown & A* coin distraction
    loadLevel(0, false);
    G.screen = 'play';
    G.time = 1.2;
    updateSecurityDevices(G, 0);

    const p = G.player;
    p.x = 456; p.y = 498; p.face = -Math.PI; p.sneak = true;
    // Unsuspecting guard on velvet carpet, thief creeping right behind him!
    G.guards[0].x = 416; G.guards[0].y = 498; G.guards[0].face = -Math.PI; G.guards[0].state = 'patrol'; G.guards[0].suspicion = 0;
    // East guard investigating coin clink
    G.guards[1].x = 1138; G.guards[1].y = 292; G.guards[1].face = 2.4; G.guards[1].state = 'investigate'; G.guards[1].suspicion = 0.46;
    G.cams[0].face = Math.PI / 2 + 0.32;
    G.coinsFlying.push({ x0: 840, y0: 440, x1: 990, y1: 458, x: 938, y: 452, t: 0.65, landed: false, kind: 'coin' });
    G.pings.push({ x: 990, y: 458, r: 58, max: 210, t: 0, kind: 'coin' });
    G.lootGot = 2; G.totalTime = 58; G.detection = 0.18;
    G.showPromptInShot = true;
    computePlayerVisibility(G);
  } else if (n === 3) {
    // WING III — The Laser Vault: Thief's Vision, hacked terminal, Captain chase + LKP phantom
    loadLevel(2, false);
    G.screen = 'play';
    G.time = 0.5;
    // Sabotage west laser terminal so west laser is offline while vault lasers glow!
    G.terminals[0].hacked = true;
    G.lasers[0].disabled = true;
    G.lasers[0].on = false;
    updateSecurityDevices(G, 0);
    G.lasers[1].on = true;
    G.lasers[2].on = true;

    const p = G.player;
    p.x = 816; p.y = 446; p.face = 0.08; p.sneak = true;
    G.visionT = 2.6; // Thief's Vision revealing patrol loops & glowing conduits!
    G.smokes.push({ x: 970, y: 540, r: 92, t: 1.5, dur: 9, seed: 3.1 });
    G.cams[1].face = -Math.PI / 2 - 0.35;

    // Captain chasing LKP silhouette around partition while thief slips just past cone edge
    G.guards[1].x = 640; G.guards[1].y = 278; G.guards[1].face = Math.PI / 2 + 0.06;
    G.guards[1].state = 'chase'; G.guards[1].suspicion = 1; G.guards[1].radioFxT = 0.65;
    G.lkp = { x: 632, y: 458, face: 0.25, t: 0.8 };

    G.guards[0].x = 326; G.guards[0].y = 432; G.guards[0].face = -0.35; G.guards[0].state = 'stare'; G.guards[0].suspicion = 0.45;
    G.guards[2].x = 954; G.guards[2].y = 264; G.guards[2].face = Math.PI / 2; G.guards[2].state = 'patrol';

    G.lootGot = 7; G.totalTime = 132; G.detection = 0.92; G.sabotages = 2;
    computePlayerVisibility(G);
  } else if (n === 4) {
    // S-RANK GHOST HEIST COMPLETE DEBRIEF over Crown Atrium
    loadLevel(3, false);
    G.time = 0.5;
    updateSecurityDevices(G, 0);
    G.totalTime = 248;
    G.alarms = 0;
    G.lootGot = 13;
    G.spotted = false;
    G.takedowns = 6;
    G.bodiesHidden = 5;
    G.sabotages = 5;
    G.bestCombo = 3;
    G.comboBonus = 300;
    G.player.x = 1152;
    G.player.y = 148;
    G.player.hasRelic = true;
    computeStats();
    G.screen = 'victory';
  }

  renderFrame(ctx, G, 2.35);
}

// =========================================================================
// Automated Self-Test Suite (?selftest=1) — 50+ Deterministic Checks
// =========================================================================
export function selfTest() {
  const out = [];
  const ok = (name, cond) => out.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
  const step = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) update(dt); };
  const key = (k, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k }));

  // 1. Movement, sneak, wall collision
  loadLevel(0, false); G.screen = 'play';
  const x0 = G.player.x, y0 = G.player.y;
  key('d', true); step(30); key('d', false);
  ok('move-right', G.player.x > x0 + 40);
  key('w', true); step(30); key('w', false);
  ok('move-up', G.player.y < y0 - 40);

  G.player.x = 200; G.player.y = 400;
  key('Shift', true); key('d', true); step(30);
  const sneakX = G.player.x; key('d', false); key('Shift', false);
  G.player.x = 200; key('d', true); step(30); key('d', false);
  ok('sneak-slower', sneakX - 200 < G.player.x - 200 - 20);

  G.player.x = 90; G.player.y = 400;
  key('a', true); step(90); key('a', false);
  ok('wall-collision', G.player.x >= 54 + P_RADIUS - 1);

  // 2. Velvet carpet muffles running footsteps vs marble
  loadLevel(0, false); G.screen = 'play';
  G.player.x = 640; G.player.y = 380; // on central velvet rug
  computePlayerVisibility(G);
  ok('carpet-detected', G.player.onCarpet === true);
  G.player.x = 640; G.player.y = 140; // bare marble
  computePlayerVisibility(G);
  ok('marble-detected', G.player.onCarpet === false);

  // 3. A* pathfinding navigates cleanly AROUND a solid interior wall
  loadLevel(0, false); G.screen = 'play';
  const pathAround = findPath(G.nav, 380, 150, 380, 260); // wall [290,198,190,24] sits directly between!
  ok('astar-routes-around-wall', pathAround.length >= 2);
  const gNav = G.guards[0];
  gNav.x = 380; gNav.y = 150; gNav.state = 'investigate'; gNav.tx = 380; gNav.ty = 260;
  gNav.navPath = pathAround; gNav.navIdx = 0; gNav.stateT = 0;
  step(240);
  ok('guard-follows-astar-around-wall', dist(gNav.x, gNav.y, 380, 260) < 42);

  // 4. Coin throw + distraction
  loadLevel(0, false); G.screen = 'play';
  G.player.x = 640; G.player.y = 560;
  G.guards[0].x = 640; G.guards[0].y = 420; G.guards[0].state = 'patrol';
  const coinsBefore = G.coins;
  ok('coin-throw', throwCoin(G, 760, 470) && G.coins === coinsBefore - 1);
  step(80);
  ok('coin-distracts-guard', G.guards[0].state === 'investigate' || G.guards[0].state === 'search');

  // 5. Detection in light vs hidden in shadow
  loadLevel(0, false); G.screen = 'play';
  const g0 = G.guards[0];
  g0.x = 640; g0.y = 300; g0.face = Math.PI / 2; g0.state = 'patrol'; g0.waitT = 99;
  G.player.x = 640; G.player.y = 416;
  step(48);
  ok('detection-rises', g0.suspicion > 0.25);
  step(150);
  ok('spotted-chase', g0.state === 'chase' || G.screen === 'caught');

  loadLevel(0, false); G.screen = 'play';
  const g2 = G.guards[0];
  g2.x = 150; g2.y = 468; g2.face = Math.PI / 2; g2.state = 'patrol'; g2.waitT = 99;
  G.player.x = 150; G.player.y = 586; // inside shadow alcove
  step(48);
  ok('shadow-hides', g2.suspicion < 0.25);

  // 6. Security Terminal Sabotage (Lights on Wing I, Cams on Wing II, Lasers on Wing III)
  loadLevel(0, false); G.screen = 'play';
  G.player.x = G.terminals[0].x; G.player.y = G.terminals[0].y + 20;
  ok('terminal-cut-lights', tryInteract(G) && G.terminals[0].hacked && G.lights[0].on === false && G.sabotages === 1);

  loadLevel(1, false); G.screen = 'play';
  G.player.x = G.terminals[0].x; G.player.y = G.terminals[0].y + 20;
  ok('terminal-disable-cam', tryInteract(G) && G.cams[0].disabled === true);

  loadLevel(2, false); G.screen = 'play';
  G.player.x = G.terminals[0].x; G.player.y = G.terminals[0].y - 16;
  ok('terminal-disable-laser', tryInteract(G) && G.lasers[0].disabled === true && G.lasers[0].on === false);

  // 7. Active laser tripwire raises alarm, roll i-frames pass safely
  loadLevel(2, false); G.screen = 'play';
  G.time = 0.2;
  G.player.x = 400; G.player.y = 404; G.player.px = 400; G.player.py = 404;
  key('s', true); step(20); key('s', false);
  ok('laser-alarm', G.alarms >= 1);

  loadLevel(2, false); G.screen = 'play';
  G.time = 0.2;
  G.player.x = 400; G.player.y = 400; G.player.face = Math.PI / 2;
  tryRoll(G); step(18);
  ok('roll-iframes-cross-laser', G.alarms === 0 && G.player.y > 435);

  // 8. Captain radio callout alerts colleague on chase
  loadLevel(1, false); G.screen = 'play';
  const cap = G.guards[1]; // Captain in Conservatory
  const colleague = G.guards[2];
  cap.x = 874; cap.y = 320; cap.face = Math.PI / 2; cap.suspicion = 0.96; cap.waitT = 99;
  colleague.x = 1096; colleague.y = 320; colleague.state = 'patrol'; colleague.waitT = 99;
  G.player.x = 874; G.player.y = 380;
  step(20);
  ok('captain-radio-alerts-colleague', cap.state === 'chase' && colleague.state === 'investigate');

  // 9. Silent takedown, body dragging & hiding in shadow vs body discovery alarm
  loadLevel(0, false); G.screen = 'play';
  const tg = G.guards[0];
  tg.x = 200; tg.y = 460; tg.face = -Math.PI / 2; tg.state = 'patrol'; tg.waitT = 99;
  G.player.x = 200; G.player.y = 498; // behind guard
  const alarms0 = G.alarms;
  ok('takedown-behind', tryInteract(G) && tg.state === 'down' && G.takedowns === 1);
  step(20);
  ok('takedown-silent', G.alarms === alarms0 && G.screen === 'play');
  // Drag body into SW shadow alcove [56, 474, 192, 192] and drop
  G.player.x = tg.x; G.player.y = tg.y;
  ok('body-drag-start', tryInteract(G) && G.player.dragging === tg);
  G.player.x = 140; G.player.y = 560; step(15);
  ok('body-hide-in-shadow', dropBody(G) && tg.hidden === true && G.bodiesHidden >= 1);
  // Colleague walking right next to hidden body should NOT trigger alarm
  const col = G.guards[1];
  col.x = 160; col.y = 560; col.state = 'patrol'; col.waitT = 99;
  step(10);
  ok('hidden-body-unnoticed', G.alarms === alarms0);

  // Unhidden body IS discovered by colleague
  loadLevel(0, false); G.screen = 'play';
  G.guards[0].x = 640; G.guards[0].y = 420; G.guards[0].state = 'down'; G.guards[0].hidden = false;
  G.guards[1].x = 700; G.guards[1].y = 420; G.guards[1].state = 'patrol'; G.guards[1].waitT = 99;
  G.player.x = 110; G.player.y = 600;
  step(10);
  ok('exposed-body-raises-alarm', G.alarms >= 1 && G.guards[0].found === true);

  // 10. Frontal loud grab alerts nearby guard
  loadLevel(0, false); G.screen = 'play';
  const fg = G.guards[0]; fg.x = 640; fg.y = 300; fg.face = Math.PI / 2; fg.waitT = 99;
  const o2 = G.guards[1]; o2.x = 770; o2.y = 300; o2.state = 'patrol'; o2.waitT = 99;
  G.player.x = 640; G.player.y = 340;
  ok('takedown-frontal-loud', tryInteract(G) && fg.state === 'down' && o2.state === 'investigate');

  // 11. Smoke bomb blocks sightline AND clips rendered vision cone polygon
  loadLevel(0, false); G.screen = 'play';
  const sg = G.guards[0]; sg.x = 640; sg.y = 280; sg.face = Math.PI / 2; sg.waitT = 99;
  G.player.x = 640; G.player.y = 410;
  ok('smoke-throw', throwSmoke(G) && G.smokeBombs === 1 && G.smokes.length === 1);
  step(50);
  ok('smoke-blocks-vision', sg.suspicion < 0.08 && G.screen === 'play');
  const conePts = computeVisionCone(sg.x, sg.y, sg.face, 250, 1.1, G.levelData.walls, G.smokes);
  const minCenterDist = Math.min(...conePts.map((pt) => dist(sg.x, sg.y, pt[0], pt[1])));
  ok('smoke-clips-cone-geometry', minCenterDist < 120);
  throwSmoke(G);
  ok('smoke-limited', throwSmoke(G) === false && G.smokeBombs === 0);

  // 12. Roll dash, invuln vs guard touch, cooldown
  loadLevel(0, false); G.screen = 'play';
  G.player.x = 300; G.player.y = 620; G.player.face = 0;
  key('d', true);
  ok('roll-dash', tryRoll(G) && G.player.invulnT > 0 && G.ghosts.length >= 1);
  step(24); key('d', false);
  ok('roll-distance', G.player.x > 430);
  ok('roll-cooldown', tryRoll(G) === false);

  loadLevel(0, false); G.screen = 'play';
  G.player.x = G.guards[0].x; G.player.y = G.guards[0].y;
  tryRoll(G); step(3);
  ok('roll-invuln-no-caught', G.screen === 'play');

  // 13. Grapple anchors exist on ALL 4 levels + grapple & blink fallback
  for (let li = 0; li < LEVELS.length; li++) {
    ok(`anchors-present-L${li + 1}`, (LEVELS[li].anchors || []).length >= 6);
  }
  loadLevel(0, false); G.screen = 'play';
  G.player.x = 640; G.player.y = 340; G.player.face = -Math.PI / 2;
  ok('grapple-anchor', tryGrapple(G) && G.grappleLine && G.grappleLine.anchored);
  step(30);
  ok('grapple-lands-anchor', dist(G.player.x, G.player.y, 640, 148) < 5);

  loadLevel(0, false); G.screen = 'play';
  G.player.x = 640; G.player.y = 490; G.player.face = Math.PI;
  // Temporarily hide anchors to verify blink fallback
  const savedAnchors = G.levelData.anchors;
  G.levelData.anchors = [];
  const bx0 = G.player.x;
  const didBlink = tryGrapple(G) && G.grappleLine && !G.grappleLine.anchored;
  G.levelData.anchors = savedAnchors;
  step(30);
  ok('grapple-blink-fallback', didBlink && G.player.x < bx0 - 80);

  // 14. Thief's Vision & cooldown
  loadLevel(0, false); G.screen = 'play';
  ok('thief-vision-activates', tryVision(G) && G.visionT > 2 && G.visionCd > 5);
  ok('thief-vision-cooldown', tryVision(G) === false);

  // 15. Chain takedown combo stacking & expiry
  loadLevel(3, false); G.screen = 'play';
  const cg0 = G.guards[0]; cg0.x = 560; cg0.y = 382; cg0.face = -Math.PI / 2; cg0.waitT = 99;
  G.player.x = 560; G.player.y = 418;
  const c1 = tryInteract(G) && G.combo === 1;
  const cg1 = G.guards[3]; cg1.x = 740; cg1.y = 382; cg1.face = -Math.PI / 2; cg1.waitT = 99;
  G.player.x = 740; G.player.y = 418;
  ok('chain-combo-stacks', c1 && tryInteract(G) && G.combo === 2 && G.bestCombo === 2 && G.comboBonus === 100);
  G.player.x = 640; G.player.y = 646; // step back safely while combo timer expires
  step(60 * 5);
  ok('combo-window-expires', G.combo === 0);

  // 16. Decoy coin lure
  loadLevel(0, false); G.screen = 'play';
  G.player.x = 300; G.player.y = 610; G.mouse.x = 560; G.mouse.y = 550;
  const dg = G.guards[0]; dg.x = 810; dg.y = 492; dg.state = 'patrol'; dg.waitT = 99; dg.suspicion = 0;
  const dc0 = G.coins;
  key('r', true); key('r', false);
  ok('decoy-throw', G.coins === dc0 - 1 && G.coinsFlying.some((c) => c.kind === 'decoy'));
  step(80);
  ok('decoy-lures-guard', dg.state === 'investigate' || dg.state === 'search');

  // 17. Relic pickup, locked exit, caught, restart, and 4-wing victory
  loadLevel(0, false); G.screen = 'play';
  G.player.x = LEVELS[0].exit[0]; G.player.y = LEVELS[0].exit[1]; step(6);
  ok('exit-locked-without-relic', G.screen === 'play');
  G.player.x = 640; G.player.y = 382; step(3);
  ok('relic-pickup', G.player.hasRelic === true);
  G.player.x = LEVELS[0].exit[0]; G.player.y = LEVELS[0].exit[1]; step(3);
  ok('level-complete', G.screen === 'leveldone');

  loadLevel(0, false); G.screen = 'play';
  G.player.x = G.guards[0].x; G.player.y = G.guards[0].y; step(3);
  ok('caught-state', G.screen === 'caught');
  key('r', true); key('r', false);
  ok('restart-floor', G.screen === 'play' && G.player.x === LEVELS[0].start[0]);

  loadLevel(3, true); G.screen = 'play';
  G.player.x = 640; G.player.y = 276; step(3);
  G.player.x = LEVELS[3].exit[0]; G.player.y = LEVELS[3].exit[1]; step(3);
  ok('victory-final-wing', G.screen === 'victory' && !!G.endStats && !!G.endStats.rank);

  // 18. Grid BFS reachability across ALL 4 wings (Start -> Relic -> Exit + Terminals)
  for (let li = 0; li < LEVELS.length; li++) {
    const L = LEVELS[li];
    const stepG = 20;
    const blocked = (x, y) => L.walls.some(
      (w) => x > w[0] - 15 && x < w[0] + w[2] + 15 && y > w[1] - 15 && y < w[1] + w[3] + 15,
    );
    const reach = (sx, sy, tx, ty) => {
      const mk = (x, y) => `${x},${y}`;
      const seen = new Set([mk(sx, sy)]);
      const q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        if (Math.abs(x - tx) <= stepG && Math.abs(y - ty) <= stepG) return true;
        for (const [dx, dy] of [[stepG, 0], [-stepG, 0], [0, stepG], [0, -stepG]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 60 || nx > 1220 || ny < 100 || ny > 660 || seen.has(mk(nx, ny)) || blocked(nx, ny)) continue;
          seen.add(mk(nx, ny));
          q.push([nx, ny]);
        }
      }
      return false;
    };
    const relic = L.loot.find((l) => l[2] !== 'gem');
    const snap = (v) => Math.round(v / stepG) * stepG;
    const mainOk = reach(snap(L.start[0]), snap(L.start[1]), relic[0], relic[1])
      && reach(snap(relic[0]), snap(relic[1]), L.exit[0], L.exit[1]);
    const termsOk = (L.terminals || []).every((tm) => reach(snap(L.start[0]), snap(L.start[1]), tm.x, tm.y));
    ok(`reachable-L${li + 1}`, mainOk && termsOk);
  }

  // 19. 60-second guard patrol stability across ALL 4 wings (zero stuck guards)
  for (let li = 0; li < LEVELS.length; li++) {
    loadLevel(li, false); G.screen = 'play';
    const hide = [[72, 646], [72, 646], [72, 646], [640, 646]][li];
    G.player.x = hide[0]; G.player.y = hide[1];
    const prev = G.guards.map((gg) => [gg.x, gg.y]);
    const travel = G.guards.map(() => 0);
    for (let s = 0; s < 3600; s++) {
      update(1 / 60);
      if (G.screen !== 'play') { G.screen = 'play'; G.player.x = hide[0]; G.player.y = hide[1]; }
      G.guards.forEach((gg, i) => {
        travel[i] += dist(gg.x, gg.y, prev[i][0], prev[i][1]);
        prev[i] = [gg.x, gg.y];
      });
    }
    ok(`guards-patrol-L${li + 1} travel=${travel.map((v) => Math.round(v)).join(',')}`,
      travel.every((v) => v > 1000));
  }

  const fails = out.filter((l) => l.startsWith('FAIL')).length;
  document.title = `SELFTEST ${out.length - fails}/${out.length} passed`;
  const pre = document.createElement('pre');
  pre.id = 'selftest-results';
  pre.textContent = out.join('\n');
  pre.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#050811;color:#3dffb0;z-index:99;padding:20px;font:14px/1.45 Consolas,monospace';
  document.body.appendChild(pre);
  return out;
}

// =========================================================================
// Boot & Animation Loop
// =========================================================================
loadLevel(0, false);
G.screen = 'title';
G.player.x = 468;
G.player.y = 436;
G.player.face = -0.35;

const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  stageShot(clamp(parseInt(params.get('shot'), 10) || 1, 1, 4));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!G.shotMode) {
    update(dt);
  }
  renderFrame(ctx, G, G.shotMode ? 2.35 : now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (params.has('selftest')) selfTest();

window.GAME = {
  G, LEVELS, loadLevel, stageShot, selfTest, update, startGame, restartLevel,
  throwCoin: (x, y) => throwCoin(G, x, y),
  throwDecoy: () => throwDecoy(G),
  throwSmoke: () => throwSmoke(G),
  tryInteract: () => tryInteract(G),
  tryRoll: () => tryRoll(G),
  tryGrapple: () => tryGrapple(G),
  tryVision: () => tryVision(G),
};
