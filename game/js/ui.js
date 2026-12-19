// Sleek Art-Deco museum HUD (Light Gem, gadget slots, suspicion meter)
// and full screen overlays (Title, Wing Briefing, Pause, Caught, Victory).

import { W, H, HUD, TAU, TIMING } from './constants.js';
import { clamp } from './math.js';
import { rr, drawText, drawIcon, drawWorld } from './render.js';

export function fmtTime(s) {
  const m = Math.floor(s / 60);
  const ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

export function drawHUD(ctx, G, t) {
  // Top gilded Art-Deco bar
  const bg = ctx.createLinearGradient(0, 0, 0, HUD);
  bg.addColorStop(0, 'rgba(8,12,24,0.96)');
  bg.addColorStop(1, 'rgba(6,10,19,0.92)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = 'rgba(218,180,68,0.82)';
  ctx.fillRect(0, HUD - 2, W, 2);

  const L = G.levelData;
  const p = G.player;

  // Left: Brand + current wing name + Light Gem status
  drawText(ctx, 'GILDED GHOST', 20, 20, 16, '#ffd76a', 'left', '900', 'Georgia, serif');
  drawText(ctx, L.name, 20, 42, 12, '#a9c2e8', 'left', '700');

  // Light Gem stealth state pill
  if (p) {
    const hidden = p.inShadow || p.inSmoke || p.vis < 0.52;
    const exposed = p.inLight && !hidden;
    const lgCol = hidden ? '#5ff2d6' : exposed ? '#ffb03a' : '#a9c2e8';
    const lgLabel = p.inSmoke ? 'SMOKE' : p.inShadow ? 'SHADOW' : exposed ? 'LIT' : p.onCarpet ? 'CARPET' : 'DIM';
    ctx.fillStyle = 'rgba(14,22,40,0.92)';
    rr(ctx, 258, 15, 114, 30, 15);
    ctx.fill();
    ctx.strokeStyle = lgCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawIcon(ctx, hidden ? 'moon' : 'eye', 278, 30, 13, lgCol);
    drawText(ctx, lgLabel, 294, 30.5, 11, lgCol, 'left', '800');
  }

  // Center: Objective + Detection Gauge
  const obj = !p ? '' : p.hasRelic ? 'REACH THE EXIT' : `STEAL ${L.relicName}`;
  drawIcon(ctx, p && p.hasRelic ? 'crown' : 'gem', W * 0.5 - 122, 19, 13, p && p.hasRelic ? '#3dffb0' : '#ffe494');
  drawText(ctx, obj, W * 0.5 + 4, 19, 14, p && p.hasRelic ? '#3dffb0' : '#ffe9a3', 'center', '900');

  const bx = W * 0.5 - 108, by = 41, bw = 186;
  drawIcon(ctx, 'eye', bx - 16, by, 14, G.detection > 0.66 ? '#ff4757' : '#dfeaff');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, bx, by - 5.5, bw, 11, 5.5);
  ctx.fill();
  const detCol = G.detection > 0.66 ? '#ff4757' : G.detection > 0.30 ? '#ff9f43' : '#5ff2d6';
  if (G.detection > 0.01) {
    ctx.fillStyle = detCol;
    rr(ctx, bx, by - 5.5, bw * clamp(G.detection, 0, 1), 11, 5.5);
    ctx.fill();
  }
  const detWord = G.detection > 0.66 ? 'DANGER' : G.detection > 0.30 ? 'ALERT' : 'UNSEEN';
  drawText(ctx, detWord, bx + bw + 12, by + 0.5, 11, detCol, 'left', '800');

  // Right: Tactile Gadget Slots + Loot + Timer
  const slots = [
    { key: 'SPC', icon: 'roll', cd: p ? p.rollCd / TIMING.ROLL_CD : 0, count: null, col: '#5ff2d6' },
    { key: 'F', icon: 'anchor', cd: p ? p.grappleCd / TIMING.GRAPPLE_CD : 0, count: null, col: '#ffd76a' },
    { key: 'Q', icon: 'smoke', cd: 0, count: G.smokeBombs, col: '#cfe0ff' },
    { key: 'R', icon: 'coin', cd: 0, count: G.coins, col: '#f4c542' },
    { key: 'V', icon: 'vision', cd: G.visionCd / TIMING.VISION_CD, count: null, col: '#7ef0d4' },
  ];
  let sx = W - 450;
  for (const sl of slots) {
    const ready = sl.cd <= 0.01 && (sl.count === null || sl.count > 0);
    ctx.fillStyle = ready ? 'rgba(18,28,50,0.92)' : 'rgba(12,16,28,0.72)';
    rr(ctx, sx, 11, 46, 38, 7);
    ctx.fill();
    ctx.strokeStyle = ready ? sl.col : 'rgba(120,140,175,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cooldown sweep fill
    if (sl.cd > 0.01) {
      const ch = 36 * clamp(sl.cd, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      rr(ctx, sx + 1, 12 + (36 - ch), 44, ch, 5);
      ctx.fill();
    }

    drawIcon(ctx, sl.icon, sx + 16, 25, 13, ready ? sl.col : '#5e6f8c');
    if (sl.count !== null) {
      drawText(ctx, `×${sl.count}`, sx + 34, 26, 11, ready ? '#fff4d4' : '#5e6f8c', 'center', '800');
    }
    drawText(ctx, sl.key, sx + 23, 42, 9, 'rgba(175,200,235,0.8)', 'center', '800');
    sx += 52;
  }

  // Loot count + clock
  drawIcon(ctx, 'gem', W - 168, 22, 13, '#5ff2d6');
  drawText(ctx, `${G.lootGot}/${G.lootTotal}`, W - 154, 22.5, 14, '#dfeaff', 'left', '800');
  drawIcon(ctx, 'clock', W - 82, 22, 13, '#ffd76a');
  drawText(ctx, fmtTime(G.totalTime), W - 68, 22.5, 14, '#ffe9a3', 'left', '800');
  drawText(ctx, 'E interact · SHIFT sneak · P pause', W - 20, 44, 10.5, 'rgba(165,190,225,0.75)', 'right', '600');

  // Chain takedown pill (positioned cleanly below right HUD, clear of center camera)
  if (G.combo >= 2 && G.comboT > 0) {
    const cx = W - 266;
    ctx.fillStyle = 'rgba(38,16,6,0.92)';
    rr(ctx, cx, HUD + 14, 212, 32, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawIcon(ctx, 'dagger', cx + 26, HUD + 30, 14, '#ffd76a');
    drawText(ctx, `CHAIN ×${G.combo}  ·  ${G.comboT.toFixed(1)}s`, cx + 114, HUD + 30.5, 14, '#ffb03a', 'center', '900');
  }

  // Toast notification
  if (G.msgT > 0 && G.msg) {
    const ty = HUD + 14;
    ctx.save();
    ctx.globalAlpha = clamp(G.msgT, 0, 1);
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(G.msg).width + 38;
    ctx.fillStyle = 'rgba(8,12,24,0.90)';
    rr(ctx, W * 0.5 - tw * 0.5, ty, tw, 32, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(218,180,68,0.68)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    drawText(ctx, G.msg, W * 0.5, ty + 16.5, 15, '#ffe9a3', 'center', '700');
    ctx.restore();
  }
}

function dimPanel(ctx, alpha = 0.62) {
  ctx.fillStyle = `rgba(4,7,15,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function bigTitle(ctx, str, y, size, color = '#ffd76a') {
  ctx.save();
  ctx.shadowColor = 'rgba(212,175,55,0.48)';
  ctx.shadowBlur = 24;
  drawText(ctx, str, W * 0.5, y, size, color, 'center', '900', 'Georgia, "Times New Roman", serif');
  ctx.restore();
}

function drawArtDecoCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,13,26,0.92)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(218,180,68,0.62)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(218,180,68,0.22)';
  ctx.lineWidth = 1;
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 10);
  ctx.stroke();
}

export function drawTitle(ctx, G, t) {
  drawWorld(ctx, G, t);
  dimPanel(ctx, 0.58);

  drawText(ctx, 'FOUR MUSEUM WINGS  ·  ONE IMPERIAL CROWN', W * 0.5, 114, 14, '#a9c2e8', 'center', '800');
  bigTitle(ctx, 'GILDED GHOST', 180, 82);
  drawText(ctx, '— THE GILDED HEIST —', W * 0.5, 232, 21, '#ffe9a3', 'center', '700', 'Georgia, serif');

  drawArtDecoCard(ctx, W * 0.5 - 350, 272, 700, 266);
  const rows = [
    ['WASD / SHIFT', 'Move · Sneak silently (velvet carpets muffle footsteps)'],
    ['SPACE / F', 'Shadow Roll (i-frames through lasers) · Grapple Anchor / Blink'],
    ['E (CONTEXT)', 'Silent Takedown (chain 4s) · Hack Breakers · Drag & Hide Bodies'],
    ['Q / CLICK / R', 'Smoke Veil (cuts cones) · Throw Coin · Glitter Decoy'],
    ['V / TAB', 'Thief\'s Vision — reveal patrol routes & security conduits'],
    ['P / M', 'Pause · Mute adaptive soundtrack & museum Foley'],
  ];
  rows.forEach((r, i) => {
    drawText(ctx, r[0], W * 0.5 - 318, 306 + i * 38, 14, '#ffd76a', 'left', '900');
    drawText(ctx, r[1], W * 0.5 - 150, 306 + i * 38, 14, '#dfeaff', 'left', '600');
  });

  const pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
  ctx.save();
  ctx.globalAlpha = pulse;
  drawText(ctx, 'PRESS ENTER OR CLICK TO ENTER THE MUSEUM', W * 0.5, 586, 20, '#3dffb0', 'center', '900');
  ctx.restore();
  drawText(ctx, 'Ghost unseen, sabotage security grids, or chain silent takedowns',
    W * 0.5, 628, 14, 'rgba(195,215,245,0.82)', 'center', '600');
}

export function drawIntro(ctx, G, t) {
  drawWorld(ctx, G, t);
  drawHUD(ctx, G, t);
  dimPanel(ctx, 0.48);
  const L = G.levelData;
  drawArtDecoCard(ctx, W * 0.5 - 310, 224, 620, 290);
  drawText(ctx, `WING ${G.level + 1} OF 4`, W * 0.5, 262, 14, '#a9c2e8', 'center', '800');
  bigTitle(ctx, L.name, 314, 42);
  drawText(ctx, L.sub, W * 0.5, 366, 16, '#ffe9a3', 'center', '600', 'Georgia, serif');
  drawText(ctx, `TARGET: ${L.relicName}   ·   ${L.guards.length} GUARDS   ·   ${L.terminals.length} BREAKER${L.terminals.length === 1 ? '' : 'S'}`,
    W * 0.5, 412, 13, '#dfeaff', 'center', '700');
  ctx.save();
  ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.4);
  drawText(ctx, 'PRESS ENTER OR CLICK TO BEGIN', W * 0.5, 472, 18, '#3dffb0', 'center', '900');
  ctx.restore();
}

export function drawCaught(ctx, G, t) {
  drawWorld(ctx, G, t);
  drawHUD(ctx, G, t);
  dimPanel(ctx, 0.58);
  drawArtDecoCard(ctx, W * 0.5 - 280, 240, 560, 244);
  bigTitle(ctx, 'CAUGHT', 304, 68, '#ff5b6e');
  drawText(ctx, 'A guard\'s hand closes on your cloak. The museum keeps its gold.',
    W * 0.5, 368, 16, '#dfeaff', 'center', '600');
  ctx.save();
  ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.4);
  drawText(ctx, 'PRESS R OR CLICK TO RETRY THIS WING', W * 0.5, 434, 18, '#3dffb0', 'center', '900');
  ctx.restore();
}

export function drawLevelDone(ctx, G, t) {
  drawWorld(ctx, G, t);
  drawHUD(ctx, G, t);
  dimPanel(ctx, 0.52);
  drawArtDecoCard(ctx, W * 0.5 - 300, 232, 600, 260);
  bigTitle(ctx, 'CLEAN GETAWAY', 292, 54, '#3dffb0');
  drawText(ctx, `${G.levelData.name} cleared in ${fmtTime(G.time)}`, W * 0.5, 348, 17, '#ffe9a3', 'center', '700');
  drawText(ctx, `Alarms: ${G.alarms}   ·   Gems: ${G.lootGot}/${G.lootTotal}   ·   Sabotages: ${G.sabotages}   ·   Hidden: ${G.bodiesHidden}`,
    W * 0.5, 386, 14, '#dfeaff', 'center', '600');
  ctx.save();
  ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.4);
  drawText(ctx, 'PRESS ENTER — NEXT WING', W * 0.5, 446, 19, '#ffd76a', 'center', '900');
  ctx.restore();
}

export function drawVictory(ctx, G, t) {
  drawWorld(ctx, G, t);
  dimPanel(ctx, 0.72);
  const s = G.endStats || {
    time: 0, alarms: 0, loot: 0, lootTotal: 14, score: 0, rank: 'S · GHOST',
    spotted: false, takedowns: 0, bestCombo: 0, comboBonus: 0, sabotages: 0, bodiesHidden: 0,
  };

  drawText(ctx, 'THE IMPERIAL CROWN VANISHES INTO THE NIGHT', W * 0.5, 76, 14, '#a9c2e8', 'center', '800');
  bigTitle(ctx, 'HEIST COMPLETE', 132, 68, '#3dffb0');

  // Gilded Art-Deco Rank Medallion
  const mx = W * 0.5, my = 228;
  const g = ctx.createRadialGradient(mx - 12, my - 12, 6, mx, my, 52);
  g.addColorStop(0, '#fff2c2');
  g.addColorStop(0.6, '#d4af37');
  g.addColorStop(1, '#8c6508');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(mx, my, 48, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74,52,5,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(mx, my, 40, 0, TAU); ctx.stroke();
  drawText(ctx, s.rank.split(' ')[0], mx, my + 2, 46, '#3b2804', 'center', '900', 'Georgia, serif');
  drawText(ctx, s.rank, mx, 304, 22, '#ffd76a', 'center', '900', 'Georgia, serif');

  drawArtDecoCard(ctx, W * 0.5 - 270, 326, 540, 300);
  const rows = [
    ['clock', 'Heist Time', fmtTime(s.time)],
    ['eye', 'Stealth Record', !s.spotted && s.alarms === 0 ? 'NEVER SEEN — TRUE GHOST' : `${s.alarms} ALARM${s.alarms === 1 ? '' : 'S'}`],
    ['gem', 'Optional Gems', `${s.loot} / ${s.lootTotal}`],
    ['dagger', 'Silent Takedowns', `${s.takedowns}  (Best Chain ×${s.bestCombo})`],
    ['moon', 'Bodies Concealed', String(s.bodiesHidden)],
    ['bolt', 'Systems Sabotaged', String(s.sabotages)],
    ['crown', 'Final Heist Score', String(s.score)],
  ];
  rows.forEach((r, i) => {
    const ry = 358 + i * 39;
    drawIcon(ctx, r[0], W * 0.5 - 232, ry, 14, i === 6 ? '#ffd76a' : '#7ef0d4');
    drawText(ctx, r[1], W * 0.5 - 210, ry + 0.5, 15, '#a9c2e8', 'left', '700');
    drawText(ctx, r[2], W * 0.5 + 236, ry + 0.5, 15, i === 6 ? '#3dffb0' : '#ffe9a3', 'right', '900');
    if (i < rows.length - 1) {
      ctx.strokeStyle = 'rgba(218,180,68,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 238, ry + 20);
      ctx.lineTo(W * 0.5 + 238, ry + 20);
      ctx.stroke();
    }
  });

  ctx.save();
  ctx.globalAlpha = 0.72 + 0.28 * Math.sin(t * 3.4);
  drawText(ctx, 'PRESS ENTER OR CLICK TO ROB THE MUSEUM AGAIN', W * 0.5, 668, 17, '#3dffb0', 'center', '900');
  ctx.restore();
}

export function renderFrame(ctx, G, t) {
  ctx.clearRect(0, 0, W, H);
  if (G.screen === 'title') drawTitle(ctx, G, t);
  else if (G.screen === 'intro') drawIntro(ctx, G, t);
  else if (G.screen === 'caught') drawCaught(ctx, G, t);
  else if (G.screen === 'leveldone') drawLevelDone(ctx, G, t);
  else if (G.screen === 'victory') drawVictory(ctx, G, t);
  else {
    drawWorld(ctx, G, t);
    drawHUD(ctx, G, t);
    if (G.paused) {
      dimPanel(ctx, 0.55);
      drawArtDecoCard(ctx, W * 0.5 - 200, 286, 400, 148);
      bigTitle(ctx, 'PAUSED', 340, 50);
      drawText(ctx, 'P to resume  ·  R to restart wing', W * 0.5, 396, 15, '#dfeaff', 'center', '700');
    }
  }
}
