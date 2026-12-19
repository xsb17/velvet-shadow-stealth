// Atmospheric multi-layer 2D stealth renderer: cached veined-marble floors,
// volumetric chandeliers, skylight moonbeams, floor wiring conduits, razor-sharp
// vertex-raycast vision cones, articulated 360° top-down thief & guards, and VFX.

import { W, H, HUD, TAU, THEMES, ARCHETYPES } from './constants.js';
import { clamp, dist, computeVisionCone } from './math.js';
import { getContextAction, findBestAnchor, getGuardSpec } from './stealth.js';

export const ASSETS = {
  crown: loadImg('assets/crown.png'),
  gem: loadImg('assets/gem.png'),
  slash: loadImg('assets/slash.png'),
  burst: loadImg('assets/burst.png'),
};

function loadImg(src) {
  const img = new Image();
  img.src = src;
  return img;
}

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawText(ctx, str, x, y, size, color, align = 'left', weight = '600', font = null) {
  ctx.font = `${weight} ${size}px ${font || '"Segoe UI", system-ui, -apple-system, sans-serif'}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Crisp custom vector iconography (replaces inconsistent OS emojis)
export function drawIcon(ctx, kind, x, y, s = 14, color = '#ffd76a') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.5, s * 0.13);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = s * 0.5;

  switch (kind) {
    case 'eye': {
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.quadraticCurveTo(0, -r * 0.85, r, 0);
      ctx.quadraticCurveTo(0, r * 0.85, -r, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, TAU);
      ctx.fill();
      break;
    }
    case 'coin': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.52, 0, TAU);
      ctx.stroke();
      break;
    }
    case 'smoke': {
      ctx.beginPath();
      ctx.arc(-r * 0.32, r * 0.14, r * 0.42, 0, TAU);
      ctx.arc(r * 0.28, r * 0.16, r * 0.38, 0, TAU);
      ctx.arc(0, -r * 0.22, r * 0.48, 0, TAU);
      ctx.fill();
      break;
    }
    case 'anchor': {
      ctx.beginPath();
      ctx.arc(0, -r * 0.52, r * 0.26, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.26);
      ctx.lineTo(0, r * 0.72);
      ctx.moveTo(-r * 0.48, -r * 0.05);
      ctx.lineTo(r * 0.48, -r * 0.05);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.12, r * 0.62, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
      break;
    }
    case 'gem': {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(r * 0.75, -r * 0.16);
      ctx.lineTo(0, r * 0.92);
      ctx.lineTo(-r * 0.75, -r * 0.16);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-r * 0.82, r * 0.55);
      ctx.lineTo(-r * 0.92, -r * 0.38);
      ctx.lineTo(-r * 0.35, r * 0.05);
      ctx.lineTo(0, -r * 0.68);
      ctx.lineTo(r * 0.35, r * 0.05);
      ctx.lineTo(r * 0.92, -r * 0.38);
      ctx.lineTo(r * 0.82, r * 0.55);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lock': {
      ctx.beginPath();
      ctx.arc(0, -r * 0.26, r * 0.38, Math.PI, 0);
      ctx.stroke();
      rr(ctx, -r * 0.58, -r * 0.24, r * 1.16, r * 0.95, 2.5);
      ctx.fill();
      break;
    }
    case 'bolt': {
      ctx.beginPath();
      ctx.moveTo(r * 0.12, -r * 0.88);
      ctx.lineTo(-r * 0.46, r * 0.06);
      ctx.lineTo(r * 0.04, r * 0.06);
      ctx.lineTo(-r * 0.16, r * 0.88);
      ctx.lineTo(r * 0.48, -r * 0.1);
      ctx.lineTo(0, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'dagger': {
      ctx.beginPath();
      ctx.moveTo(r * 0.75, -r * 0.75);
      ctx.lineTo(-r * 0.15, r * 0.15);
      ctx.lineTo(-r * 0.35, -r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.05);
      ctx.lineTo(r * 0.05, r * 0.65);
      ctx.moveTo(-r * 0.25, r * 0.35);
      ctx.lineTo(-r * 0.72, r * 0.82);
      ctx.stroke();
      break;
    }
    case 'moon': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0.35 * Math.PI, 1.78 * Math.PI);
      ctx.quadraticCurveTo(-r * 0.22, 0, r * 0.34, r * 0.68);
      ctx.fill();
      break;
    }
    case 'clock': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.38, r * 0.18);
      ctx.stroke();
      break;
    }
    case 'roll': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, -0.3 * Math.PI, 1.3 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.45, -r * 0.7);
      ctx.lineTo(r * 0.78, -r * 0.42);
      ctx.lineTo(r * 0.38, -r * 0.24);
      ctx.stroke();
      break;
    }
    case 'vision': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.36, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, 0); ctx.lineTo(-r * 0.52, 0);
      ctx.moveTo(r * 0.52, 0); ctx.lineTo(r * 0.95, 0);
      ctx.moveTo(0, -r * 0.95); ctx.lineTo(0, -r * 0.52);
      ctx.moveTo(0, r * 0.52); ctx.lineTo(0, r * 0.95);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// =========================================================================
// Cached Architectural Floor Canvas (veined marble, brass inlay, velvet rugs)
// =========================================================================
let floorCache = null;
let floorCacheId = null;

export function invalidateFloorCache() {
  floorCache = null;
  floorCacheId = null;
}

function getFloorCanvas(L) {
  if (floorCache && floorCacheId === L.id) return floorCache;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const f = off.getContext('2d');
  const th = THEMES[L.theme] || THEMES.gallery;

  // Base marble checker tiles with subtle veining
  f.fillStyle = th.floorA;
  f.fillRect(0, HUD, W, H - HUD);
  const ts = 64;
  for (let gy = 0; gy < Math.ceil((H - HUD) / ts); gy++) {
    const y = HUD + gy * ts;
    for (let gx = 0; gx < Math.ceil(W / ts); gx++) {
      const x = gx * ts;
      if ((gx + gy) % 2 === 0) {
        f.fillStyle = th.floorB;
        f.fillRect(x, y, ts, ts);
      }
      // Deterministic diagonal marble vein
      const h = ((gx * 73 + gy * 151) ^ (gx * gy * 19)) & 255;
      if (h % 3 === 0) {
        f.strokeStyle = th.vein;
        f.lineWidth = 1.2;
        f.beginPath();
        f.moveTo(x + (h % 20), y + 4);
        f.bezierCurveTo(x + 22, y + 26, x + 42, y + 36, x + ts - (h % 14), y + ts - 4);
        f.stroke();
      }
    }
  }

  // Tile grout grid
  f.strokeStyle = th.grout;
  f.lineWidth = 1;
  for (let x = 0; x <= W; x += ts) {
    f.beginPath(); f.moveTo(x, HUD); f.lineTo(x, H); f.stroke();
  }
  for (let y = HUD; y <= H; y += ts) {
    f.beginPath(); f.moveTo(0, y); f.lineTo(W, y); f.stroke();
  }

  // Outer floor brass inlay border
  f.strokeStyle = 'rgba(212,175,55,0.22)';
  f.lineWidth = 1.5;
  f.strokeRect(62, 102, W - 124, H - 142);

  // Ornate velvet carpets (muffle footsteps!)
  for (const r of L.rugs) {
    const [rx, ry, rw, rh] = r;
    // Soft shadow under rug
    f.fillStyle = 'rgba(0,0,0,0.34)';
    rr(f, rx + 3, ry + 5, rw, rh, 8);
    f.fill();

    // Rich woven velvet gradient
    const rg = f.createLinearGradient(rx, ry, rx + rw, ry + rh);
    rg.addColorStop(0, th.rugFill);
    rg.addColorStop(0.5, '#661a2d' === th.rugFill ? th.rugFill : shadeHex(th.rugFill, 14));
    rg.addColorStop(1, shadeHex(th.rugFill, -12));
    f.fillStyle = rg;
    rr(f, rx, ry, rw, rh, 8);
    f.fill();

    // Subtle woven diamond lattice inside carpet
    f.save();
    rr(f, rx + 14, ry + 14, rw - 28, rh - 28, 4);
    f.clip();
    f.strokeStyle = 'rgba(255,220,145,0.06)';
    f.lineWidth = 1;
    for (let d = -rh; d < rw + rh; d += 26) {
      f.beginPath(); f.moveTo(rx + d, ry); f.lineTo(rx + d + rh, ry + rh); f.stroke();
      f.beginPath(); f.moveTo(rx + d + rh, ry); f.lineTo(rx + d, ry + rh); f.stroke();
    }
    f.restore();

    // Gold double filigree borders
    f.strokeStyle = th.rugBorder;
    f.globalAlpha = 0.68;
    f.lineWidth = 2;
    rr(f, rx + 7, ry + 7, rw - 14, rh - 14, 5);
    f.stroke();
    f.strokeStyle = th.rugInner;
    f.lineWidth = 1.2;
    rr(f, rx + 15, ry + 15, rw - 30, rh - 30, 3);
    f.stroke();
    f.globalAlpha = 1;

    // Gold corner rosettes
    const corners = [
      [rx + 15, ry + 15], [rx + rw - 15, ry + 15],
      [rx + 15, ry + rh - 15], [rx + rw - 15, ry + rh - 15],
    ];
    f.fillStyle = th.rugBorder;
    for (const [cx, cy] of corners) {
      f.beginPath();
      f.moveTo(cx, cy - 4.5); f.lineTo(cx + 4.5, cy);
      f.lineTo(cx, cy + 4.5); f.lineTo(cx - 4.5, cy);
      f.closePath(); f.fill();
    }

    // Subtle tassels on short edges
    f.strokeStyle = 'rgba(232,198,100,0.45)';
    f.lineWidth = 1.5;
    if (rw >= rh) {
      for (let ty = ry + 12; ty <= ry + rh - 12; ty += 10) {
        f.beginPath(); f.moveTo(rx - 5, ty); f.lineTo(rx, ty); f.stroke();
        f.beginPath(); f.moveTo(rx + rw, ty); f.lineTo(rx + rw + 5, ty); f.stroke();
      }
    } else {
      for (let tx = rx + 12; tx <= rx + rw - 12; tx += 10) {
        f.beginPath(); f.moveTo(tx, ry - 5); f.lineTo(tx, ry); f.stroke();
        f.beginPath(); f.moveTo(tx, ry + rh); f.lineTo(tx, ry + rh + 5); f.stroke();
      }
    }
  }

  // Skylight moonlight shafts on the floor
  for (const sk of (L.skylights || [])) {
    const [sx, sy, sw, sh] = sk;
    f.save();
    f.translate(sx, sy);
    f.transform(1, 0, -0.32, 1, 0, 0);
    const mg = f.createLinearGradient(0, 0, 0, sh);
    mg.addColorStop(0, th.moonTint);
    mg.addColorStop(1, 'rgba(140,185,255,0.01)');
    f.fillStyle = mg;
    rr(f, 0, 0, sw, sh, 6);
    f.fill();
    // Window mullion shadow bars
    f.strokeStyle = 'rgba(5,10,22,0.32)';
    f.lineWidth = 2.4;
    f.beginPath();
    f.moveTo(sw * 0.5, 0); f.lineTo(sw * 0.5, sh);
    f.moveTo(0, sh * 0.5); f.lineTo(sw, sh * 0.5);
    f.stroke();
    f.restore();
  }

  // Shadow alcoves (hiding spaces + body concealment zones)
  for (const s of L.shadows) {
    const [sx, sy, sw, sh] = s;
    const sg = f.createRadialGradient(sx + sw * 0.5, sy + sh * 0.5, 10, sx + sw * 0.5, sy + sh * 0.5, Math.max(sw, sh) * 0.72);
    sg.addColorStop(0, 'rgba(2,5,14,0.82)');
    sg.addColorStop(1, 'rgba(3,8,20,0.58)');
    f.fillStyle = sg;
    rr(f, sx, sy, sw, sh, 12);
    f.fill();
    f.strokeStyle = 'rgba(95,220,210,0.22)';
    f.setLineDash([6, 6]);
    f.lineWidth = 1.3;
    rr(f, sx + 3, sy + 3, sw - 6, sh - 6, 10);
    f.stroke();
    f.setLineDash([]);
    drawIcon(f, 'moon', sx + 22, sy + 18, 12, 'rgba(130,220,215,0.55)');
    drawText(f, 'SHADOW', sx + 34, sy + 18, 10, 'rgba(130,220,215,0.5)', 'left', '800');
  }

  floorCache = off;
  floorCacheId = L.id;
  return off;
}

function shadeHex(hex, delta) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + delta, 0, 255);
  const g = clamp(((n >> 8) & 255) + delta, 0, 255);
  const b = clamp((n & 255) + delta, 0, 255);
  return `rgb(${r},${g},${b})`;
}

// =========================================================================
// Main World Render Pipeline
// =========================================================================
export function drawWorld(ctx, G, t) {
  const L = G.levelData;
  const th = THEMES[L.theme] || THEMES.gallery;

  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.sin(t * 73) * 0.6 + (Math.cos(t * 119) * 0.4)) * G.shake,
                  (Math.cos(t * 89) * 0.6 + (Math.sin(t * 137) * 0.4)) * G.shake);
  }

  // 1. Pre-rendered marble floor, carpets, moonlight & shadow alcoves
  ctx.drawImage(getFloorCanvas(L), 0, 0);

  // 2. Floor security wiring conduits (show terminal -> laser/camera/light connections)
  drawConduits(ctx, G, t);

  // 3. Chandelier volumetric light pools + floating dust motes
  drawChandelierLights(ctx, G, t);

  // 4. Exit door, grapple anchors, display cases & loot pedestals
  drawExit(ctx, G, L, t);
  drawAnchors(ctx, G, L, t);
  drawDisplayCases(ctx, L, t);
  drawLoot(ctx, G, t);

  // 5. Thief's Vision tactical blueprint layer (patrol loops & link highlights)
  if (G.visionT > 0) drawThiefVision(ctx, G, t);

  // 6. Coin aim trajectory line (live gameplay only)
  if (G.screen === 'play' && G.coins > 0 && !G.shotMode) {
    drawCoinAim(ctx, G);
  }

  // 7. Razor-sharp vertex-raycast vision cones (clipped by walls AND smoke!)
  for (const c of G.cams) {
    if (!c.disabled) drawVisionCone(ctx, c.x, c.y, c.face, 266, 0.90, c.suspicion, true, L.walls, G.smokes);
  }
  for (const g of G.guards) {
    if (g.state !== 'down') {
      const spec = getGuardSpec(g);
      drawVisionCone(ctx, g.x, g.y, g.face, spec.visionRange, spec.visionFov, g.suspicion, false, L.walls, G.smokes);
    }
  }

  // 8. Laser tripwires (with breathing glow & pre-ignition telegraph flicker)
  drawLasers(ctx, G, t);

  // 9. Extruded architectural walls, miniature museum paintings & conservatory palms
  drawWallsAndProps(ctx, L, th);

  // 10. Security terminals & mounted cameras
  drawTerminals(ctx, G, t);
  for (const c of G.cams) drawCamera(ctx, c, t);

  // 11. Acoustic ripple rings & Last-Known-Position ghost
  drawPings(ctx, G);
  if (G.lkp) drawLkpGhost(ctx, G.lkp, t);

  // 12. Roll / grapple cloak afterimages
  drawAfterimages(ctx, G);

  // 13. Downed guards first, then standing guards, then thief
  for (const g of G.guards) if (g.state === 'down') drawGuard(ctx, g, t);
  for (const g of G.guards) if (g.state !== 'down') drawGuard(ctx, g, t);
  if (G.player) drawThief(ctx, G, t);

  // 14. Taut golden grapple cable
  drawGrappleLine(ctx, G, t);

  // 15. Takedown VFX sprite animations
  drawSpriteFx(ctx, G);

  // 16. Volumetric smoke clouds (rendered above cones & entities)
  drawSmokes(ctx, G, t);

  // 17. Flying coins, sparks, gold rain & floating callouts
  drawFlyingCoins(ctx, G);
  drawParticlesAndText(ctx, G);

  // 18. Context-sensitive [E] diegetic interaction prompt
  if (G.screen === 'play' && (!G.shotMode || G.showPromptInShot)) {
    const act = getContextAction(G);
    if (act) drawContextPrompt(ctx, act, t);
  }

  ctx.restore();

  // 19. Cinematic vignette, Thief's Vision rim, & chase/alarm edge pulse
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.52, H * 0.40, W * 0.5, H * 0.52, H * 0.96);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3,5,12,0.56)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, HUD, W, H - HUD);

  if (G.visionT > 0) {
    const va = clamp(G.visionT * 0.6, 0, 0.45);
    ctx.strokeStyle = `rgba(95,242,214,${va})`;
    ctx.lineWidth = 5;
    ctx.strokeRect(3, HUD + 3, W - 6, H - HUD - 6);
  }

  if (G.flash > 0) {
    ctx.fillStyle = `rgba(255,40,65,${G.flash * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }

  const anyChase = G.guards.some((g) => g.state === 'chase');
  if (anyChase && G.screen === 'play') {
    ctx.strokeStyle = `rgba(255,60,80,${0.48 + 0.34 * Math.sin(t * 8.5)})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, HUD + 3, W - 6, H - HUD - 6);
  }
}

function drawConduits(ctx, G, t) {
  for (const term of G.terminals) {
    if (!term.conduit || term.conduit.length < 2) continue;
    const active = !term.hacked;
    const col = term.targetType === 'lasers' ? '255,95,115'
      : term.targetType === 'cams' ? '95,220,255' : '255,215,106';

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(term.conduit[0][0], term.conduit[0][1]);
    for (let i = 1; i < term.conduit.length; i++) {
      ctx.lineTo(term.conduit[i][0], term.conduit[i][1]);
    }
    ctx.strokeStyle = active ? `rgba(${col},0.22)` : 'rgba(110,125,150,0.14)';
    ctx.lineWidth = G.visionT > 0 ? 5.5 : 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    if (active) {
      ctx.strokeStyle = `rgba(${col},${G.visionT > 0 ? 0.85 : 0.48})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([8, 14]);
      ctx.lineDashOffset = -t * 36;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

function drawChandelierLights(ctx, G, t) {
  for (const lt of G.lights) {
    if (!lt.on) {
      // Unlit chandelier fixture footprint
      ctx.fillStyle = 'rgba(120,140,175,0.15)';
      ctx.beginPath();
      ctx.arc(lt.x, lt.y, 4, 0, TAU);
      ctx.fill();
      continue;
    }
    const pulse = 1 + 0.025 * Math.sin(t * 2.2 + lt.x * 0.01);
    const rad = lt.r * pulse;
    const g = ctx.createRadialGradient(lt.x, lt.y, 6, lt.x, lt.y, rad);
    g.addColorStop(0, 'rgba(255,226,154,0.34)');
    g.addColorStop(0.55, 'rgba(255,208,118,0.14)');
    g.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lt.x, lt.y, rad, 0, TAU);
    ctx.fill();

    // Subtle exposure boundary ring
    ctx.strokeStyle = 'rgba(255,220,130,0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(lt.x, lt.y, lt.r * 0.74, 0, TAU);
    ctx.stroke();

    // Brass chandelier crystal sparkle & drifting dust motes
    ctx.fillStyle = 'rgba(255,244,210,0.85)';
    ctx.beginPath();
    ctx.arc(lt.x, lt.y, 2.8, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.4 + i * 1.57 + lt.x;
      const dr = lt.r * (0.22 + 0.14 * Math.sin(t * 0.9 + i * 2));
      ctx.fillStyle = 'rgba(255,235,175,0.45)';
      ctx.beginPath();
      ctx.arc(lt.x + Math.cos(a) * dr, lt.y + Math.sin(a * 1.2) * dr * 0.7, 1.4, 0, TAU);
      ctx.fill();
    }
  }
}

function drawVisionCone(ctx, x, y, face, range, fov, suspicion, isCam, walls, smokes) {
  const pts = computeVisionCone(x, y, face, range, fov, walls, smokes);
  if (pts.length < 2) return;

  const hot = suspicion > 0.66;
  const warm = suspicion > 0.30;
  const col = hot ? '255,58,74' : warm ? '255,152,54' : isCam ? '255,204,96' : '255,222,118';

  const grad = ctx.createRadialGradient(x, y, 8, x, y, range);
  grad.addColorStop(0, `rgba(${col},${hot ? 0.56 : isCam ? 0.40 : 0.48})`);
  grad.addColorStop(0.68, `rgba(${col},${hot ? 0.30 : 0.22})`);
  grad.addColorStop(1, `rgba(${col},0.02)`);

  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 0; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = `rgba(${col},${hot ? 0.80 : 0.55})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner bright flashlight core beam near source
  const core = ctx.createRadialGradient(x, y, 2, x, y, range * 0.42);
  core.addColorStop(0, `rgba(255,248,220,${hot ? 0.32 : 0.24})`);
  core.addColorStop(1, 'rgba(255,248,220,0)');
  ctx.fillStyle = core;
  ctx.fill();
}

function drawExit(ctx, G, L, t) {
  const [x, y] = L.exit;
  const open = !!(G.player && G.player.hasRelic);
  const pulse = 0.62 + 0.38 * Math.sin(t * 3.2);

  const g = ctx.createRadialGradient(x, y, 4, x, y, 84);
  g.addColorStop(0, open ? `rgba(61,255,176,${0.32 * pulse + 0.14})` : 'rgba(120,145,185,0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 84, 0, TAU);
  ctx.fill();

  ctx.fillStyle = open ? '#0e3c2b' : '#182235';
  rr(ctx, x - 26, y - 38, 52, 76, 6);
  ctx.fill();
  ctx.strokeStyle = open ? '#3dffb0' : '#586e94';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.2;
  rr(ctx, x - 18, y - 30, 36, 60, 4);
  ctx.stroke();

  if (!open) {
    drawIcon(ctx, 'lock', x, y, 18, '#a9c2e8');
  } else {
    // Glowing open exit arrow
    ctx.strokeStyle = '#9effd8';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + 9, y);
    ctx.moveTo(x + 2, y - 7); ctx.lineTo(x + 9, y); ctx.lineTo(x + 2, y + 7);
    ctx.stroke();
  }
  drawText(ctx, 'EXIT', x, y < 190 ? y + 52 : y - 50, 14, open ? '#3dffb0' : '#8fa5c8', 'center', '800');
}

function drawAnchors(ctx, G, L, t) {
  const best = G.player ? findBestAnchor(G) : null;
  for (const a of (L.anchors || [])) {
    const isTarget = best && best[0] === a[0] && best[1] === a[1];
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.4 + a[0] * 0.01);
    const rad = isTarget ? 40 : 28;
    const g = ctx.createRadialGradient(a[0], a[1], 2, a[0], a[1], rad);
    g.addColorStop(0, `rgba(255,215,106,${(isTarget ? 0.45 : 0.22) * pulse})`);
    g.addColorStop(1, 'rgba(255,215,106,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(a[0], a[1], rad, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = isTarget ? 'rgba(255,232,140,0.95)' : 'rgba(212,175,55,0.52)';
    ctx.lineWidth = isTarget ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.arc(a[0], a[1], isTarget ? 14 + Math.sin(t * 5) * 1.5 : 11, 0, TAU);
    ctx.stroke();

    drawIcon(ctx, 'anchor', a[0], a[1], isTarget ? 14 : 11, isTarget ? '#ffe9a3' : 'rgba(225,195,110,0.75)');
    if (isTarget && G.screen === 'play' && !G.shotMode) {
      drawText(ctx, 'F', a[0], a[1] + 24, 11, '#ffe9a3', 'center', '900');
    }
  }
}

function drawDisplayCases(ctx, L, t) {
  for (const c of (L.cases || [])) {
    const [cx, cy] = c;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    rr(ctx, cx - 22, cy - 16, 48, 36, 4);
    ctx.fill();
    ctx.fillStyle = '#1b263d';
    rr(ctx, cx - 24, cy - 18, 48, 36, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.65)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Glass sheen & small museum artifact silhouette inside
    ctx.fillStyle = 'rgba(130,210,255,0.12)';
    rr(ctx, cx - 19, cy - 13, 38, 26, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(215,240,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 9); ctx.lineTo(cx - 2, cy - 9);
    ctx.moveTo(cx - 6, cy + 9); ctx.lineTo(cx + 4, cy - 6);
    ctx.stroke();
    // Tiny golden artifact glint
    ctx.fillStyle = `rgba(255,215,106,${0.65 + 0.25 * Math.sin(t * 2 + cx)})`;
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 4, 0, TAU);
    ctx.fill();
  }
}

function drawLoot(ctx, G, t) {
  for (const l of G.loot) {
    if (l.got) continue;
    const bob = Math.sin(t * 2.6 + l.ph) * 2.8;
    if (l.kind === 'gem') {
      const g = ctx.createRadialGradient(l.x, l.y + bob, 2, l.x, l.y + bob, 28);
      g.addColorStop(0, 'rgba(95,245,210,0.45)');
      g.addColorStop(1, 'rgba(95,245,210,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y + bob, 28, 0, TAU);
      ctx.fill();
      if (!drawSpriteCentered(ctx, ASSETS.gem, l.x, l.y + bob, 32, Math.sin(t * 2 + l.ph) * 0.14)) {
        drawIcon(ctx, 'gem', l.x, l.y + bob, 22, '#3dffb0');
      }
    } else {
      // Ornate marble & brass pedestal
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      rr(ctx, l.x - 32, l.y + 10, 68, 26, 5);
      ctx.fill();
      ctx.fillStyle = '#222f4a';
      rr(ctx, l.x - 30, l.y + 8, 60, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#33466e';
      rr(ctx, l.x - 36, l.y + 1, 72, 12, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,196,88,0.8)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Golden spotlight halo & gentle glory rays
      const halo = ctx.createRadialGradient(l.x, l.y - 16 + bob, 6, l.x, l.y - 16 + bob, 110);
      halo.addColorStop(0, `rgba(255,218,110,${0.46 + 0.16 * Math.sin(t * 3.1)})`);
      halo.addColorStop(1, 'rgba(255,218,110,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y - 16 + bob, 110, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(l.x, l.y - 16 + bob);
      ctx.rotate(t * 0.28 + l.ph);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        const rg = ctx.createLinearGradient(0, 0, 92, 0);
        rg.addColorStop(0, 'rgba(255,218,110,0.28)');
        rg.addColorStop(1, 'rgba(255,218,110,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(14, -6); ctx.lineTo(92, 0); ctx.lineTo(14, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      if (l.kind === 'crown') {
        if (!drawSpriteCentered(ctx, ASSETS.crown, l.x, l.y - 20 + bob, 94, Math.sin(t * 1.6) * 0.03)) {
          drawIcon(ctx, 'crown', l.x, l.y - 16 + bob, 44, '#ffd76a');
        }
      } else {
        if (!drawSpriteCentered(ctx, ASSETS.gem, l.x, l.y - 16 + bob, 54, Math.sin(t * 1.6) * 0.06)) {
          drawIcon(ctx, 'gem', l.x, l.y - 16 + bob, 36, '#ffd76a');
        }
      }

      // Orbiting sparkles
      for (let i = 0; i < 6; i++) {
        const a = t * 1.6 + i * 1.05 + l.ph;
        ctx.fillStyle = 'rgba(255,244,205,0.9)';
        ctx.beginPath();
        ctx.arc(l.x + Math.cos(a) * 46, l.y - 16 + Math.sin(a * 1.3) * 28, 1.9, 0, TAU);
        ctx.fill();
      }
      drawText(ctx, G.levelData.relicName || 'THE RELIC', l.x, l.y + 46, 12, '#ffe599', 'center', '800');
    }
  }
}

function drawLasers(ctx, G, t) {
  for (const l of G.lasers) {
    // Wall emitter housings
    for (const [ex, ey] of [[l.x1, l.y1], [l.x2, l.y2]]) {
      ctx.fillStyle = '#25324f';
      rr(ctx, ex - 7, ey - 7, 14, 14, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,205,240,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = l.disabled ? '#43556e' : l.on ? '#ff4757' : l.warn ? '#ffb03a' : '#7a3f4a';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.4, 0, TAU);
      ctx.fill();
    }

    if (l.disabled) continue;

    if (l.on) {
      const flick = 0.78 + 0.22 * Math.sin(t * 38 + l.ph * 7);
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(255,48,74,${0.28 * flick})`;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,86,105,${flick})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,235,240,0.95)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    } else if (l.warn) {
      // Fair pre-ignition warning pulse
      const blink = 0.45 + 0.45 * Math.sin(t * 32);
      ctx.strokeStyle = `rgba(255,176,58,${blink})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = 'rgba(255,120,135,0.16)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 10]);
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawWallsAndProps(ctx, L, th) {
  // Architectural walls with drop shadows & beveled brass top molding
  for (const w of L.walls) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    rr(ctx, w[0] + 4, w[1] + 7, w[2], w[3], 3);
    ctx.fill();

    const g = ctx.createLinearGradient(w[0], w[1], w[0], w[1] + w[3]);
    g.addColorStop(0, th.wallTop);
    g.addColorStop(0.4, th.wallMid);
    g.addColorStop(1, th.wallBot);
    ctx.fillStyle = g;
    rr(ctx, w[0], w[1], w[2], w[3], 3);
    ctx.fill();

    ctx.fillStyle = th.wallTrim;
    ctx.globalAlpha = 0.82;
    if (w[2] >= w[3]) ctx.fillRect(w[0] + 1, w[1], w[2] - 2, 2.8);
    else ctx.fillRect(w[0], w[1] + 1, 2.8, w[3] - 2);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = 'rgba(175,205,255,0.22)';
    ctx.lineWidth = 1;
    rr(ctx, w[0], w[1], w[2], w[3], 3);
    ctx.stroke();
  }

  // Ornate miniature museum paintings (5 distinct compositions)
  for (const pt of (L.paintings || [])) {
    const [px, py, style] = pt;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    rr(ctx, px - 33, py - 5, 68, 44, 3);
    ctx.fill();
    // Mitered gold frame
    const fg = ctx.createLinearGradient(px - 34, py - 8, px + 34, py + 36);
    fg.addColorStop(0, '#ebd071');
    fg.addColorStop(0.5, '#b88b26');
    fg.addColorStop(1, '#e0bf58');
    ctx.fillStyle = fg;
    rr(ctx, px - 34, py - 8, 68, 44, 3);
    ctx.fill();
    // Canvas interior
    const bx = px - 28, by = py - 2, bw = 56, bh = 32;
    const skies = ['#1c2f54', '#5c2038', '#20453c', '#3c2552', '#4c341d'];
    ctx.fillStyle = skies[(style || 0) % skies.length];
    ctx.fillRect(bx, by, bw, bh);
    // Miniature artwork motifs
    ctx.save();
    ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
    if (style % 3 === 0) {
      ctx.fillStyle = '#ffe5a3';
      ctx.beginPath(); ctx.arc(px + 13, py + 8, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(12,18,32,0.72)';
      ctx.beginPath();
      ctx.moveTo(bx, by + bh); ctx.lineTo(px - 8, py + 11);
      ctx.lineTo(px + 8, py + 23); ctx.lineTo(px + 20, py + 14);
      ctx.lineTo(bx + bw, by + bh); ctx.closePath(); ctx.fill();
    } else if (style % 3 === 1) {
      ctx.fillStyle = '#f2b84b';
      ctx.beginPath(); ctx.arc(px, py + 16, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(20,14,28,0.68)';
      ctx.fillRect(bx, py + 20, bw, 14);
    } else {
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px - 6, py + 14, 9, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#5ff2d6';
      ctx.fillRect(px + 6, py + 5, 14, 18);
    }
    ctx.restore();
  }

  // Potted botanical conservatory palms
  for (const pt of (L.plants || [])) {
    const [px, py] = pt;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(px, py + 14, 17, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#684024';
    rr(ctx, px - 10, py + 4, 20, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 0.85 + i * 0.42;
      ctx.strokeStyle = i % 2 ? '#2b8252' : '#40b878';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py + 5);
      ctx.quadraticCurveTo(px + Math.cos(a) * 14, py + 5 + Math.sin(a) * 14,
                           px + Math.cos(a) * 24, py + 7 + Math.sin(a) * 22);
      ctx.stroke();
    }
  }
}

function drawTerminals(ctx, G, t) {
  for (const term of G.terminals) {
    const active = !term.hacked;
    const pulse = 0.65 + 0.35 * Math.sin(t * 4.5 + term.x);
    if (active) {
      const g = ctx.createRadialGradient(term.x, term.y, 2, term.x, term.y, 32);
      g.addColorStop(0, `rgba(95,242,214,${0.32 * pulse})`);
      g.addColorStop(1, 'rgba(95,242,214,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(term.x, term.y, 32, 0, TAU); ctx.fill();
    }

    ctx.fillStyle = active ? '#15283d' : '#1b2029';
    rr(ctx, term.x - 14, term.y - 12, 28, 24, 4);
    ctx.fill();
    ctx.strokeStyle = active ? '#5ff2d6' : '#58677a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawIcon(ctx, 'bolt', term.x, term.y, 13, active ? '#5ff2d6' : '#58677a');
    drawText(ctx, active ? 'BREAKER' : 'OFFLINE', term.x, term.y + 21, 9,
      active ? 'rgba(130,245,225,0.85)' : 'rgba(140,155,175,0.55)', 'center', '800');
  }
}

function drawCamera(ctx, c, t) {
  ctx.fillStyle = '#24314f';
  rr(ctx, c.x - 13, c.y - 13, 26, 26, 5);
  ctx.fill();
  ctx.strokeStyle = c.disabled ? '#56647a' : '#85a9de';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const lx = c.x + Math.cos(c.face) * 8;
  const ly = c.y + Math.sin(c.face) * 8;
  ctx.fillStyle = '#0e1628';
  ctx.beginPath(); ctx.arc(lx, ly, 6.5, 0, TAU); ctx.fill();

  if (!c.disabled) {
    ctx.fillStyle = c.suspicion > 0.3 ? '#ff4757' : '#ff7b8a';
    ctx.globalAlpha = Math.sin(t * 4.6) > 0 ? 1 : 0.35;
    ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawText(ctx, c.disabled ? 'OFF' : 'CAM', c.x, c.y - 22, 9,
    c.disabled ? 'rgba(140,155,175,0.55)' : 'rgba(175,205,245,0.85)', 'center', '800');
}

function drawThiefVision(ctx, G, t) {
  const alpha = clamp(Math.min(G.visionT, 0.9), 0, 0.85);
  ctx.save();
  ctx.globalAlpha = alpha;
  // Subtle blueprint tint
  ctx.fillStyle = 'rgba(12,48,64,0.22)';
  ctx.fillRect(0, HUD, W, H - HUD);

  // Guard patrol loops & current A* navigation paths
  for (const g of G.guards) {
    if (g.state === 'down') continue;
    ctx.strokeStyle = g.role === 'captain' ? 'rgba(255,120,140,0.68)' : 'rgba(95,242,214,0.58)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -t * 28;
    ctx.beginPath();
    g.path.forEach((wp, i) => {
      if (i === 0) ctx.moveTo(wp[0], wp[1]);
      else ctx.lineTo(wp[0], wp[1]);
    });
    if (g.path.length > 2) ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    for (const wp of g.path) {
      ctx.fillStyle = 'rgba(95,242,214,0.8)';
      ctx.beginPath(); ctx.arc(wp[0], wp[1], 3.5, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCoinAim(ctx, G) {
  const p = G.player;
  const d = dist(p.x, p.y, G.mouse.x, G.mouse.y);
  if (d < 42 || d > 430) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,233,163,0.42)';
  ctx.setLineDash([4, 7]);
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(G.mouse.x, G.mouse.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255,220,120,0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 10, 0, TAU); ctx.stroke();
  // Subtle earshot preview ring
  ctx.strokeStyle = 'rgba(255,220,120,0.14)';
  ctx.setLineDash([5, 8]);
  ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 110, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  drawIcon(ctx, 'coin', G.mouse.x, G.mouse.y - 18, 12, '#ffe9a3');
  ctx.restore();
}

// =========================================================================
// Articulated 360° Top-Down Characters (Thief + Museum Guards / Captains)
// =========================================================================
function drawThiefBody(ctx, x, y, face, opts) {
  const { sneak = false, rollSpin = 0, walk = 0, hidden = false, invuln = false, alpha = 1, dragging = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.rotate(rollSpin ? face + rollSpin : face);

  const sc = sneak ? 0.90 : 1.0;
  ctx.scale(sc, sc);

  // Flowing cloak tail behind the thief
  const sway = Math.sin(walk * 1.4) * 3.5;
  ctx.fillStyle = hidden ? '#0b3536' : '#122238';
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.quadraticCurveTo(-18, -10 + sway * 0.5, -23, -3 + sway);
  ctx.quadraticCurveTo(-19, 6 + sway * 0.6, -22, 8 + sway * 0.4);
  ctx.quadraticCurveTo(-14, 12, -4, 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hidden || invuln ? '#5ff2d6' : '#d4af37';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Crimson-gold silk scarf accent
  ctx.fillStyle = '#a8223a';
  ctx.beginPath();
  ctx.moveTo(-3, -6);
  ctx.quadraticCurveTo(-14, -2 + sway * 0.8, -19, 3 + sway);
  ctx.lineTo(-14, 6 + sway * 0.7);
  ctx.quadraticCurveTo(-8, 3, -2, 5);
  ctx.closePath();
  ctx.fill();

  // Articulated shoulders & arms
  const swing = Math.sin(walk) * 3.2;
  ctx.fillStyle = '#18334a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 14, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = hidden ? 'rgba(95,242,214,0.8)' : 'rgba(212,175,55,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Hands (extended backward when dragging a body, tucked/ready otherwise)
  ctx.fillStyle = '#1c2430';
  if (dragging) {
    ctx.beginPath(); ctx.arc(-11, -8, 3.6, 0, TAU); ctx.arc(-11, 8, 3.6, 0, TAU); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(7 + swing * 0.4, -10, 3.4, 0, TAU);
    ctx.arc(7 - swing * 0.4, 10, 3.4, 0, TAU);
    ctx.fill();
  }

  // Hooded head pointing forward along `face`
  const hg = ctx.createRadialGradient(2, -2, 1, 0, 0, 11);
  hg.addColorStop(0, hidden ? '#1d6664' : '#254c6b');
  hg.addColorStop(1, '#0c1829');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.quadraticCurveTo(7, -9.5, -5, -8.5);
  ctx.quadraticCurveTo(-12, 0, -5, 8.5);
  ctx.quadraticCurveTo(7, 9.5, 11, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = hidden ? '#5ff2d6' : '#e6c25a';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Dark cowl opening & sharp glowing eyes
  ctx.fillStyle = '#070b14';
  ctx.beginPath();
  ctx.ellipse(6.2, 0, 3.6, 5.2, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = hidden || invuln ? '#5ff2d6' : '#ffe38a';
  ctx.beginPath();
  ctx.arc(7.4, -2.2, 1.35, 0, TAU);
  ctx.arc(7.4, 2.2, 1.35, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawThief(ctx, G, t) {
  const p = G.player;
  const hidden = p.inShadow || p.inSmoke || p.vis < 0.52;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 11, 15, 7, 0, 0, TAU);
  ctx.fill();

  // Diegetic Light-Gem stealth ring around thief
  const ringCol = hidden ? 'rgba(95,242,214,0.82)'
    : p.inLight ? 'rgba(255,190,72,0.88)' : 'rgba(180,210,245,0.42)';
  ctx.strokeStyle = ringCol;
  ctx.lineWidth = hidden || p.inLight ? 2.1 : 1.5;
  ctx.setLineDash([5, 5]);
  ctx.lineDashOffset = -t * 20;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 21, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);

  // Roll / grapple invulnerability aura
  if (p.invulnT > 0) {
    ctx.strokeStyle = `rgba(95,242,214,${0.55 + 0.4 * Math.sin(t * 20)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, TAU); ctx.stroke();
  }

  const rollSpin = p.rollT > 0 ? ((0.32 - p.rollT) / 0.32) * TAU : 0;
  drawThiefBody(ctx, p.x, p.y, p.face, {
    sneak: p.sneak,
    rollSpin,
    walk: p.walkCycle || t * 2,
    hidden,
    invuln: p.invulnT > 0,
    dragging: !!p.dragging,
  });

  // Carrying relic indicator crest
  if (p.hasRelic) {
    const ry = p.y - 28 + Math.sin(t * 4) * 2;
    drawIcon(ctx, 'crown', p.x, ry, 14, '#ffd76a');
  }
}

function drawGuard(ctx, g, t) {
  const spec = getGuardSpec(g);

  if (g.state === 'down') {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.globalAlpha = g.hidden ? 0.52 : 0.94;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(0, 8, 22, 9, 0.25, 0, TAU); ctx.fill();
    ctx.rotate(g.face + 0.55);
    // Slumped coat & cap
    ctx.fillStyle = spec.coat;
    rr(ctx, -18, -10, 32, 20, 8);
    ctx.fill();
    ctx.strokeStyle = g.hidden ? 'rgba(95,242,214,0.55)' : 'rgba(212,175,55,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = spec.cap;
    ctx.beginPath(); ctx.arc(11, 0, 7.5, 0, TAU); ctx.fill();
    ctx.restore();

    // Subtle sleep particles or concealed badge
    if (g.hidden) {
      drawText(ctx, 'HIDDEN', g.x, g.y - 22, 10, 'rgba(95,242,214,0.82)', 'center', '800');
    } else {
      const zb = Math.sin(t * 2.4 + g.scanPh) * 2.5;
      drawText(ctx, 'zZ', g.x + 18, g.y - 16 + zb, 12, '#a9c2e8', 'center', '800');
    }
    return;
  }

  const alert = g.state === 'chase';
  const swing = Math.sin(g.walkCycle || 0) * 3.4;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 12, 16, 7, 0, 0, TAU); ctx.fill();

  if (alert) {
    ctx.strokeStyle = `rgba(255,68,85,${0.55 + 0.35 * Math.sin(t * 9)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(g.x, g.y, 24, 0, TAU); ctx.stroke();
  }

  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.face);

  // Broad uniform shoulders + brass epaulettes
  ctx.fillStyle = spec.coat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 16, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = spec.trim;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Gold epaulettes on shoulders
  ctx.fillStyle = spec.trim;
  rr(ctx, -4, -15.5, 8, 4, 1.5); ctx.fill();
  rr(ctx, -4, 11.5, 8, 4, 1.5); ctx.fill();

  // Left arm swinging + right arm holding brass flashlight pointing forward
  ctx.fillStyle = '#182438';
  ctx.beginPath(); ctx.arc(4 - swing * 0.4, -13, 3.8, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(10, 11, 3.8, 0, TAU); ctx.fill();

  // Brass flashlight barrel & glowing lens
  ctx.fillStyle = '#333d4f';
  rr(ctx, 9, 8.5, 11, 5, 1.5); ctx.fill();
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath(); ctx.arc(20, 11, 2.8, 0, TAU); ctx.fill();

  // Peaked officer cap / Captain crested helm
  ctx.fillStyle = spec.cap;
  ctx.beginPath(); ctx.arc(1, 0, 9.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = spec.trim;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Cap visor pointing forward
  ctx.fillStyle = '#090e18';
  ctx.beginPath();
  ctx.arc(5, 0, 7.6, -0.58 * Math.PI, 0.58 * Math.PI);
  ctx.fill();
  // Gold crest badge on cap
  ctx.fillStyle = spec.trim;
  ctx.beginPath(); ctx.arc(6.5, 0, g.role === 'captain' ? 2.6 : 1.9, 0, TAU); ctx.fill();

  ctx.restore();

  // Radio wave indicator when Captain calls backup
  if (g.radioFxT > 0) {
    ctx.strokeStyle = `rgba(255,107,123,${g.radioFxT})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 18 + (1 - g.radioFxT) * 24, 0, TAU);
    ctx.stroke();
  }

  // Clean suspicion gauge arc
  if (g.suspicion > 0.03) {
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 26, 10, Math.PI * 0.85, Math.PI * 2.15);
    ctx.stroke();
    ctx.strokeStyle = g.suspicion > 0.66 ? '#ff4757' : g.suspicion > 0.30 ? '#ff9f43' : '#ffd76a';
    ctx.beginPath();
    ctx.arc(g.x, g.y - 26, 10, Math.PI * 0.85, Math.PI * 0.85 + Math.PI * 1.3 * clamp(g.suspicion, 0, 1));
    ctx.stroke();
  }

  // Crisp Art-Deco alert state badge (? / … / !)
  const investigating = g.state === 'investigate' || g.state === 'search';
  if (alert || g.suspicion > 0.34 || investigating) {
    const bob = Math.sin(t * 7) * 2.2;
    const by = g.y - 46 + bob;
    ctx.fillStyle = alert ? '#e8384f' : investigating ? '#7058f5' : '#e89928';
    ctx.beginPath(); ctx.arc(g.x, by, 12.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff8e6';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawText(ctx, alert ? '!' : investigating ? '…' : '?', g.x, by + 0.5, 16, '#fff', 'center', '900');
  }
}

function drawLkpGhost(ctx, lkp, t) {
  const pulse = 0.45 + 0.3 * Math.sin(t * 6);
  ctx.save();
  ctx.strokeStyle = `rgba(255,95,115,${pulse})`;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.arc(lkp.x, lkp.y, 18, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  drawThiefBody(ctx, lkp.x, lkp.y, lkp.face, { alpha: 0.28, hidden: true });
  drawText(ctx, 'LAST SEEN', lkp.x, lkp.y + 26, 9, `rgba(255,130,145,${pulse + 0.2})`, 'center', '800');
  ctx.restore();
}

function drawAfterimages(ctx, G) {
  for (const gh of G.ghosts) {
    const a = 0.48 * (1 - gh.t / gh.life);
    ctx.strokeStyle = `rgba(95,242,214,${a * 0.85})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(gh.x, gh.y, 18, 0, TAU); ctx.stroke();
    drawThiefBody(ctx, gh.x, gh.y, gh.face, { alpha: a, hidden: true, invuln: true });
  }
}

function drawGrappleLine(ctx, G, t) {
  const gl = G.grappleLine;
  if (!gl) return;
  const a = clamp(1 - gl.t / gl.dur, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(255,215,106,0.34)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gl.x1, gl.y1); ctx.lineTo(gl.x2, gl.y2); ctx.stroke();
  ctx.strokeStyle = '#ffe9a3';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([9, 6]);
  ctx.lineDashOffset = -t * 260;
  ctx.beginPath(); ctx.moveTo(gl.x1, gl.y1); ctx.lineTo(gl.x2, gl.y2); ctx.stroke();
  ctx.setLineDash([]);
  drawIcon(ctx, 'anchor', gl.x2, gl.y2, 18, '#ffd76a');
  ctx.restore();
}

function drawSpriteFx(ctx, G) {
  for (const f of G.fx) {
    const img = f.kind === 'slash' ? ASSETS.slash : ASSETS.burst;
    const frames = f.kind === 'slash' ? 12 : 10;
    if (!img.complete || !img.naturalWidth) continue;
    const fi = clamp(Math.floor((f.t / f.dur) * frames), 0, frames - 1);
    const sz = 96 * f.scale;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.globalAlpha = 0.92;
    ctx.drawImage(img, fi * 96, 0, 96, 96, -sz * 0.5, -sz * 0.5, sz, sz);
    ctx.restore();
  }
}

function drawSmokes(ctx, G, t) {
  for (const sm of G.smokes) {
    const fade = clamp(Math.min(sm.t * 2.4, (sm.dur - sm.t) * 1.3), 0, 1);
    for (let i = 0; i < 14; i++) {
      const a = sm.seed + i * 2.399;
      const rr2 = sm.r * (0.24 + 0.58 * (((i * 37) % 10) / 10));
      const px2 = sm.x + Math.cos(a + t * 0.25) * rr2 * 0.72;
      const py2 = sm.y + Math.sin(a + t * 0.25) * rr2 * 0.58;
      const pr = sm.r * (0.34 + 0.1 * (((i * 53) % 7) / 7));
      const sg = ctx.createRadialGradient(px2, py2, 2, px2, py2, pr);
      sg.addColorStop(0, `rgba(215,228,246,${0.54 * fade})`);
      sg.addColorStop(0.62, `rgba(148,168,200,${0.34 * fade})`);
      sg.addColorStop(1, 'rgba(120,140,175,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(px2, py2, pr, 0, TAU); ctx.fill();
    }
  }
}

function drawPings(ctx, G) {
  for (const pg of G.pings) {
    const a = clamp(1 - pg.r / pg.max, 0, 1);
    const col = pg.kind === 'coin' ? `rgba(255,224,132,${0.82 * a})`
      : pg.kind === 'alarm' ? `rgba(255,75,95,${0.80 * a})`
      : pg.kind === 'vision' || pg.kind === 'hack' ? `rgba(95,242,214,${0.72 * a})`
      : pg.kind === 'smoke' ? `rgba(205,220,242,${0.65 * a})`
      : `rgba(175,205,245,${0.36 * a})`;
    ctx.strokeStyle = col;
    ctx.lineWidth = pg.kind === 'coin' || pg.kind === 'alarm' ? 2.6 : 1.8;
    ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, TAU); ctx.stroke();
  }
}

function drawFlyingCoins(ctx, G) {
  for (const c of G.coinsFlying) {
    const hgt = Math.sin(Math.min(1, c.t) * Math.PI) * 44;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 4, 7, 3, 0, 0, TAU); ctx.fill();
    if (c.kind === 'decoy') {
      const dg = ctx.createRadialGradient(c.x, c.y - hgt, 2, c.x, c.y - hgt, 30);
      dg.addColorStop(0, 'rgba(255,215,106,0.75)');
      dg.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(c.x, c.y - hgt, 30, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#f4c542';
    ctx.beginPath(); ctx.arc(c.x, c.y - hgt, c.kind === 'decoy' ? 8.5 : 6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#946e12';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function drawParticlesAndText(ctx, G) {
  for (const pt of G.particles) {
    ctx.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, TAU); ctx.fill();
    if (pt.coin) {
      ctx.strokeStyle = 'rgba(154,116,20,0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (const ft of G.texts) {
    ctx.globalAlpha = clamp((ft.dur - ft.t) * 1.4, 0, 1);
    drawText(ctx, ft.txt, ft.x, ft.y, 15, ft.color, 'center', '900');
  }
  ctx.globalAlpha = 1;
}

function drawContextPrompt(ctx, act, t) {
  const bob = Math.sin(t * 6) * 2;
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(act.label).width + 30;
  const px = clamp(act.x, tw * 0.5 + 18, W - tw * 0.5 - 18);
  const py = Math.max(HUD + 26, act.y - 62 + bob);

  ctx.fillStyle = 'rgba(7,11,22,0.92)';
  rr(ctx, px - tw * 0.5, py - 14, tw, 28, 14);
  ctx.fill();
  ctx.strokeStyle = act.accent;
  ctx.lineWidth = 1.7;
  ctx.stroke();
  drawText(ctx, act.label, px, py + 0.5, 13, act.accent, 'center', '800');
}

function drawSpriteCentered(ctx, img, x, y, w, rot = 0, alpha = 1) {
  if (!img || !img.complete || !img.naturalWidth) return false;
  const h = (w * img.naturalHeight) / img.naturalWidth;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, -w * 0.5, -h * 0.5, w, h);
  ctx.restore();
  return true;
}
