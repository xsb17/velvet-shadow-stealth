// Systemic stealth simulation: light/shadow visibility, surface acoustics,
// smoke occlusion, gadgets (roll, grapple, smoke, coin, decoy, vision),
// security terminal sabotage, chain takedowns, and body dragging/hiding.

import {
  W, H, TAU, P_RADIUS, TIMING, STEALTH, ARCHETYPES,
} from './constants.js';
import {
  clamp, dist, angDiff, rnd, pointInRect, losClear, findPath,
} from './math.js';
import { SFX } from './audio.js';

export function say(G, msg, dur = 2.4) {
  G.msg = msg;
  G.msgT = dur;
}

export function floatText(G, x, y, txt, color = '#ffd76a', icon = null) {
  G.texts.push({ x, y, txt, color, icon, t: 0, dur: 1.5 });
}

export function burst(G, x, y, color, n = 18, spd = 150) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU;
    const s = (0.25 + rnd() * 0.75) * spd;
    G.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.45 + rnd() * 0.55,
      t: 0,
      color,
      r: 1.6 + rnd() * 2.6,
    });
  }
}

export function coinRain(G, x, y, n = 18) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.9;
    const s = 170 + rnd() * 280;
    G.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.85 + rnd() * 0.65,
      t: 0,
      color: '#f4c542',
      r: 3 + rnd() * 2.8,
      grav: 600,
      coin: true,
    });
  }
}

export function spawnFx(G, kind, x, y, rot = 0, scale = 1, dur = 0.46) {
  G.fx.push({ kind, x, y, rot, scale, t: 0, dur });
}

// Compute thief's Light Gem visibility (0.18 in deep cover to 1.75 exposed under chandelier).
export function computePlayerVisibility(G) {
  const p = G.player;
  const L = G.levelData;
  p.inShadow = L.shadows.some((s) => pointInRect(p.x, p.y, s));
  p.onCarpet = L.rugs.some((r) => pointInRect(p.x, p.y, r));
  p.inLight = G.lights.some((lt) => lt.on && dist(p.x, p.y, lt.x, lt.y) < lt.r * 0.74);
  p.inSmoke = G.smokes.some((sm) => dist(p.x, p.y, sm.x, sm.y) < sm.r * 0.85);

  let v = 1.0;
  if (p.inShadow) v = 0.30;
  if (p.inLight) v = 1.58;
  if (p.inSmoke) v *= 0.20;
  if (p.sneak) v *= 0.62;
  if (p.dragging) v *= 1.18;
  else if (p.moving && !p.sneak) v *= 1.12;
  else if (!p.moving) v *= 0.80;

  p.vis = clamp(v, 0.14, 1.85);
  return p.vis;
}

export function smokeBlocks(x1, y1, x2, y2, smokes) {
  for (let i = 0; i < smokes.length; i++) {
    const sm = smokes[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    const tt = clamp(((sm.x - x1) * dx + (sm.y - y1) * dy) / len2, 0, 1);
    if (dist(sm.x, sm.y, x1 + dx * tt, y1 + dy * tt) < sm.r * 0.80) return true;
  }
  return false;
}

export function canSeePoint(G, ex, ey, face, range, fov, tx, ty, checkInvuln = true) {
  if (checkInvuln && G.player && G.player.invulnT > 0) return 0;
  const d = dist(ex, ey, tx, ty);
  if (d > range) return 0;
  if (smokeBlocks(ex, ey, tx, ty, G.smokes)) return 0;
  const ang = Math.atan2(ty - ey, tx - ex);
  if (Math.abs(angDiff(ang, face)) > fov * 0.5 && d > 32) return 0;
  if (!losClear(ex, ey, tx, ty, G.levelData.walls)) return 0;
  return d;
}

// Acoustic propagation: alerts guards within earshot (wall-attenuated) and gives them an A* path.
export function emitNoise(G, x, y, radius, kind = 'coin', minSusp = 0.46) {
  G.pings.push({ x, y, r: 8, max: radius, t: 0, kind });
  const walls = G.levelData.walls;
  for (const g of G.guards) {
    if (g.state === 'down' || g.state === 'chase') continue;
    const d = dist(g.x, g.y, x, y);
    const clear = losClear(g.x, g.y, x, y, walls);
    const effRadius = clear ? radius : radius * 0.68;
    if (d < effRadius) {
      g.state = 'investigate';
      g.tx = x;
      g.ty = y;
      g.stateT = 0;
      g.suspicion = Math.max(g.suspicion, minSusp);
      g.navPath = findPath(G.nav, g.x, g.y, x, y);
      g.navIdx = 0;
    }
  }
}

export function raiseAlarm(G, x, y, why) {
  G.alarms++;
  G.spotted = true;
  G.flash = 0.55;
  G.shake = Math.max(G.shake, 7.5);
  SFX.alarm();
  say(G, why || 'ALARM! Security converging!', 2.6);
  for (const g of G.guards) {
    if (g.state === 'down' || g.state === 'chase') continue;
    g.state = 'investigate';
    g.tx = x;
    g.ty = y;
    g.stateT = 0;
    g.suspicion = Math.max(g.suspicion, 0.78);
    g.navPath = findPath(G.nav, g.x, g.y, x, y);
    g.navIdx = 0;
  }
  burst(G, x, y, '#ff4757', 26, 195);
  G.pings.push({ x, y, r: 10, max: 280, t: 0, kind: 'alarm' });
}

// =========================================================================
// Context-Sensitive [E] Action: Drop Body -> Takedown -> Sabotage -> Drag Body
// =========================================================================
export function findTakedownTarget(G) {
  const p = G.player;
  let best = null, bd = STEALTH.TAKEDOWN_RANGE;
  for (const g of G.guards) {
    if (g.state === 'down') continue;
    const d = dist(p.x, p.y, g.x, g.y);
    if (d < bd && losClear(p.x, p.y, g.x, g.y, G.levelData.walls)) {
      bd = d;
      best = g;
    }
  }
  return best;
}

export function findTerminalTarget(G) {
  const p = G.player;
  let best = null, bd = STEALTH.INTERACT_RANGE;
  for (const term of G.terminals) {
    if (term.hacked) continue;
    const d = dist(p.x, p.y, term.x, term.y);
    if (d < bd && losClear(p.x, p.y, term.x, term.y, G.levelData.walls)) {
      bd = d;
      best = term;
    }
  }
  return best;
}

export function findDraggableBody(G) {
  const p = G.player;
  let best = null, bd = STEALTH.INTERACT_RANGE;
  for (const g of G.guards) {
    if (g.state !== 'down' || g.hidden) continue;
    const d = dist(p.x, p.y, g.x, g.y);
    if (d < bd) { bd = d; best = g; }
  }
  return best;
}

export function getContextAction(G) {
  const p = G.player;
  if (!p) return null;
  if (p.dragging) {
    const canHide = G.levelData.shadows.some((s) => pointInRect(p.dragging.x, p.dragging.y, s))
      || p.inShadow;
    return {
      kind: 'drop',
      x: p.dragging.x,
      y: p.dragging.y,
      label: canHide ? 'E — HIDE IN SHADOW' : 'E — DROP GUARD',
      accent: canHide ? '#5ff2d6' : '#dfeaff',
    };
  }
  const tg = findTakedownTarget(G);
  if (tg) {
    const toPlayer = Math.atan2(p.y - tg.y, p.x - tg.x);
    const behind = Math.abs(angDiff(toPlayer, tg.face)) > 1.68;
    return {
      kind: 'takedown',
      target: tg,
      behind,
      x: tg.x,
      y: tg.y,
      label: behind ? 'E — SILENT TAKEDOWN' : 'E — LOUD GRAB',
      accent: behind ? '#ffd76a' : '#ff9f43',
    };
  }
  const term = findTerminalTarget(G);
  if (term) {
    return {
      kind: 'terminal',
      target: term,
      x: term.x,
      y: term.y,
      label: `E — ${term.label}`,
      accent: '#5ff2d6',
    };
  }
  const body = findDraggableBody(G);
  if (body) {
    return {
      kind: 'drag',
      target: body,
      x: body.x,
      y: body.y,
      label: 'E — DRAG BODY',
      accent: '#a9c2e8',
    };
  }
  return null;
}

export function tryInteract(G) {
  if (G.screen !== 'play' || G.paused) return false;
  const act = getContextAction(G);
  if (!act) return false;
  if (act.kind === 'drop') return dropBody(G);
  if (act.kind === 'takedown') return performTakedown(G, act.target, act.behind);
  if (act.kind === 'terminal') return sabotageTerminal(G, act.target);
  if (act.kind === 'drag') {
    G.player.dragging = act.target;
    say(G, 'Dragging guard — stash him in a shadow alcove.', 2.0);
    return true;
  }
  return false;
}

export function dropBody(G) {
  const p = G.player;
  if (!p.dragging) return false;
  const b = p.dragging;
  p.dragging = null;
  const inShadow = G.levelData.shadows.some((s) => pointInRect(b.x, b.y, s));
  if (inShadow && !b.hidden) {
    b.hidden = true;
    G.bodiesHidden++;
    SFX.hideBody();
    burst(G, b.x, b.y, '#5ff2d6', 18, 120);
    floatText(G, b.x, b.y - 32, 'BODY HIDDEN  +120', '#5ff2d6');
    say(G, 'Body concealed in shadow. Patrols won\'t spot him.', 2.2);
  }
  return true;
}

export function performTakedown(G, g, behind) {
  const p = G.player;
  if (!g || g.state === 'down') return false;
  if (g.state === 'chase' && !behind) {
    say(G, 'Too hot! Break line of sight first!', 1.6);
    return false;
  }
  g.state = 'down';
  g.suspicion = 0;
  g.downT = 0;
  g.navPath = [];
  g.hidden = G.levelData.shadows.some((s) => pointInRect(g.x, g.y, s));
  if (g.hidden) G.bodiesHidden++;
  G.takedowns++;

  // Chain takedown combo
  G.combo = (G.comboT > 0 ? G.combo : 0) + 1;
  G.comboT = TIMING.COMBO_WINDOW;
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  const bonus = (G.combo - 1) * 100;
  G.comboBonus += bonus;

  p.face = Math.atan2(g.y - p.y, g.x - p.x);
  const amp = 1 + Math.min(3, G.combo - 1) * 0.25;
  spawnFx(G, 'slash', g.x, g.y, p.face + Math.PI / 2, 2.1 * amp, 0.44);
  spawnFx(G, 'burst', g.x, g.y - 4, 0, 1.85 * amp, 0.46);
  burst(G, g.x, g.y, '#ffd76a', 32 + G.combo * 14, 240 + G.combo * 30);
  burst(G, g.x, g.y, '#fff3cf', 16 + G.combo * 6, 160);
  if (G.combo >= 2) coinRain(G, g.x, g.y, 12 + G.combo * 10);

  G.shake = Math.max(G.shake, 6 + G.combo * 1.8);
  SFX.slash();
  if (G.combo >= 2) SFX.combo(G.combo);

  const label = behind ? 'SILENT TAKEDOWN' : 'LOUD GRAB';
  floatText(G, g.x, g.y - 38, label, '#ffd76a');
  if (G.combo >= 2) {
    floatText(G, g.x, g.y - 66, `CHAIN x${G.combo}  +${bonus}`, '#ffb03a');
  }

  if (behind) {
    const hint = g.hidden ? 'Body fell into shadow — concealed!' : 'Silent takedown. Press E to hide the body.';
    say(G, G.combo >= 2 ? `Chain takedown x${G.combo}!` : hint, 2.2);
  } else {
    emitNoise(G, g.x, g.y, STEALTH.LOUD_TAKEDOWN_NOISE, 'alarm', 0.62);
    say(G, 'Loud scuffle! Nearby guards heard that!', 2.2);
  }
  return true;
}

export function sabotageTerminal(G, term) {
  if (!term || term.hacked) return false;
  term.hacked = true;
  G.sabotages++;
  SFX.hack();
  burst(G, term.x, term.y, '#5ff2d6', 24, 175);
  burst(G, term.x, term.y, '#ffd76a', 14, 120);
  G.pings.push({ x: term.x, y: term.y, r: 8, max: 110, t: 0, kind: 'hack' });

  if (term.targetType === 'lights') {
    for (const idx of term.targets) {
      if (G.lights[idx]) G.lights[idx].on = false;
    }
    floatText(G, term.x, term.y - 32, 'LIGHTS CUT  +150', '#5ff2d6');
    say(G, 'Breaker tripped — gallery chandeliers plunged into darkness!', 2.5);
  } else if (term.targetType === 'lasers') {
    for (const idx of term.targets) {
      if (G.lasers[idx]) {
        G.lasers[idx].disabled = true;
        G.lasers[idx].on = false;
      }
    }
    floatText(G, term.x, term.y - 32, 'LASER GRID OFFLINE  +150', '#5ff2d6');
    say(G, 'Laser conduit shorted — beam offline!', 2.4);
  } else if (term.targetType === 'cams') {
    for (const idx of term.targets) {
      if (G.cams[idx]) {
        G.cams[idx].disabled = true;
        G.cams[idx].suspicion = 0;
      }
    }
    floatText(G, term.x, term.y - 32, 'CAMERA DISABLED  +150', '#5ff2d6');
    say(G, 'Security camera feed looped — blind spot created!', 2.4);
  }
  return true;
}

// =========================================================================
// Gadgets & Mobility
// =========================================================================
export function throwCoin(G, tx, ty) {
  if (G.screen !== 'play' || G.paused || G.coins <= 0) return false;
  const p = G.player;
  const d = dist(p.x, p.y, tx, ty);
  const maxD = 340;
  if (d > maxD) {
    tx = p.x + ((tx - p.x) / d) * maxD;
    ty = p.y + ((ty - p.y) / d) * maxD;
  }
  tx = clamp(tx, 64, W - 64);
  ty = clamp(ty, 102, H - 28);
  G.coins--;
  G.coinsFlying.push({
    x0: p.x, y0: p.y, x1: tx, y1: ty, x: p.x, y: p.y, t: 0, landed: false, kind: 'coin',
  });
  return true;
}

export function throwDecoy(G) {
  if (G.screen !== 'play' || G.paused || G.coins <= 0) return false;
  const p = G.player;
  let tx = G.mouse.x, ty = G.mouse.y;
  if (dist(p.x, p.y, tx, ty) < 46) {
    tx = p.x + Math.cos(p.face) * 250;
    ty = p.y + Math.sin(p.face) * 250;
  }
  const d = dist(p.x, p.y, tx, ty);
  const maxD = 370;
  if (d > maxD) {
    tx = p.x + ((tx - p.x) / d) * maxD;
    ty = p.y + ((ty - p.y) / d) * maxD;
  }
  tx = clamp(tx, 64, W - 64);
  ty = clamp(ty, 102, H - 28);
  G.coins--;
  G.coinsFlying.push({
    x0: p.x, y0: p.y, x1: tx, y1: ty, x: p.x, y: p.y, t: 0, landed: false, kind: 'decoy',
  });
  floatText(G, p.x, p.y - 36, 'GLITTER DECOY', '#ffd76a');
  SFX.coin(true);
  say(G, 'Decoy tossed — guards across the hall will investigate.', 2.0);
  return true;
}

export function throwSmoke(G) {
  if (G.screen !== 'play' || G.paused || G.smokeBombs <= 0) return false;
  const p = G.player;
  G.smokeBombs--;
  G.smokes.push({ x: p.x, y: p.y, r: 26, t: 0, dur: TIMING.SMOKE_DUR, seed: rnd() * TAU });
  burst(G, p.x, p.y, '#cfd8e8', 32, 145);
  burst(G, p.x, p.y, '#8fa3c0', 18, 85);
  G.pings.push({ x: p.x, y: p.y, r: 10, max: 118, t: 0, kind: 'smoke' });
  floatText(G, p.x, p.y - 36, 'SMOKE VEIL', '#dfeaff');
  say(G, 'Smoke deployed — vision cones cut off at the fog.', 2.0);
  SFX.smoke();
  return true;
}

export function tryRoll(G) {
  if (G.screen !== 'play' || G.paused) return false;
  const p = G.player;
  const k = G.keys;
  if (p.rollCd > 0 || p.rollT > 0 || p.grappleT > 0) return false;
  if (p.dragging) dropBody(G);
  let mx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
  let my = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
  if (!mx && !my) {
    mx = Math.cos(p.face);
    my = Math.sin(p.face);
  }
  const m = Math.hypot(mx, my);
  p.rollDx = mx / m;
  p.rollDy = my / m;
  p.rollT = TIMING.ROLL_DUR;
  p.rollCd = TIMING.ROLL_CD;
  p.invulnT = Math.max(p.invulnT, TIMING.ROLL_IFRAMES);
  p.ghostT = 0;
  G.ghosts.push({ x: p.x, y: p.y, face: p.face, t: 0, life: 0.38 });
  burst(G, p.x, p.y + 8, '#5ff2d6', 16, 150);
  G.pings.push({ x: p.x, y: p.y, r: 8, max: 82, t: 0, kind: 'step' });
  SFX.roll();
  return true;
}

export function findBestAnchor(G) {
  const p = G.player;
  const walls = G.levelData.walls;
  let best = null;
  let bestScore = Infinity;
  for (const a of (G.levelData.anchors || [])) {
    const d = dist(p.x, p.y, a[0], a[1]);
    if (d <= 68 || d >= 410) continue;
    if (!losClear(p.x, p.y, a[0], a[1], walls)) continue;
    // Favor anchors closer to where the thief is facing
    const ang = Math.atan2(a[1] - p.y, a[0] - p.x);
    const alignPenalty = Math.abs(angDiff(ang, p.face)) * 90;
    const score = d + alignPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}

export function tryGrapple(G) {
  if (G.screen !== 'play' || G.paused) return false;
  const p = G.player;
  if (p.grappleCd > 0 || p.grappleT > 0 || p.rollT > 0) return false;
  if (p.dragging) dropBody(G);

  const walls = G.levelData.walls;
  const best = findBestAnchor(G);
  let tx, ty;
  const anchored = !!best;
  if (best) {
    tx = best[0];
    ty = best[1];
  } else {
    // Wall-checked shadow blink fallback in facing direction
    tx = p.x;
    ty = p.y;
    for (let d = 22; d <= 168; d += 12) {
      const nx = p.x + Math.cos(p.face) * d;
      const ny = p.y + Math.sin(p.face) * d;
      if (nx < 68 || nx > W - 68 || ny < 108 || ny > H - 32) break;
      if (!losClear(p.x, p.y, nx, ny, walls)) break;
      // Ensure endpoint isn't clipping a wall
      let inside = false;
      for (const w of walls) {
        if (nx > w[0] - P_RADIUS && nx < w[0] + w[2] + P_RADIUS &&
            ny > w[1] - P_RADIUS && ny < w[1] + w[3] + P_RADIUS) {
          inside = true;
          break;
        }
      }
      if (inside) break;
      tx = nx;
      ty = ny;
    }
    if (dist(p.x, p.y, tx, ty) < 28) return false;
  }

  p.grappleSx = p.x;
  p.grappleSy = p.y;
  p.grappleTx = tx;
  p.grappleTy = ty;
  p.grappleT = TIMING.GRAPPLE_DUR;
  p.grappleCd = TIMING.GRAPPLE_CD;
  p.invulnT = Math.max(p.invulnT, TIMING.GRAPPLE_IFRAMES);
  p.ghostT = 0;
  G.grappleLine = { x1: p.x, y1: p.y, x2: tx, y2: ty, t: 0, dur: 0.42, anchored };
  burst(G, p.x, p.y, '#ffd76a', 20, 190);
  floatText(G, p.x, p.y - 38, anchored ? 'GRAPPLE' : 'SHADOW BLINK', '#ffd76a');
  SFX.grapple();
  return true;
}

export function tryVision(G) {
  if (G.screen !== 'play' || G.paused) return false;
  if (G.visionCd > 0 || G.visionT > 0) return false;
  G.visionT = TIMING.VISION_DUR;
  G.visionCd = TIMING.VISION_CD;
  G.pings.push({ x: G.player.x, y: G.player.y, r: 12, max: 520, t: 0, kind: 'vision' });
  SFX.vision();
  say(G, 'Thief\'s Vision — patrol paths & security conduits revealed.', 2.2);
  return true;
}

export function getGuardSpec(g) {
  return ARCHETYPES[g.role] || ARCHETYPES.guard;
}
