// Deterministic PRNG, 2D geometry, exact vertex-raycast visibility cones, and A* pathfinding.

import { W, H, TAU, PLAY_LEFT, PLAY_RIGHT, PLAY_TOP, PLAY_BOTTOM, G_RADIUS } from './constants.js';

let _seed = 1234567;
export function setSeed(s) { _seed = (s | 0) || 1; }
export function rnd() {
  _seed = (_seed * 1103515245 + 12345) & 0x7fffffff;
  return _seed / 0x7fffffff;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

export function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function turnToward(cur, target, maxStep) {
  return cur + clamp(angDiff(target, cur), -maxStep, maxStep);
}

export function pointInRect(x, y, r) {
  return x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
}

// Segment vs AABB slab intersection test.
export function segRect(x1, y1, x2, y2, r) {
  let tmin = 0, tmax = 1;
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.abs(dx) < 1e-9) {
    if (x1 < r[0] || x1 > r[0] + r[2]) return false;
  } else {
    let t1 = (r[0] - x1) / dx;
    let t2 = (r[0] + r[2] - x1) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dy) < 1e-9) {
    if (y1 < r[1] || y1 > r[1] + r[3]) return false;
  } else {
    let t1 = (r[1] - y1) / dy;
    let t2 = (r[1] + r[3] - y1) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }
  return tmax > 0.001 && tmin < 0.999;
}

export function segSeg(x1, y1, x2, y2, x3, y3, x4, y4) {
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1;
}

export function losClear(x1, y1, x2, y2, walls) {
  for (let i = 0; i < walls.length; i++) {
    if (segRect(x1, y1, x2, y2, walls[i])) return false;
  }
  return true;
}

export function collideWalls(e, r, walls) {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const nx = clamp(e.x, w[0], w[0] + w[2]);
    const ny = clamp(e.y, w[1], w[1] + w[3]);
    const dx = e.x - nx;
    const dy = e.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 < r * r) {
      if (d2 > 0.01) {
        const d = Math.sqrt(d2);
        e.x = nx + (dx / d) * r;
        e.y = ny + (dy / d) * r;
      } else {
        const pl = e.x - w[0];
        const pr = w[0] + w[2] - e.x;
        const pt = e.y - w[1];
        const pb = w[1] + w[3] - e.y;
        const m = Math.min(pl, pr, pt, pb);
        if (m === pl) e.x = w[0] - r;
        else if (m === pr) e.x = w[0] + w[2] + r;
        else if (m === pt) e.y = w[1] - r;
        else e.y = w[1] + w[3] + r;
      }
    }
  }
  e.x = clamp(e.x, PLAY_LEFT + r, PLAY_RIGHT - r);
  e.y = clamp(e.y, PLAY_TOP + r, PLAY_BOTTOM - r);
}

// Raycast against all walls + optional circular smoke clouds.
export function rayHit(x, y, ang, maxD, walls, smokes) {
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  let best = maxD;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    let tmin = 0, tmax = best, ok = true;
    if (Math.abs(dx) < 1e-9) {
      if (x < w[0] || x > w[0] + w[2]) ok = false;
    } else {
      let t1 = (w[0] - x) / dx;
      let t2 = (w[0] + w[2] - x) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }
    if (ok) {
      if (Math.abs(dy) < 1e-9) {
        if (y < w[1] || y > w[1] + w[3]) ok = false;
      } else {
        let t1 = (w[1] - y) / dy;
        let t2 = (w[1] + w[3] - y) / dy;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
      }
    }
    if (ok && tmin <= tmax && tmin > 0.5 && tmin < best) best = tmin;
  }

  if (smokes && smokes.length > 0) {
    for (let i = 0; i < smokes.length; i++) {
      const sm = smokes[i];
      const sr = sm.r * 0.78;
      const ocx = x - sm.x;
      const ocy = y - sm.y;
      const b = ocx * dx + ocy * dy;
      const c = ocx * ocx + ocy * ocy - sr * sr;
      if (c <= 0) return Math.min(best, 14); // origin inside smoke cloud
      const disc = b * b - c;
      if (disc > 0) {
        const hit = -b - Math.sqrt(disc);
        if (hit > 0.5 && hit < best) best = hit;
      }
    }
  }
  return best;
}

// Exact corner-snapping vision cone polygon: casts rays to wall vertices + smoke tangents + fan.
export function computeVisionCone(x, y, face, range, fov, walls, smokes) {
  const half = fov * 0.5;
  const offsets = [];
  const baseSteps = 32;
  for (let i = 0; i <= baseSteps; i++) {
    offsets.push(-half + (fov * i) / baseSteps);
  }

  const eps = 0.0012;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    // Quick bounding circle reject
    const cx = clamp(x, w[0], w[0] + w[2]);
    const cy = clamp(y, w[1], w[1] + w[3]);
    if (dist(x, y, cx, cy) > range + 8) continue;
    const corners = [
      [w[0], w[1]],
      [w[0] + w[2], w[1]],
      [w[0], w[1] + w[3]],
      [w[0] + w[2], w[1] + w[3]],
    ];
    for (let k = 0; k < 4; k++) {
      const a = Math.atan2(corners[k][1] - y, corners[k][0] - x);
      const rel = angDiff(a, face);
      if (rel > -half && rel < half) {
        offsets.push(rel - eps, rel, rel + eps);
      }
    }
  }

  if (smokes && smokes.length > 0) {
    for (let i = 0; i < smokes.length; i++) {
      const sm = smokes[i];
      const d = dist(x, y, sm.x, sm.y);
      const sr = sm.r * 0.78;
      if (d > sr && d < range + sr) {
        const centerA = Math.atan2(sm.y - y, sm.x - x);
        const span = Math.asin(clamp(sr / d, -1, 1));
        for (const a of [centerA - span - eps, centerA - span, centerA + span, centerA + span + eps]) {
          const rel = angDiff(a, face);
          if (rel > -half && rel < half) offsets.push(rel);
        }
      }
    }
  }

  offsets.sort((a, b) => a - b);
  const pts = [];
  let prev = -99;
  for (let i = 0; i < offsets.length; i++) {
    const rel = clamp(offsets[i], -half, half);
    if (rel - prev < 0.0004) continue;
    prev = rel;
    const ang = face + rel;
    const d = rayHit(x, y, ang, range, walls, smokes);
    pts.push([x + Math.cos(ang) * d, y + Math.sin(ang) * d]);
  }
  return pts;
}

// =========================================================================
// Grid-based A* Pathfinding with LOS String-Pulling for Guard Navigation
// =========================================================================
const CELL = 20;
const COLS = Math.floor(W / CELL);
const ROWS = Math.floor(H / CELL);

export function buildNavGrid(walls, pad = G_RADIUS + 4) {
  const blocked = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    const cy = r * CELL + CELL * 0.5;
    for (let c = 0; c < COLS; c++) {
      const cx = c * CELL + CELL * 0.5;
      if (cx < PLAY_LEFT + pad || cx > PLAY_RIGHT - pad || cy < PLAY_TOP + pad || cy > PLAY_BOTTOM - pad) {
        blocked[r * COLS + c] = 1;
        continue;
      }
      for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        if (cx > w[0] - pad && cx < w[0] + w[2] + pad && cy > w[1] - pad && cy < w[1] + w[3] + pad) {
          blocked[r * COLS + c] = 1;
          break;
        }
      }
    }
  }
  return { blocked, cols: COLS, rows: ROWS, cell: CELL, walls };
}

function nearestWalkable(nav, c0, r0) {
  const { blocked, cols, rows } = nav;
  c0 = clamp(c0, 0, cols - 1);
  r0 = clamp(r0, 0, rows - 1);
  if (!blocked[r0 * cols + c0]) return [c0, r0];
  for (let rad = 1; rad <= 6; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = c0 + dc, nr = r0 + dr;
        if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && !blocked[nr * cols + nc]) {
          return [nc, nr];
        }
      }
    }
  }
  return [c0, r0];
}

const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
];

export function findPath(nav, sx, sy, tx, ty) {
  if (!nav) return [[tx, ty]];
  // Fast path: direct line-of-sight with clearance
  const inflated = nav.walls;
  if (losClear(sx, sy, tx, ty, inflated) && hasCorridorClearance(sx, sy, tx, ty, inflated, 12)) {
    return [[tx, ty]];
  }

  const { blocked, cols, rows, cell } = nav;
  const [sc, sr] = nearestWalkable(nav, Math.floor(sx / cell), Math.floor(sy / cell));
  const [tc, tr] = nearestWalkable(nav, Math.floor(tx / cell), Math.floor(ty / cell));
  const startId = sr * cols + sc;
  const goalId = tr * cols + tc;
  if (startId === goalId) return [[tx, ty]];

  const total = cols * rows;
  const gScore = new Float32Array(total);
  gScore.fill(1e9);
  const cameFrom = new Int32Array(total);
  cameFrom.fill(-1);
  const closed = new Uint8Array(total);

  // Simple binary min-heap of [f, id]
  const heap = [];
  const push = (f, id) => {
    heap.push([f, id]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      const n = heap.length;
      for (;;) {
        let s = i;
        const l = i * 2 + 1, r = i * 2 + 2;
        if (l < n && heap[l][0] < heap[s][0]) s = l;
        if (r < n && heap[r][0] < heap[s][0]) s = r;
        if (s === i) break;
        [heap[s], heap[i]] = [heap[i], heap[s]];
        i = s;
      }
    }
    return top;
  };

  const heuristic = (c, r) => {
    const dx = Math.abs(c - tc), dy = Math.abs(r - tr);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };

  gScore[startId] = 0;
  push(heuristic(sc, sr), startId);

  let found = false;
  let bestId = startId;
  let bestH = heuristic(sc, sr);
  let iters = 0;

  while (heap.length > 0 && iters++ < 1600) {
    const [, cur] = pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goalId) { found = true; bestId = cur; break; }

    const cc = cur % cols;
    const cr = (cur / cols) | 0;
    const h = heuristic(cc, cr);
    if (h < bestH) { bestH = h; bestId = cur; }

    for (let k = 0; k < 8; k++) {
      const dc = DIRS[k][0], dr = DIRS[k][1], cost = DIRS[k][2];
      const nc = cc + dc, nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nid = nr * cols + nc;
      if (closed[nid] || blocked[nid]) continue;
      // Prevent diagonal corner-cutting through wall edges
      if (dc !== 0 && dr !== 0) {
        if (blocked[cr * cols + nc] || blocked[nr * cols + cc]) continue;
      }
      const ng = gScore[cur] + cost;
      if (ng < gScore[nid]) {
        gScore[nid] = ng;
        cameFrom[nid] = cur;
        push(ng + heuristic(nc, nr), nid);
      }
    }
  }

  const raw = [];
  let node = found ? goalId : bestId;
  while (node !== -1 && node !== startId) {
    const nc = node % cols;
    const nr = (node / cols) | 0;
    raw.push([nc * cell + cell * 0.5, nr * cell + cell * 0.5]);
    node = cameFrom[node];
  }
  raw.reverse();
  if (found && raw.length > 0) {
    raw[raw.length - 1] = [tx, ty];
  } else if (raw.length === 0) {
    return [[tx, ty]];
  }

  return smoothPath(sx, sy, raw, inflated);
}

function hasCorridorClearance(x1, y1, x2, y2, walls, margin) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return true;
  const nx = (-dy / len) * margin;
  const ny = (dx / len) * margin;
  return losClear(x1 + nx, y1 + ny, x2 + nx, y2 + ny, walls) &&
         losClear(x1 - nx, y1 - ny, x2 - nx, y2 - ny, walls);
}

function smoothPath(sx, sy, pts, walls) {
  if (pts.length <= 1) return pts;
  const out = [];
  let ax = sx, ay = sy;
  let i = 0;
  while (i < pts.length) {
    let farthest = i;
    for (let j = pts.length - 1; j > i; j--) {
      if (losClear(ax, ay, pts[j][0], pts[j][1], walls) &&
          hasCorridorClearance(ax, ay, pts[j][0], pts[j][1], walls, 13)) {
        farthest = j;
        break;
      }
    }
    out.push(pts[farthest]);
    ax = pts[farthest][0];
    ay = pts[farthest][1];
    i = farthest + 1;
  }
  return out;
}
