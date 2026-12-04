'use strict';

const MAP_W = 100;
const MAP_H = 46;

const REGION_SHAPES = {
  R: [[54, 5, 30, 6], [56, 11, 26, 2], [84, 7, 3, 4], [60, 4, 18, 1]],
  1: [[67, 13, 14, 6], [69, 19, 9, 1]],
  U: [[7, 9, 22, 4], [10, 8, 14, 1]],
  B: [[20, 18, 10, 9], [19, 20, 2, 6], [24, 27, 5, 2]],
  7: [[79, 28, 10, 3], [78, 29, 12, 2], [81, 27, 6, 1], [82, 31, 4, 1]],
  K: [[4, 3, 26, 6], [2, 4, 3, 3], [12, 2, 10, 1]],
  2: [[66, 17, 6, 4], [67, 21, 3, 2]],
  3: [[63, 17, 3, 2]],
  4: [[85, 11, 2, 2], [86, 13, 1, 2]],
  5: [[81, 12, 2, 1]],
  9: [[82, 19, 1, 2]],
  8: [[75, 19, 2, 3]],
  6: [[75, 24, 10, 1], [77, 25, 6, 1], [73, 23, 3, 1]],
  0: [[33, 1, 6, 3], [34, 4, 3, 1]],
  M: [[9, 13, 8, 2], [9, 15, 4, 2], [14, 15, 2, 1]],
  L: [[15, 17, 7, 2], [17, 19, 3, 1]],
  l: [[21, 17, 5, 1]],
  P: [[15, 20, 4, 4]],
  A: [[18, 28, 6, 4], [19, 32, 5, 3], [20, 35, 3, 2]],
  o: [[16, 25, 2, 10], [17, 26, 1, 6]],
  W: [[41, 9, 3, 3]],
  F: [[42, 12, 5, 3], [44, 11, 2, 1]],
  S: [[40, 14, 6, 2], [42, 16, 2, 1]],
  d: [[45, 11, 3, 1]],
  D: [[46, 11, 4, 3], [47, 10, 2, 1]],
  O: [[50, 11, 3, 3]],
  T: [[46, 14, 3, 2], [48, 16, 2, 2]],
  x: [[53, 14, 3, 2]],
  X: [[53, 12, 5, 2], [52, 13, 1, 1]],
  b: [[51, 10, 3, 1]],
  w: [[47, 6, 5, 4], [46, 6, 1, 3], [49, 5, 2, 1]],
  V: [[60, 13, 9, 2], [62, 15, 5, 1]],
  Y: [[53, 16, 6, 1], [56, 15, 2, 1]],
  h: [[58, 17, 2, 2]],
  H: [[56, 19, 6, 3], [58, 22, 2, 1]],
  J: [[60, 16, 5, 3]],
  E: [[51, 18, 4, 3], [52, 21, 2, 1]],
  G: [[45, 16, 5, 4]],
  i: [[49, 17, 3, 3]],
  N: [[45, 21, 4, 2]],
  Q: [[53, 22, 3, 3], [52, 24, 1, 2]],
  C: [[48, 24, 5, 3], [47, 25, 1, 1]],
  z: [[52, 26, 3, 3]],
  Z: [[49, 30, 6, 3], [50, 29, 4, 1]],
  m: [[70, 11, 8, 2]]
};

function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildMap(seed) {
  const w = MAP_W, h = MAP_H;
  const owner = new Array(w * h).fill(null);
  const land = new Array(w * h).fill(false);
  const idx = (x, y) => y * w + x;

  for (const [cid, rects] of Object.entries(REGION_SHAPES)) {
    for (const [rx, ry, rw, rh] of rects) {
      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          if (x >= 0 && x < w && y >= 0 && y < h) {
            const k = idx(x, y);
            owner[k] = cid;
            land[k] = true;
          }
        }
      }
    }
  }

  const rng = mulberry32(seed || 12345);
  const doomed = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = idx(x, y);
      if (!land[k]) continue;
      let sea = 0;
      const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of n4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h || !land[idx(nx, ny)]) sea++;
      }
      if (sea >= 3 && rng() < 0.6) doomed.push(k);
      else if (sea >= 2 && rng() < 0.3) doomed.push(k);
    }
  }
  for (const k of doomed) { land[k] = false; owner[k] = null; }

  const capitals = {};
  for (const def of COUNTRY_DEFS) {
    const [cx, cy] = def.capital;
    capitals[def.id] = idx(cx, cy);
    if (!land[idx(cx, cy)]) { land[idx(cx, cy)] = true; owner[idx(cx, cy)] = def.id; }
  }
  for (const def of COUNTRY_DEFS) {
    const has = owner.some((o, k) => o === def.id && land[k]);
    if (!has) {
      const k = capitals[def.id];
      land[k] = true;
      owner[k] = def.id;
    }
  }

  const tiles = {};
  for (const def of COUNTRY_DEFS) tiles[def.id] = [];
  for (let k = 0; k < w * h; k++) {
    if (owner[k] && tiles[owner[k]]) tiles[owner[k]].push(k);
  }

  return { w, h, owner, land, capitals, tiles };
}
