// Multi-state Guard AI with A* navigation, Captain radio callouts,
// body discovery, camera sweeps, and telegraphing laser tripwires.

import { G_RADIUS, TIMING, STEALTH } from './constants.js';
import { dist, turnToward, collideWalls, losClear, segSeg, findPath } from './math.js';
import {
  canSeePoint, raiseAlarm, say, burst, floatText, getGuardSpec,
} from './stealth.js';
import { SFX } from './audio.js';

function moveAlongPoint(G, g, tx, ty, speed, dt) {
  const d = dist(g.x, g.y, tx, ty);
  if (d < 6) return true;
  const ang = Math.atan2(ty - g.y, tx - g.x);
  g.face = turnToward(g.face, ang, 4.2 * dt);
  const step = Math.min(d, speed * dt);
  const ox = g.x, oy = g.y;
  g.x += Math.cos(ang) * step;
  g.y += Math.sin(ang) * step;
  collideWalls(g, G_RADIUS, G.levelData.walls);
  // Track movement to detect edge-snags
  const moved = dist(ox, oy, g.x, g.y);
  g.walkCycle = (g.walkCycle || 0) + moved * 0.14;
  return dist(g.x, g.y, tx, ty) < 9;
}

function followNavPath(G, g, fallbackX, fallbackY, speed, dt) {
  if (!g.navPath || g.navPath.length === 0 || g.navIdx >= g.navPath.length) {
    return moveAlongPoint(G, g, fallbackX, fallbackY, speed, dt);
  }
  const wp = g.navPath[g.navIdx];
  const reached = moveAlongPoint(G, g, wp[0], wp[1], speed, dt);
  if (reached) {
    g.navIdx++;
    if (g.navIdx >= g.navPath.length) return true;
  }
  return false;
}

function radioNearbyGuards(G, caller, x, y) {
  SFX.radio();
  caller.radioFxT = 0.85;
  G.pings.push({ x: caller.x, y: caller.y, r: 10, max: 180, t: 0, kind: 'alarm' });
  floatText(G, caller.x, caller.y - 54, 'RADIO ALERT!', '#ff6b7b');
  for (const o of G.guards) {
    if (o === caller || o.state === 'down' || o.state === 'chase') continue;
    if (dist(caller.x, caller.y, o.x, o.y) < STEALTH.RADIO_ALERT_RANGE) {
      o.state = 'investigate';
      o.tx = x;
      o.ty = y;
      o.stateT = 0;
      o.suspicion = Math.max(o.suspicion, 0.72);
      o.navPath = findPath(G.nav, o.x, o.y, x, y);
      o.navIdx = 0;
    }
  }
}

export function updateGuard(G, g, dt, onCaught) {
  const p = G.player;
  if (g.radioFxT > 0) g.radioFxT = Math.max(0, g.radioFxT - dt);
  if (g.state === 'down') {
    g.downT += dt;
    return;
  }

  const spec = getGuardSpec(g);
  const seenD = canSeePoint(G, g.x, g.y, g.face, spec.visionRange, spec.visionFov, p.x, p.y, true);

  if (g.state !== 'chase') {
    if (seenD) {
      const closeness = 1 - seenD / spec.visionRange;
      g.suspicion += dt * (0.36 + 1.18 * closeness) * p.vis * spec.detectMult;
      if (g.suspicion >= 1) {
        g.suspicion = 1;
        g.state = 'chase';
        g.loseT = 0;
        g.lastX = p.x;
        g.lastY = p.y;
        g.repathT = 0;
        g.navPath = findPath(G.nav, g.x, g.y, p.x, p.y);
        g.navIdx = 0;
        G.spotted = true;
        G.shake = Math.max(G.shake, 5.5);
        SFX.alarm();
        say(G, spec.canRadio ? 'CAPTAIN SPOTTED YOU! Radioing backup!' : 'SPOTTED! Break line of sight!', 2.4);
        if (spec.canRadio) radioNearbyGuards(G, g, p.x, p.y);
      } else if (g.suspicion > 0.34 && g.state === 'patrol') {
        g.state = 'stare';
      }
    } else {
      g.suspicion = Math.max(0, g.suspicion - dt * 0.22);
      // Footstep hearing: velvet rugs muffle running footsteps!
      if (p.moving && !p.sneak) {
        const hearR = p.onCarpet ? STEALTH.STEP_NOISE_CARPET : STEALTH.STEP_NOISE_MARBLE;
        if (dist(g.x, g.y, p.x, p.y) < hearR && losClear(g.x, g.y, p.x, p.y, G.levelData.walls)) {
          g.suspicion = Math.min(0.92, g.suspicion + dt * 0.90);
          if (g.suspicion > 0.36 && g.state === 'patrol') g.state = 'stare';
        }
      }
    }
  }

  switch (g.state) {
    case 'patrol': {
      if (g.waitT > 0) {
        g.waitT -= dt;
        g.face += Math.sin(G.time * 1.45 + g.scanPh) * 0.85 * dt;
        break;
      }
      const wp = g.path[g.wp];
      if (moveAlongPoint(G, g, wp[0], wp[1], g.speed, dt)) {
        g.wp = (g.wp + 1) % g.path.length;
        g.waitT = 0.65;
      }
      break;
    }
    case 'stare': {
      g.face = turnToward(g.face, Math.atan2(p.y - g.y, p.x - g.x), 3.4 * dt);
      if (g.suspicion < 0.14) g.state = 'patrol';
      break;
    }
    case 'investigate': {
      g.stateT += dt;
      if (g.stateT > 7.5) {
        g.state = 'search';
        g.lookT = 1.6;
        g.stateT = 0;
        break;
      }
      if (followNavPath(G, g, g.tx, g.ty, g.speed * 1.32, dt)) {
        g.stateT = 0;
        g.state = 'search';
        g.lookT = 2.0;
        g.searchBase = g.face;
      }
      break;
    }
    case 'search': {
      g.lookT -= dt;
      const sweep = Math.sin((2.0 - g.lookT) * 3.1 + g.scanPh) * 1.15;
      g.face = turnToward(g.face, (g.searchBase ?? g.face) + sweep, 2.8 * dt);
      if (g.lookT <= 0) {
        g.state = 'return';
        g.suspicion = Math.min(g.suspicion, 0.35);
        // Compute A* path back to nearest patrol waypoint
        let bi = 0, bd = 1e9;
        g.path.forEach((wp, i) => {
          const d = dist(g.x, g.y, wp[0], wp[1]);
          if (d < bd) { bd = d; bi = i; }
        });
        g.returnIdx = bi;
        g.navPath = findPath(G.nav, g.x, g.y, g.path[bi][0], g.path[bi][1]);
        g.navIdx = 0;
      }
      break;
    }
    case 'return': {
      const bi = g.returnIdx ?? 0;
      const wp = g.path[bi];
      if (followNavPath(G, g, wp[0], wp[1], g.speed * 1.12, dt)) {
        g.wp = (bi + 1) % g.path.length;
        g.state = 'patrol';
        g.waitT = 0.3;
        g.navPath = [];
      }
      break;
    }
    case 'chase': {
      g.repathT = (g.repathT || 0) - dt;
      if (seenD) {
        g.lastX = p.x;
        g.lastY = p.y;
        g.loseT = 0;
        G.lkp = null;
      } else {
        if (g.loseT === 0) {
          G.lkp = { x: g.lastX, y: g.lastY, face: p.face, t: 0 };
        }
        g.loseT += dt;
      }
      if (g.repathT <= 0) {
        g.navPath = findPath(G.nav, g.x, g.y, g.lastX, g.lastY);
        g.navIdx = 0;
        g.repathT = 0.28;
      }
      const arrived = followNavPath(G, g, g.lastX, g.lastY, spec.chaseSpeed, dt);
      if ((arrived && !seenD) || g.loseT > 3.6) {
        g.state = 'search';
        g.lookT = 2.4;
        g.searchBase = g.face;
        g.suspicion = 0.52;
        say(G, 'Line of sight broken — stay low!', 2.0);
      }
      break;
    }
  }

  // Discovering an unhidden downed colleague raises the alarm!
  for (const o of G.guards) {
    if (o !== g && o.state === 'down' && !o.found && !o.hidden) {
      const bd = dist(g.x, g.y, o.x, o.y);
      if (bd < STEALTH.BODY_SPOT_RANGE && losClear(g.x, g.y, o.x, o.y, G.levelData.walls)) {
        o.found = true;
        raiseAlarm(G, o.x, o.y, 'A guard discovered his colleague down!');
        break;
      }
    }
  }

  if (dist(g.x, g.y, p.x, p.y) < 28 && G.screen === 'play' && p.invulnT <= 0) {
    onCaught(g);
  }
}

export function updateSecurityDevices(G, dt) {
  const p = G.player;

  // Breathing laser tripwires with 0.35s warning telegraph before turning ON
  for (const l of G.lasers) {
    if (l.disabled) {
      l.on = false;
      l.warn = false;
      continue;
    }
    const phase = (G.time * 0.56 + l.ph) % TIMING.LASER_PERIOD;
    l.on = phase < TIMING.LASER_ON;
    l.warn = !l.on && phase > TIMING.LASER_PERIOD - TIMING.LASER_WARN;
    if (l.cool > 0) l.cool -= dt;
    if (l.on && l.cool <= 0 && p.invulnT <= 0 && segSeg(p.px, p.py, p.x, p.y, l.x1, l.y1, l.x2, l.y2)) {
      l.cool = 4.0;
      raiseAlarm(G, p.x, p.y, 'LASER TRIPPED! Vault alarm triggered!');
    }
  }

  // Sweeping security cameras
  for (const c of G.cams) {
    if (c.disabled) {
      c.suspicion = 0;
      continue;
    }
    c.face = c.base + Math.sin(G.time * 0.55) * c.sweep;
    if (c.cool > 0) c.cool -= dt;
    const d = canSeePoint(G, c.x, c.y, c.face, 266, 0.90, p.x, p.y, true);
    if (d && c.cool <= 0) {
      c.suspicion += dt * (0.36 + 0.96 * (1 - d / 266)) * p.vis;
      if (c.suspicion >= 1) {
        c.suspicion = 0;
        c.cool = 5.0;
        raiseAlarm(G, p.x, p.y, 'SECURITY CAMERA SPOTTED YOU!');
      }
    } else {
      c.suspicion = Math.max(0, c.suspicion - dt * 0.30);
    }
  }

  if (G.lkp) {
    G.lkp.t += dt;
    if (!G.guards.some((g) => g.state === 'chase') && G.lkp.t > 2.2) {
      G.lkp = null;
    }
  }
}

export function updateFlyingCoins(G, dt) {
  for (const c of G.coinsFlying) {
    c.t += dt * 2.4;
    const clampedT = Math.min(1, c.t);
    c.x = c.x0 + (c.x1 - c.x0) * clampedT;
    c.y = c.y0 + (c.y1 - c.y0) * clampedT;
    if (c.t >= 1 && !c.landed) {
      c.landed = true;
      const isDecoy = c.kind === 'decoy';
      SFX.coin(isDecoy);
      const radius = isDecoy ? STEALTH.DECOY_NOISE : STEALTH.COIN_NOISE;
      const walls = G.levelData.walls;
      G.pings.push({ x: c.x, y: c.y, r: 8, max: isDecoy ? 330 : 190, t: 0, kind: 'coin' });
      if (isDecoy) {
        burst(G, c.x, c.y, '#ffd76a', 26, 220);
        floatText(G, c.x, c.y - 22, 'GLITTER DECOY', '#ffd76a');
      } else {
        floatText(G, c.x, c.y - 18, 'CLINK', '#ffe9a3');
      }
      for (const g of G.guards) {
        if (g.state === 'down' || g.state === 'chase') continue;
        const d = dist(g.x, g.y, c.x, c.y);
        const effR = losClear(g.x, g.y, c.x, c.y, walls) ? radius : radius * 0.72;
        if (d < effR) {
          g.state = 'investigate';
          g.tx = c.x;
          g.ty = c.y;
          g.stateT = 0;
          g.suspicion = Math.max(g.suspicion, isDecoy ? 0.64 : 0.45);
          g.navPath = findPath(G.nav, g.x, g.y, c.x, c.y);
          g.navIdx = 0;
        }
      }
    }
  }
  G.coinsFlying = G.coinsFlying.filter((c) => c.t < 1.15);
}
