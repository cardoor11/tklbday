// Pixel art, drawn in code with fillRect. Everything is in logical pixels.
export const TW = 92, TH = 58;      // tape
export const PW = 136, PH = 176;    // player
export const BW = 100, BH = 66;     // tape bay

export const C = {
  ink: '#2b1a22',
  // tape
  shell: '#e2735e', shellHi: '#f09a80', shellSh: '#c0574b', shellDeep: '#a4473f',
  label: '#f6e4c1', labelEdge: '#dcc29a', labelInk: '#5a2e34',
  stripeA: '#e98a74', stripeB: '#e0aa4c', letterA: '#c95a4d', letterB: '#b07f28',
  win: '#3c2228', spool: '#6a3a2a', spoolRing: '#7f4a35', hub: '#f6e4c1',
  // player
  pBody: '#cdbfb2', pLight: '#e2d7cb', pShade: '#a99a8e', pDark: '#7c6c66', pDeep: '#5e5050',
  door: '#d8ccbf', doorInner: '#8d7f77',
  keyTop: '#4a383e', keyHi: '#6d585d', keyFront: '#241a1d', icon: '#eadbc6',
  handle: '#2c2327', handleHi: '#4a3f44',
  bay: '#2b1f24', metal: '#c9cfd3', count: '#ffb54a',
  // envelope
  env: '#f3e2c4', envShade: '#dcc09b', envLine: '#8a5a48', heart: '#d8434f', heartHi: '#f07a80',
};

export function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return [c, x];
}

export function R(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

// Outlined rectangle with clipped corners.
export function box(c, x, y, w, h, fill, line, cut = 1) {
  R(c, x + cut, y, w - 2 * cut, h, line);
  R(c, x, y + cut, w, h - 2 * cut, line);
  if (cut > 1) R(c, x + 1, y + 1, w - 2, h - 2, line);
  R(c, x + cut, y + 1, w - 2 * cut, h - 2, fill);
  R(c, x + 1, y + cut, w - 2, h - 2 * cut, fill);
}

export function disc(c, cx, cy, r, col, clip) {
  c.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + r * 0.8) continue;
      const x = cx + dx, y = cy + dy;
      if (clip && (x < clip[0] || x >= clip[2] || y < clip[1] || y >= clip[3])) continue;
      c.fillRect(x, y, 1, 1);
    }
  }
}

export function bmp(c, rows, x, y, col) {
  c.fillStyle = col;
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) if (row[rx] === 'x') c.fillRect(x + rx, y + ry, 1, 1);
  });
}

export function rng(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// ---------------- 3x5 pixel font ----------------
const F = {
  A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], B: ['xx.', 'x.x', 'xx.', 'x.x', 'xx.'],
  C: ['.xx', 'x..', 'x..', 'x..', '.xx'], D: ['xx.', 'x.x', 'x.x', 'x.x', 'xx.'],
  E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'], F: ['xxx', 'x..', 'xx.', 'x..', 'x..'],
  G: ['.xx', 'x..', 'x.x', 'x.x', '.xx'], H: ['x.x', 'x.x', 'xxx', 'x.x', 'x.x'],
  I: ['x', 'x', 'x', 'x', 'x'], J: ['..x', '..x', '..x', 'x.x', '.x.'],
  K: ['x.x', 'x.x', 'xx.', 'x.x', 'x.x'], L: ['x..', 'x..', 'x..', 'x..', 'xxx'],
  M: ['x...x', 'xx.xx', 'x.x.x', 'x...x', 'x...x'], N: ['x..x', 'xx.x', 'x.xx', 'x..x', 'x..x'],
  O: ['.x.', 'x.x', 'x.x', 'x.x', '.x.'], P: ['xx.', 'x.x', 'xx.', 'x..', 'x..'],
  Q: ['.x.', 'x.x', 'x.x', 'xx.', '.xx'], R: ['xx.', 'x.x', 'xx.', 'x.x', 'x.x'],
  S: ['.xx', 'x..', '.x.', '..x', 'xx.'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'],
  U: ['x.x', 'x.x', 'x.x', 'x.x', 'xxx'], V: ['x.x', 'x.x', 'x.x', 'x.x', '.x.'],
  W: ['x...x', 'x...x', 'x.x.x', 'xx.xx', 'x...x'], X: ['x.x', 'x.x', '.x.', 'x.x', 'x.x'],
  Y: ['x.x', 'x.x', '.x.', '.x.', '.x.'], Z: ['xxx', '..x', '.x.', 'x..', 'xxx'],
  0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'], 1: ['.x', 'xx', '.x', '.x', '.x'],
  2: ['xx.', '..x', '.x.', 'x..', 'xxx'], 3: ['xx.', '..x', '.x.', '..x', 'xx.'],
  4: ['x.x', 'x.x', 'xxx', '..x', '..x'], 5: ['xxx', 'x..', 'xx.', '..x', 'xx.'],
  6: ['.xx', 'x..', 'xxx', 'x.x', 'xxx'], 7: ['xxx', '..x', '.x.', '.x.', '.x.'],
  8: ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'], 9: ['xxx', 'x.x', 'xxx', '..x', 'xx.'],
  '.': ['.', '.', '.', '.', 'x'], '-': ['...', '...', 'xxx', '...', '...'],
  '/': ['..x', '..x', '.x.', 'x..', 'x..'], ':': ['.', 'x', '.', 'x', '.'],
  '?': ['xx.', '..x', '.x.', '...', '.x.'],
};
const glyph = (ch) => F[ch] || F['?'];

export function textW(s) {
  let w = 0;
  for (const ch of s.toUpperCase()) w += (ch === ' ' ? 2 : glyph(ch)[0].length) + 1;
  return Math.max(0, w - 1);
}

export function text(c, s, x, y, col, k = 1) {
  c.fillStyle = col;
  let cx = Math.round(x);
  for (const ch of s.toUpperCase()) {
    if (ch === ' ') { cx += 3 * k; continue; }
    const gl = glyph(ch);
    gl.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (row[rx] === 'x') c.fillRect(cx + rx * k, y + ry * k, k, k);
    });
    cx += (gl[0].length + 1) * k;
  }
}

const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];

// ---------------- Cassette ----------------
const LABELS = { A: 'A PLAYLIST FOR YOU', B: 'TIMES I THOUGHT OF YOU' };
export function drawTape(c, side, ang, prog) {
  c.clearRect(0, 0, TW, TH);
  box(c, 0, 0, TW, TH, C.shell, C.ink, 2);
  R(c, 2, 1, TW - 4, 1, C.shellHi);
  R(c, 1, 2, 1, TH - 4, C.shellHi);
  R(c, 2, TH - 2, TW - 4, 1, C.shellSh);
  R(c, TW - 2, 2, 1, TH - 4, C.shellSh);

  // bottom head-access section
  for (let y = 40; y < TH - 1; y++) {
    const inset = 12 + Math.round((TH - 2 - y) * 0.45);
    R(c, inset, y, TW - inset * 2, 1, y === 40 ? C.shellDeep : C.shellSh);
  }
  R(c, 24, 50, 3, 3, C.ink); R(c, TW - 27, 50, 3, 3, C.ink);
  disc(c, 36, 46, 1, C.ink); disc(c, TW - 37, 46, 1, C.ink);
  R(c, 41, 52, 10, 3, C.shellDeep);
  // screws
  for (const [sx, sy] of [[3, 3], [TW - 5, 3], [3, TH - 5], [TW - 5, TH - 5], [TW / 2 - 1, 43]]) {
    R(c, sx, sy, 2, 2, C.shellDeep); R(c, sx, sy, 1, 1, C.shellHi);
  }

  // label
  const stripe = side === 'A' ? C.stripeA : C.stripeB;
  const big = side === 'A' ? C.letterA : C.letterB;
  R(c, 4, 4, TW - 8, 34, C.label);
  R(c, 4, 37, TW - 8, 1, C.labelEdge);
  R(c, TW - 5, 4, 1, 34, C.labelEdge);
  const s = LABELS[side];
  text(c, s, 4 + Math.round((TW - 8 - textW(s)) / 2), 6, C.labelInk);
  R(c, 5, 12, TW - 10, 2, stripe);
  R(c, 5, 35, TW - 10, 1, stripe);
  text(c, side, 9, 19, big, 2);
  bmp(c, HEART, TW - 17, 22, stripe);

  // window with spools and hubs
  R(c, 22, 16, 48, 18, C.ink);
  const clip = [23, 17, 69, 33];
  R(c, 23, 17, 46, 16, C.win);
  const rl = 3 + Math.round(8 * (1 - prog)), rr = 3 + Math.round(8 * prog);
  disc(c, 34, 25, rl, C.spoolRing, clip); disc(c, 34, 25, rl - 1, C.spool, clip);
  disc(c, 58, 25, rr, C.spoolRing, clip); disc(c, 58, 25, rr - 1, C.spool, clip);
  for (const hx of [34, 58]) {
    disc(c, hx, 25, 3, C.hub);
    for (let k = 0; k < 3; k++) {
      const a = ang + (k * Math.PI * 2) / 3;
      R(c, hx + Math.round(Math.cos(a) * 2), 25 + Math.round(Math.sin(a) * 2), 1, 1, C.win);
    }
  }
  c.fillStyle = 'rgba(255,240,225,0.18)';
  c.fillRect(24, 18, 44, 1);
  c.fillRect(60, 19, 1, 13);
  c.fillRect(62, 19, 1, 13);
}

// ---------------- Cassette player ----------------
export const KEYS = ['rew', 'ff', 'play', 'eject', 'pause'];
const KEY_LABEL = { rew: 'REW', ff: 'F.F', play: 'PLAY', eject: 'EJECT', pause: 'PAUSE' };
const ICON = {
  rew: ['..x..x', '.xx.xx', 'xxxxxx', '.xx.xx', '..x..x'],
  ff: ['x..x..', 'xx.xx.', 'xxxxxx', 'xx.xx.', 'x..x..'],
  play: ['x..', 'xx.', 'xxx', 'xx.', 'x..'],
  eject: ['..x..', '.xxx.', 'xxxxx', '.....', 'xxxxx'],
  pause: ['x.x', 'x.x', 'x.x', 'x.x', 'x.x'],
};
export const BODY_H = 164;

export function drawPlayerStatic(c) {
  const bh = BODY_H;
  box(c, 0, 4, PW, bh + 5, C.pDark, C.ink, 3);
  R(c, 3, bh + 1, PW - 6, 2, C.pDeep);
  box(c, 0, 0, PW, bh, C.pBody, C.ink, 3);
  R(c, 3, 1, PW - 6, 1, C.pLight);
  R(c, 1, 3, 1, bh - 6, C.pLight);
  R(c, 3, bh - 2, PW - 6, 1, C.pShade);
  R(c, PW - 2, 3, 1, bh - 6, C.pShade);

  // tape counter + model badge
  box(c, 8, 7, 28, 13, '#241a1d', C.pDark, 1);
  text(c, 'TK-21', 9, 24, C.pDark);
  text(c, 'TAPE', 9, 33, C.pShade);

  // speaker grille
  box(c, 40, 6, PW - 48, 46, C.pShade, C.pDark, 1);
  R(c, 41, 7, PW - 50, 1, C.pDark);
  let row = 0;
  for (let y = 10; y < 50; y += 3, row++) {
    for (let x = 43 + (row & 1); x < PW - 10; x += 3) R(c, x, y, 1, 1, '#6c5f58');
  }
  R(c, 4, 55, PW - 8, 1, C.pShade);

  // bay recess
  box(c, 16, 58, BW + 4, BH + 4, C.bay, C.ink, 1);
  R(c, 17, 58 + BH + 3, BW + 2, 1, C.pLight);

  // key labels + well
  KEYS.forEach((k, i) => {
    const lbl = KEY_LABEL[k];
    text(c, lbl, 9 + i * 24 + 11 - Math.floor(textW(lbl) / 2), 131, C.pDark);
  });
  box(c, 7, 138, PW - 14, 23, '#2a1f23', C.pDark, 1);

  // carry handle
  R(c, 16, bh + 5, 4, 5, C.handle);
  R(c, PW - 20, bh + 5, 4, 5, C.handle);
  box(c, 14, bh + 8, PW - 28, 4, C.handle, C.ink, 1);
  R(c, 15, bh + 9, PW - 30, 1, C.handleHi);
}

export function drawBay(c) {
  R(c, 0, 0, BW, BH, C.bay);
  R(c, 0, 0, BW, 2, '#1c1418');
  R(c, 0, 0, 2, BH, '#1c1418');
  // spindles under the tape hubs
  for (const hx of [38, 62]) {
    disc(c, hx, 29, 3, '#4a3b40');
    disc(c, hx, 29, 1, '#9a8f88');
  }
  // tape head, capstan, pinch roller
  box(c, 40, BH - 11, 20, 9, C.metal, C.ink, 1);
  R(c, 42, BH - 9, 16, 2, '#8e979c');
  R(c, 47, BH - 6, 6, 2, '#2a2a2a');
  disc(c, 70, BH - 7, 3, '#1d1618');
  disc(c, 30, BH - 7, 1, C.metal);
}

export function drawDoor(c) {
  box(c, 0, 0, BW, BH, C.door, C.ink, 1);
  R(c, 1, 1, BW - 2, 1, '#ece3d9');
  R(c, 1, BH - 2, BW - 2, 1, C.pShade);
  R(c, 42, 3, 16, 2, C.pShade); // finger grip
  // smoked window
  c.clearRect(14, 13, 72, 28);
  R(c, 13, 12, 74, 1, C.ink); R(c, 13, 41, 74, 1, C.ink);
  R(c, 13, 12, 1, 30, C.ink); R(c, 86, 12, 1, 30, C.ink);
  c.fillStyle = 'rgba(48,22,32,0.5)';
  c.fillRect(14, 13, 72, 28);
  c.fillStyle = 'rgba(255,240,225,0.16)';
  for (let i = 0; i < 9; i++) { c.fillRect(20 + i, 14 + i * 3, 2, 3); c.fillRect(30 + i, 14 + i * 3, 1, 3); }
  text(c, 'AUTO STOP', 50 - Math.floor(textW('AUTO STOP') / 2), 50, C.pShade);
  R(c, 14, 57, 72, 1, C.pShade);
}

export function drawKey(c, k, x, y, down, hint) {
  const off = down ? 3 : 0;
  const front = down ? 1 : 4;
  const top = y + off;
  R(c, x, top + 13, 22, front + 1, C.ink);
  R(c, x + 1, top + 14, 20, front, C.keyFront);
  box(c, x, top, 22, 14, hint ? '#7d5d62' : C.keyTop, C.ink, 1);
  R(c, x + 2, top + 1, 18, 1, C.keyHi);
  const ic = ICON[k];
  bmp(c, ic, x + 11 - Math.floor(ic[0].length / 2), top + 5, hint ? '#ffcf7a' : C.icon);
}

// ---------------- Envelope (tucked under the player) ----------------
export const EW = 48, EH = 30;
export function drawEnvelope(c) {
  box(c, 0, 0, EW, EH, C.env, C.envLine, 1);
  R(c, 1, EH - 2, EW - 2, 1, C.envShade);
  // flap V and pocket diagonals
  for (let i = 0; i < 24; i++) {
    const y = Math.round(i * 0.55);
    R(c, i + 1, y + 1, 1, 1, C.envShade);
    R(c, EW - 2 - i, y + 1, 1, 1, C.envShade);
  }
  for (let i = 0; i < 16; i++) {
    R(c, 1 + i, EH - 2 - Math.round(i * 0.6), 1, 1, C.envShade);
  }
  bmp(c, HEART, 8, 8, C.heart);
  R(c, 9, 8, 1, 1, C.heartHi);
}

// ---------------- Room ----------------
const SKY = ['#5b4569', '#6f4c72', '#8a5574', '#a46074', '#bd6f73', '#d1826f', '#e09a70', '#e9b277'];
const BAYER = [0, 2, 3, 1];

export function drawRoom(c, W, H, wallH) {
  const rnd = rng(21);
  // wallpaper
  R(c, 0, 0, W, wallH, '#6b3d47');
  for (let x = 4; x < W; x += 12) R(c, x, 0, 2, wallH, '#724350');
  for (let y = 6; y < wallH; y += 10) for (let x = 10 + ((y / 10) & 1) * 6; x < W; x += 12) R(c, x, y, 1, 1, '#7d4b57');
  R(c, 0, 0, W, 3, '#4f2b35');

  // fairy-light wire (bulbs are animated separately)
  for (let x = 0; x < W; x++) R(c, x, Math.round(lightY(x, W)), 1, 1, '#3a2626');

  // window
  const wx = 20, wy = 30, ww = 86, wh = Math.max(56, wallH - 58);
  const sx0 = wx + 4, sy0 = wy + 4, sw = ww - 8, sh = wh - 8;
  const horizon = sy0 + Math.round(sh * 0.74);
  for (let y = 0; y < sh; y++) {
    const v = (y / (sh - 1)) * (SKY.length - 1);
    const i = Math.min(SKY.length - 2, Math.floor(v));
    const f = v - i;
    for (let x = 0; x < sw; x++) {
      const th = (BAYER[(y & 1) * 2 + (x & 1)] + 0.5) / 4;
      R(c, sx0 + x, sy0 + y, 1, 1, f > th ? SKY[i + 1] : SKY[i]);
    }
  }
  // low sun
  const sunX = sx0 + Math.round(sw * 0.66);
  disc(c, sunX, horizon + 1, 8, '#f3cf98', [sx0, sy0, sx0 + sw, horizon + 1]);
  disc(c, sunX, horizon + 1, 6, '#f8e1b6', [sx0, sy0, sx0 + sw, horizon + 1]);
  // wispy clouds
  for (let i = 0; i < 7; i++) {
    const cy = sy0 + 4 + Math.round(rnd() * sh * 0.55);
    const cx = sx0 + Math.round(rnd() * sw);
    const len = 8 + Math.round(rnd() * 18);
    const col = cy < sy0 + sh * 0.35 ? '#8f5a78' : '#e7a487';
    for (let x = Math.max(sx0, cx); x < Math.min(sx0 + sw, cx + len); x++) R(c, x, cy, 1, 1, col);
  }
  // city silhouette, two layers
  for (const [col, hmin, hmax, lit] of [['#7a4a66', 6, 16, false], ['#4d2f48', 3, 11, true]]) {
    let x = sx0;
    while (x < sx0 + sw) {
      const bw = 5 + Math.floor(rnd() * 9);
      const bhgt = hmin + Math.floor(rnd() * (hmax - hmin));
      const top = sy0 + sh - bhgt;
      R(c, x, top, Math.min(bw, sx0 + sw - x), bhgt, col);
      if (lit) for (let yy = top + 2; yy < sy0 + sh - 1; yy += 2) for (let xx = x + 1; xx < Math.min(x + bw - 1, sx0 + sw); xx += 2) if (rnd() < 0.16) R(c, xx, yy, 1, 1, '#f2c27a');
      x += bw;
    }
  }
  // frame and mullions
  const frame = '#8b5a3c', frameHi = '#a8714b';
  R(c, wx, wy, ww, 4, frame); R(c, wx, wy + wh - 4, ww, 4, frame);
  R(c, wx, wy, 4, wh, frame); R(c, wx + ww - 4, wy, 4, wh, frame);
  R(c, wx + ww / 2 - 1, wy, 2, wh, frame);
  R(c, wx, wy + Math.round(wh * 0.42), ww, 2, frame);
  R(c, wx + 1, wy + 1, ww - 2, 1, frameHi);
  R(c, wx - 1, wy - 1, ww + 2, 1, '#3e2228'); R(c, wx - 1, wy + wh, ww + 2, 1, '#3e2228');
  R(c, wx - 1, wy, 1, wh, '#3e2228'); R(c, wx + ww, wy, 1, wh, '#3e2228');
  // sill
  R(c, wx - 5, wy + wh, ww + 10, 3, '#b07a52');
  R(c, wx - 5, wy + wh + 3, ww + 10, 2, '#7d4c31');
  R(c, wx - 5, wy + wh + 5, ww + 10, 1, '#3e2228');

  // curtain rod and curtains
  R(c, wx - 15, wy - 8, ww + 30, 2, '#4a2d27');
  R(c, wx - 17, wy - 9, 3, 4, '#c9965f'); R(c, wx + ww + 14, wy - 9, 3, 4, '#c9965f');
  const cTop = wy - 6, cBot = wy + wh + 10, tieY = wy + Math.round(wh * 0.6);
  for (let y = cTop; y < cBot; y++) {
    let w;
    if (y < tieY) w = Math.round(17 - 9 * ((y - cTop) / (tieY - cTop)) ** 1.6);
    else w = Math.round(8 + 7 * Math.sqrt((y - tieY) / (cBot - tieY)));
    for (let k = 0; k < w; k++) {
      const col = k % 4 === 0 ? '#cf9f80' : k % 4 === 1 ? '#f1d2b0' : '#e6bf9b';
      R(c, wx - 10 + k, y, 1, 1, col);
      R(c, wx + ww + 9 - k, y, 1, 1, col);
    }
    R(c, wx - 10 + w, y, 1, 1, '#9a6553');
    R(c, wx + ww + 9 - w, y, 1, 1, '#9a6553');
  }
  R(c, wx - 10, tieY, 10, 2, '#b85b55'); R(c, wx + ww, tieY, 10, 2, '#b85b55');

  // shelves
  const shx = 128, shw = 104;
  const s1 = Math.round(wallH * 0.40), s2 = Math.round(wallH * 0.74);
  for (const sy of [s1, s2]) {
    R(c, shx + 2, sy + 6, shw - 2, 2, 'rgba(30,10,20,0.35)');
    R(c, shx, sy, shw, 2, '#c08658');
    R(c, shx, sy + 2, shw, 3, '#8a5636');
    R(c, shx, sy + 5, shw, 1, '#3e2228');
    for (const bx of [shx + 8, shx + shw - 12]) for (let i = 0; i < 5; i++) R(c, bx, sy + 6 + i, 5 - i, 1, '#5a3a2c');
  }

  // upper shelf: cassette cases, books, plant, polaroid
  const caseCols = ['#e0aa4c', '#6f9a8f', '#d8707a'];
  caseCols.forEach((col, i) => {
    const y = s1 - 4 * (i + 1);
    box(c, 132 + i, y, 22, 4, '#d9d2cf', C.ink, 1);
    R(c, 134 + i, y + 1, 18, 2, col);
  });
  const books = [['#5d7f86', 4, 17], ['#c98b4f', 3, 15], ['#8e4d5c', 4, 18], ['#d6b47c', 3, 14], ['#6b5a8a', 4, 16]];
  let bx = 160;
  for (const [col, w, h] of books) {
    R(c, bx, s1 - h, w, h, C.ink);
    R(c, bx + 1, s1 - h + 1, w - 2 < 1 ? 1 : w - 1, h - 1, col);
    R(c, bx + 1, s1 - h + 3, w - 1, 1, 'rgba(255,235,200,0.35)');
    bx += w;
  }
  // potted plant
  box(c, 186, s1 - 8, 11, 8, '#c8623f', C.ink, 1);
  R(c, 186, s1 - 8, 11, 2, '#d97a52');
  const leaves = [[188, -14, 2, 6], [191, -17, 2, 9], [194, -13, 2, 5], [186, -11, 3, 2], [195, -10, 3, 2], [189, -16, 1, 2], [193, -15, 1, 2]];
  for (const [lx, ly, lw, lh] of leaves) R(c, lx, s1 + ly, lw, lh, '#6f8f5a');
  R(c, 191, s1 - 17, 1, 6, '#93ad6c');
  R(c, 188, s1 - 14, 1, 3, '#93ad6c');
  // polaroid leaning
  box(c, 206, s1 - 16, 14, 16, '#f4eee4', C.ink, 1);
  R(c, 208, s1 - 14, 10, 9, '#e9a07c');
  R(c, 208, s1 - 9, 10, 4, '#8a5574');
  R(c, 214, s1 - 12, 2, 2, '#fbe5b9');

  // lower shelf: diet cola can
  const cx = 134, cTopY = s2 - 16;
  R(c, cx, cTopY, 9, 16, C.ink);
  R(c, cx + 1, cTopY + 1, 7, 14, '#d9dde1');
  R(c, cx + 1, cTopY + 1, 7, 1, '#9aa0a6');
  R(c, cx + 1, cTopY + 14, 7, 1, '#9aa0a6');
  R(c, cx + 2, cTopY + 2, 1, 12, '#f6f8fa');
  R(c, cx + 6, cTopY + 2, 2, 12, '#aeb4bb');
  for (let i = 0; i < 7; i++) R(c, cx + 1 + i, cTopY + 9 - Math.round(i * 0.5), 1, 2, '#c8102e');
  R(c, cx + 2, cTopY + 5, 4, 1, '#2a2a2e');
  R(c, cx + 3, cTopY + 11, 3, 1, '#2a2a2e');

  // jewelry dish with gold bracelets
  const dx = 148, dw = 28;
  const gold = '#f0c55a', goldSh = '#b8862a';
  // three thin bangles standing in the dish, plus one lying across the front
  ring(c, dx + 7, s2 - 8, 4, gold, goldSh);
  ring(c, dx + 14, s2 - 10, 4, '#f6d77e', goldSh);
  ring(c, dx + 21, s2 - 8, 4, gold, goldSh);
  R(c, dx, s2 - 5, dw, 1, C.ink);
  R(c, dx, s2 - 4, dw, 1, '#f2d3c9');
  for (let i = 0; i < 4; i++) {
    R(c, dx + i, s2 - 3 + i, dw - 2 * i, 1, i === 3 ? '#c98f86' : '#e7b4a8');
    R(c, dx + i - 1, s2 - 3 + i, 1, 1, C.ink);
    R(c, dx + dw - i, s2 - 3 + i, 1, 1, C.ink);
  }
  R(c, dx + 3, s2 - 2, dw - 6, 1, '#e0b04a');
  for (let i = 0; i < 6; i++) R(c, dx + dw - 2 + i, s2 - 4 + (i % 2), 1, 1, gold); // chain draped over the rim

  // wired earbuds: coil on the shelf, cord dangling over the edge
  const ex = 186;
  const coil = [[0, -2], [1, -3], [2, -3], [3, -3], [4, -2], [5, -1], [4, 0], [3, 0], [2, -1], [6, -3], [7, -4], [8, -4], [9, -3], [10, -2], [9, -1], [8, -1], [11, -1], [12, -1], [13, -1], [14, -1]];
  for (const [ox, oy] of coil) R(c, ex + ox, s2 + oy, 1, 1, '#eeeae2');
  const dropX = ex + 15;
  for (let y = s2; y < s2 + 13; y++) R(c, dropX + (y > s2 + 6 ? 1 : 0), y, 1, 1, '#eeeae2');
  for (let i = 0; i < 9; i++) {
    R(c, dropX + 1 - Math.round(i * 0.5), s2 + 13 + i, 1, 1, '#eeeae2');
    R(c, dropX + 1 + Math.round(i * 0.6), s2 + 13 + i, 1, 1, '#eeeae2');
  }
  for (const [bx2, by2] of [[dropX - 5, s2 + 22], [dropX + 4, s2 + 22]]) {
    R(c, bx2, by2, 4, 4, C.ink);
    R(c, bx2 + 1, by2, 2, 3, '#f7f4ee');
    R(c, bx2, by2 + 1, 4, 2, '#f7f4ee');
    R(c, bx2 + 2, by2 + 2, 1, 1, '#b9b3ab');
  }
  // small framed heart on the wall between window and shelves
  box(c, 113, wallH - 40, 11, 13, '#c9965f', C.ink, 1);
  R(c, 115, wallH - 38, 7, 9, '#f3e2c4');
  bmp(c, HEART, 116, wallH - 36, C.heart);

  // ---- table (seen from above) ----
  const ty0 = wallH;
  const planks = ['#a55f3a', '#9d5835', '#a96339'];
  let pi = 0;
  for (let y = ty0; y < H; y += 14, pi++) {
    const ph = Math.min(14, H - y);
    R(c, 0, y, W, ph, planks[pi % 3]);
    R(c, 0, y, W, 1, '#6a3522');
    R(c, 0, y + 1, W, 1, '#b8703f');
    const joint = Math.floor(rnd() * (W - 40)) + 20;
    R(c, joint, y, 1, ph, '#6a3522');
    for (let i = 0; i < 16; i++) {
      const gx = Math.floor(rnd() * W), gy = y + 3 + Math.floor(rnd() * Math.max(1, ph - 4));
      R(c, gx, gy, 4 + Math.floor(rnd() * 14), 1, rnd() < 0.6 ? '#8f4c2d' : '#b46d3e');
    }
    if (rnd() < 0.5) {
      const kx = Math.floor(rnd() * (W - 10)), ky = y + 4 + Math.floor(rnd() * 6);
      R(c, kx, ky, 4, 2, '#7a3f25'); R(c, kx + 1, ky - 1, 2, 1, '#8f4c2d'); R(c, kx + 1, ky + 2, 2, 1, '#8f4c2d');
    }
  }
  // contact shadow where the table meets the wall
  c.fillStyle = 'rgba(30,10,15,0.45)'; c.fillRect(0, ty0, W, 2);
  c.fillStyle = 'rgba(30,10,15,0.2)'; c.fillRect(0, ty0 + 2, W, 3);
}

// 1px circle outline (midpoint algorithm): lit on the upper-left, shaded on the lower-right.
function ring(c, cx, cy, r, col, sh) {
  let x = r, y = 0, err = 1 - r;
  const plot = (px, py) => R(c, cx + px, cy + py, 1, 1, px + py > 0 ? sh : col);
  while (x >= y) {
    plot(x, y); plot(y, x); plot(-y, x); plot(-x, y);
    plot(-x, -y); plot(-y, -x); plot(y, -x); plot(x, -y);
    y++;
    if (err < 0) err += 2 * y + 1;
    else { x--; err += 2 * (y - x) + 1; }
  }
  R(c, cx - 2, cy - r, 2, 1, '#fff0c0');
}

export function lightY(x, W) {
  const half = W / 4;
  const mid = x < W / 2 ? half : W / 2 + half;
  const u = (x - mid) / half;
  return 7 + 9 * (1 - u * u);
}

export function drawLightOverlay(c, W, H, wallH) {
  c.clearRect(0, 0, W, H);
  const gx = 63, gy = wallH * 0.55;
  const warm = c.createRadialGradient(gx, gy, 8, gx, gy, 240);
  warm.addColorStop(0, 'rgba(255,190,120,0.22)');
  warm.addColorStop(0.5, 'rgba(255,170,110,0.08)');
  warm.addColorStop(1, 'rgba(255,170,110,0)');
  c.fillStyle = warm;
  c.fillRect(0, 0, W, H);
  const vg = c.createRadialGradient(W / 2, H * 0.55, H * 0.3, W / 2, H * 0.55, H * 0.85);
  vg.addColorStop(0, 'rgba(30,8,20,0)');
  vg.addColorStop(1, 'rgba(30,8,20,0.5)');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
}

// Large envelope pieces for the letter overlay (scaled up with CSS).
export function envelopeImages() {
  const w = 64, h = 40;
  const [back, b] = mk(w, h);
  box(b, 0, 0, w, h, '#d6b88f', C.envLine, 1);
  R(b, 1, 1, w - 2, 3, '#c3a37b');

  const [front, f] = mk(w, h);
  for (let y = 0; y < h; y++) {
    const notch = y < 20 ? Math.round((20 - y) * 1.6) : 0; // V opening at the top
    const x0 = 0, x1 = w;
    for (let x = x0; x < x1; x++) {
      const inV = y < 20 && Math.abs(x - (w - 1) / 2) < notch;
      if (inV) continue;
      const edge = x === 0 || x === w - 1 || y === h - 1;
      f.fillStyle = edge ? C.envLine : C.env;
      f.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 32; i++) {
    const y = h - 2 - Math.round(i * 0.55);
    R(f, 1 + i, y, 1, 1, C.envShade);
    R(f, w - 2 - i, y, 1, 1, C.envShade);
  }
  for (let y = 0; y < 20; y++) {
    const notch = Math.round((20 - y) * 1.6);
    R(f, Math.round((w - 1) / 2 - notch), y, 1, 1, C.envLine);
    R(f, Math.round((w - 1) / 2 + notch), y, 1, 1, C.envLine);
  }

  const [flap, fl] = mk(w, 26);
  for (let y = 0; y < 26; y++) {
    const half = Math.round((26 - y) * 1.23);
    for (let x = 0; x < w; x++) {
      const d = Math.abs(x - (w - 1) / 2);
      if (d > half) continue;
      fl.fillStyle = d > half - 1 || y === 0 ? C.envLine : y < 2 ? '#f8ebd3' : '#efdbb8';
      fl.fillRect(x, y, 1, 1);
    }
  }
  // wax heart seal at the tip
  disc(fl, 32, 19, 4, '#b8323f');
  bmp(fl, HEART, 30, 17, '#e25560');
  R(fl, 31, 17, 1, 1, '#f39aa0');

  return { back: back.toDataURL(), front: front.toDataURL(), flap: flap.toDataURL() };
}
