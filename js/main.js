import { sfx, initAudio, setMotor, setSqueal } from './sfx.js';
import * as vault from './vault.js';
import {
  TW, TH, PW, PH, BW, BH, EW, EH, KEYS, C,
  mk, R, drawTape, drawPlayerStatic, drawBay, drawDoor, drawKey, drawEnvelope,
  drawRoom, drawLightOverlay, envelopeImages, lightY,
} from './art.js';

const $ = (s) => document.querySelector(s);
const cvs = $('#scene');
const g = cvs.getContext('2d');

const W = 240;
let H = 426;
let cssScale = 1;
const L = {};
let T = 0;
let active = false;

// ---------- cached layers ----------
const [bgCv, bgc] = mk(W, H);
const [lightCv, lc] = mk(W, H);
const [playerCv, pc] = mk(PW, PH);
const [bayCv, bc] = mk(BW, BH);
const [doorCv, dc] = mk(BW, BH);
const [tapeCv, tc] = mk(TW, TH);
const [envCv, ec] = mk(EW, EH);
drawPlayerStatic(pc);
drawBay(bc);
drawDoor(dc);
drawEnvelope(ec);

// ---------- state ----------
const sides = {
  A: { url: null, dur: 0, pos: 0, ready: false },
  B: { url: null, dur: 0, pos: 0, ready: false },
};
const deck = { tapeIn: false, side: 'A', mode: 'stop', paused: false, waiting: false, busy: false };
const door = { t: 0, anim: null };
const tape = { x: 0, y: 0, side: 'A', anim: null, flip: null, lift: 0 };
const keyFlash = {};
let hintUntil = 0;
let reelAng = 0;
let drag = null;
let letterRead = false;
let envOut = false;

const audio = new Audio();
audio.preload = 'auto';
audio.playsInline = true;
audio.preservesPitch = false;
audio.mozPreservesPitch = false;
audio.webkitPreservesPitch = false;
let audioSide = null;
let playToken = 0;
let ramp = null;

// ---------- layout ----------
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const aspect = Math.min(2.17, Math.max(1.6, vh / vw));
  H = Math.round(W * aspect);
  let s = Math.min(vw / W, vh / H);
  const dpr = window.devicePixelRatio || 1;
  const snapped = Math.floor(s * dpr) / dpr;
  if (snapped >= s * 0.92) s = snapped;
  cssScale = s;
  cvs.width = W; cvs.height = H;
  cvs.style.width = `${W * s}px`;
  cvs.style.height = `${H * s}px`;
  g.imageSmoothingEnabled = false;
  for (const c of [bgCv, lightCv]) { c.width = W; c.height = H; }
  bgc.imageSmoothingEnabled = false;

  L.wallH = Math.round(H * 0.33);
  const tableH = H - L.wallH;
  const free = tableH - PH - (TH + 16);
  L.px = Math.round((W - PW) / 2);
  L.py = L.wallH + Math.max(8, Math.round(free * 0.45));
  L.bx = L.px + 18;
  L.by = L.py + 60;
  L.seat = { x: L.bx + 4, y: L.by + 4 };
  L.home = { x: Math.round((W - TW) / 2) + 14, y: Math.min(H - TH - 6, L.py + PH + 10) };
  L.env = { x: L.px - 30, y: L.py + 96 };
  L.keyY = L.py + 140;

  drawRoom(bgc, W, H, L.wallH);
  drawLightOverlay(lc, W, H, L.wallH);
  if (!deck.tapeIn && !tape.anim) { tape.x = L.home.x; tape.y = L.home.y; }
}
window.addEventListener('resize', resize);
resize();

// ---------- helpers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutBack = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const easeInQuad = (k) => k * k;
const easeOutCubic = (k) => 1 - (1 - k) ** 3;
function overlap(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? (w * h) / (a.w * a.h) : 0;
}
const tapeRect = () => ({ x: tape.x, y: tape.y, w: TW, h: TH });
const bayRect = () => ({ x: L.bx, y: L.by, w: BW, h: BH });
const playerRect = () => ({ x: L.px, y: L.py, w: PW, h: PH });
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
const doorOpen = () => door.t === 1 && !door.anim;
const doorClosed = () => door.t === 0 && !door.anim;
const tapeFree = () => !deck.tapeIn && !tape.anim;

// ---------- audio transport ----------
function once(el, ev) { return new Promise((r) => el.addEventListener(ev, r, { once: true })); }

function rampRate(from, to, dur, then) {
  ramp = { from, to, dur, t: 0, then };
  try { audio.playbackRate = from; } catch (e) { /* ignore */ }
}

async function audioStart() {
  const side = deck.side;
  const s = sides[side];
  const tok = ++playToken;
  ramp = null;
  if (audioSide !== side) {
    audioSide = side;
    audio.src = s.url;
    await once(audio, 'loadedmetadata');
    if (tok !== playToken) return;
  }
  try { audio.currentTime = s.pos; } catch (e) { /* ignore */ }
  rampRate(0.55, 0.55, 0);
  try { await audio.play(); } catch (e) { console.warn(e); }
  if (tok !== playToken) return;
  rampRate(0.55, 1, 0.5);
}

function audioStop(wow) {
  playToken++;
  const s = sides[deck.side];
  if (audio.paused) { ramp = null; return; }
  s.pos = audio.currentTime;
  if (wow) rampRate(audio.playbackRate, 0.5, 0.3, () => audio.pause());
  else { ramp = null; audio.pause(); }
}

audio.addEventListener('ended', () => {
  if (deck.mode === 'play' && audioSide === deck.side) {
    sides[deck.side].pos = sides[deck.side].dur;
    deck.mode = 'stop';
    sfx.keyUp();
  }
});

function startOrWait() {
  if (sides[deck.side].ready) { deck.waiting = false; audioStart(); } else deck.waiting = true;
}

// ---------- deck controls ----------
function flashKey(k, ms = 150) {
  keyFlash[k] = T + ms / 1000;
  setTimeout(() => sfx.keyUp(), ms);
}

function pressKey(k) {
  initAudio();
  if (deck.busy) return;
  sfx.keyDown();
  const ready = deck.tapeIn && doorClosed();
  const s = sides[deck.side];
  switch (k) {
    case 'play': {
      if (!ready) return flashKey(k);
      if (deck.mode === 'play') {
        if (deck.paused) { deck.paused = false; setTimeout(sfx.keyUp, 60); startOrWait(); }
        return;
      }
      if (s.ready && s.pos >= s.dur - 0.3) return flashKey(k); // at the end: auto-stop pops it back up
      if (deck.mode !== 'stop') setTimeout(sfx.keyUp, 60);
      if (deck.paused) setTimeout(sfx.keyUp, 90);
      deck.mode = 'play';
      deck.paused = false;
      startOrWait();
      return;
    }
    case 'pause': {
      deck.paused = !deck.paused;
      if (!deck.paused) setTimeout(sfx.keyUp, 60);
      if (deck.mode === 'play' && !deck.waiting) {
        if (deck.paused) audioStop(true); else audioStart();
      }
      return;
    }
    case 'ff':
    case 'rew': {
      if (!ready) return flashKey(k);
      if (deck.mode === k) return;
      if (deck.mode === 'play') audioStop(false);
      if (deck.mode !== 'stop' || deck.paused) setTimeout(sfx.keyUp, 60);
      deck.mode = k;
      deck.paused = false;
      deck.waiting = false;
      return;
    }
    case 'eject':
      eject();
  }
}

function eject() {
  if (door.anim || tape.anim) { keyFlash.eject = T + 0.15; return; }
  const wasActive = deck.mode !== 'stop' || deck.paused;
  if (deck.mode === 'play') audioStop(!deck.paused && !deck.waiting);
  deck.mode = 'stop'; deck.paused = false; deck.waiting = false;
  if (wasActive) setTimeout(sfx.keyUp, 80);
  keyFlash.eject = T + 0.18;
  setTimeout(sfx.keyUp, 180);
  if (door.t === 0) {
    openDoor();
    if (deck.tapeIn) setTimeout(popTape, 170);
  } else if (door.t === 1 && !deck.tapeIn) {
    closeDoor();
  }
}

function openDoor() {
  door.anim = { from: door.t, to: 1, t: 0, dur: 0.4 };
  sfx.doorOpen();
}

function closeDoor(done) {
  door.anim = { from: door.t, to: 0, t: 0, dur: 0.2, done: () => { sfx.doorClose(); if (done) done(); } };
}

function popTape() {
  deck.tapeIn = false;
  tape.side = deck.side;
  tape.x = L.seat.x; tape.y = L.seat.y;
  sfx.insert();
  moveTape(L.home.x, L.home.y, 0.5, 18, () => sfx.drop());
}

function moveTape(x, y, dur, hop, done) {
  tape.anim = { fx: tape.x, fy: tape.y, tx: x, ty: y, t: 0, dur, hop, done };
}

function insertTape() {
  deck.busy = true;
  moveTape(L.seat.x, L.seat.y, 0.14, 0, () => {
    deck.tapeIn = true;
    deck.side = tape.side;
    sfx.insert();
    setTimeout(() => closeDoor(() => setTimeout(() => {
      deck.busy = false;
      pressKey('play');
    }, 280)), 260);
  });
}

function dropTape() {
  const tr = tapeRect();
  if (doorOpen() && overlap(tr, bayRect()) > 0.35) return insertTape();
  if (overlap(tr, playerRect()) > 0.3) {
    if (!doorOpen()) { sfx.deny(); hintUntil = T + 1.6; } else sfx.drop();
    return moveTape(L.home.x, L.home.y, 0.35, 6, () => sfx.drop());
  }
  sfx.drop();
}

function flipTape() {
  if (tape.flip) return;
  tape.flip = { t: 0, swapped: false };
  sfx.flip();
}

// ---------- update ----------
function update(dt) {
  if (door.anim) {
    const a = door.anim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    door.t = a.from + (a.to - a.from) * (a.to > a.from ? easeOutBack(k) : easeInQuad(k));
    if (k >= 1) { door.t = a.to; door.anim = null; if (a.done) a.done(); }
  }
  if (tape.anim) {
    const a = tape.anim;
    a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    const e = easeOutCubic(k);
    tape.x = a.fx + (a.tx - a.fx) * e;
    tape.y = a.fy + (a.ty - a.fy) * e - Math.sin(k * Math.PI) * a.hop;
    tape.lift = Math.sin(k * Math.PI) * a.hop * 0.4;
    if (k >= 1) { tape.anim = null; tape.lift = 0; tape.x = a.tx; tape.y = a.ty; if (a.done) a.done(); }
  }
  if (tape.flip) {
    tape.flip.t += dt / 0.34;
    if (!tape.flip.swapped && tape.flip.t >= 0.5) { tape.flip.swapped = true; tape.side = tape.side === 'A' ? 'B' : 'A'; }
    if (tape.flip.t >= 1) tape.flip = null;
  }

  const s = sides[deck.side];
  if (deck.tapeIn && deck.mode === 'play') {
    if (deck.waiting && s.ready && !deck.paused) { deck.waiting = false; audioStart(); }
    else if (!deck.waiting && !deck.paused && !audio.paused && audioSide === deck.side) s.pos = audio.currentTime;
  }
  if (deck.tapeIn && (deck.mode === 'ff' || deck.mode === 'rew') && s.ready) {
    const rate = Math.max(12, s.dur / 25);
    s.pos += (deck.mode === 'ff' ? 1 : -1) * rate * dt;
    if (s.pos <= 0 || s.pos >= s.dur) {
      s.pos = clamp(s.pos, 0, s.dur);
      deck.mode = 'stop';
      sfx.keyUp();
    }
  }
  if (ramp) {
    ramp.t += dt;
    const k = ramp.dur ? Math.min(1, ramp.t / ramp.dur) : 1;
    try { audio.playbackRate = ramp.from + (ramp.to - ramp.from) * k; } catch (e) { /* ignore */ }
    if (k >= 1) { const th = ramp.then; ramp = null; if (th) th(); }
  }

  const running = deck.tapeIn && ((deck.mode === 'play' && !deck.paused && !deck.waiting) || deck.mode === 'ff' || deck.mode === 'rew');
  setMotor(running);
  setSqueal(deck.tapeIn && (deck.mode === 'ff' || deck.mode === 'rew'));
  let spd = 0;
  if (running) spd = deck.mode === 'play' ? 2.6 : deck.mode === 'ff' ? 17 : -17;
  reelAng += spd * dt;
}

// ---------- render ----------
const BULB_COLS = ['#ffd38a', '#ffb37a', '#ffe6b0', '#ff9f80'];
function drawLights(c) {
  for (let i = 0, x = 6; x < W; x += 15, i++) {
    const y = Math.round(lightY(x, W)) + 1;
    const b = 0.65 + 0.35 * Math.sin(T * (1.3 + (i % 3) * 0.4) + i * 1.7);
    c.fillStyle = `rgba(255,200,130,${0.12 * b})`;
    c.fillRect(x - 3, y - 2, 8, 8);
    c.fillStyle = `rgba(255,200,130,${0.18 * b})`;
    c.fillRect(x - 1, y - 1, 4, 6);
    c.globalAlpha = 0.55 + 0.45 * b;
    R(c, x, y, 2, 3, BULB_COLS[i % 4]);
    c.globalAlpha = 1;
    R(c, x, y - 1, 2, 1, '#3a2626');
  }
}

function drawLetter(c) {
  if (envOut) return;
  const { x, y } = L.env;
  c.fillStyle = 'rgba(40,12,18,0.3)';
  c.fillRect(x + 2, y + 2, EW, EH);
  c.drawImage(envCv, x, y);
  if (letterRead || !active) return;
  // retro "pick me up" glow + sparkles
  const p = (Math.sin(T * 3.2) + 1) / 2;
  const vis = L.px - x + 1;
  c.fillStyle = `rgba(255,236,170,${0.35 + 0.55 * p})`;
  c.fillRect(x - 1, y - 1, vis + 1, 1);
  c.fillRect(x - 1, y + EH, vis + 1, 1);
  c.fillRect(x - 1, y - 1, 1, EH + 2);
  c.fillStyle = `rgba(255,220,150,${0.18 * p})`;
  c.fillRect(x - 3, y - 3, vis + 3, 2);
  c.fillRect(x - 3, y + EH + 1, vis + 3, 2);
  c.fillRect(x - 3, y - 3, 2, EH + 6);
  const spots = [[x - 6, y - 5], [x + 14, y + EH + 4], [x - 7, y + EH - 6]];
  spots.forEach(([sx, sy], i) => {
    const ph = (T * 1.1 + i / 3) % 1;
    if (ph > 0.55) return;
    const r = ph < 0.18 || ph > 0.4 ? 1 : 2;
    c.fillStyle = '#fff4c8';
    c.fillRect(sx, sy - r, 1, r * 2 + 1);
    c.fillRect(sx - r, sy, r * 2 + 1, 1);
  });
}

function keyIsDown(k) {
  if (keyFlash[k] > T) return true;
  if (k === 'pause') return deck.paused;
  if (k === 'play' || k === 'ff' || k === 'rew') return deck.mode === k;
  return false;
}

function drawDeck(c) {
  c.fillStyle = 'rgba(40,12,18,0.38)';
  c.fillRect(L.px + 4, L.py + 6, PW, PH - 3);
  c.drawImage(playerCv, L.px, L.py);
  c.drawImage(bayCv, L.bx, L.by);
  if (deck.tapeIn) {
    const s = sides[deck.side];
    drawTape(tc, deck.side, reelAng, s.dur ? s.pos / s.dur : 0);
    c.drawImage(tapeCv, L.seat.x, L.seat.y);
  }
  // door rotating on its bottom hinge toward the viewer
  const hinge = L.by + BH;
  const h = Math.round(BH * Math.cos(door.t * (100 * Math.PI) / 180));
  if (h > 0) {
    c.drawImage(doorCv, 0, 0, BW, BH, L.bx, hinge - h, BW, h);
    if (door.t > 0.02) {
      c.fillStyle = `rgba(20,8,14,${0.35 * Math.min(1, door.t * 2)})`;
      c.fillRect(L.bx, hinge - h - 3, BW, 3);
    }
  } else if (h < 0) {
    R(c, L.bx, hinge, BW, -h, C.ink);
    R(c, L.bx + 1, hinge, BW - 2, -h - 1, C.doorInner);
    R(c, L.bx + 6, hinge + 2, BW - 12, 1, '#9e9188');
  }
  // keys
  const hint = hintUntil > T && Math.floor(T * 6) % 2 === 0;
  KEYS.forEach((k, i) => drawKey(c, k, L.px + 9 + i * 24, L.keyY, keyIsDown(k), k === 'eject' && hint));
  // counter and running light
  const s = sides[deck.side];
  const cx = L.px + 10, cy = L.py + 10;
  const blinkLoad = deck.waiting && Math.floor(T * 3) % 2 === 0;
  const digits = deck.tapeIn ? (deck.waiting ? (blinkLoad ? '---' : '   ') : String(Math.floor(s.pos) % 1000).padStart(3, '0')) : '000';
  [...digits].forEach((d, i) => {
    if (d === ' ') return;
    if (d === '-') { R(c, cx + i * 8 + 1, cy + 4, 5, 1, C.count); return; }
    drawSeg(c, d, cx + i * 8, cy);
  });
  const running = deck.tapeIn && ((deck.mode === 'play' && !deck.paused && !deck.waiting) || deck.mode === 'ff' || deck.mode === 'rew');
  R(c, L.px + 28, L.py + 33, 4, 3, C.ink);
  R(c, L.px + 29, L.py + 34, 2, 1, running ? '#ff6a3c' : '#6b2a25');
  if (running) { c.fillStyle = 'rgba(255,110,60,0.25)'; c.fillRect(L.px + 26, L.py + 31, 8, 7); }
}

// 5x9 seven-segment style digits for the counter
const SEG = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd',
};
function drawSeg(c, d, x, y) {
  const on = SEG[d] || '';
  const col = C.count;
  if (on.includes('a')) R(c, x + 1, y, 4, 1, col);
  if (on.includes('g')) R(c, x + 1, y + 4, 4, 1, col);
  if (on.includes('d')) R(c, x + 1, y + 8, 4, 1, col);
  if (on.includes('f')) R(c, x, y + 1, 1, 3, col);
  if (on.includes('b')) R(c, x + 5, y + 1, 1, 3, col);
  if (on.includes('e')) R(c, x, y + 5, 1, 3, col);
  if (on.includes('c')) R(c, x + 5, y + 5, 1, 3, col);
}

function drawFreeTape(c) {
  if (deck.tapeIn) return;
  const s = sides[tape.side];
  drawTape(tc, tape.side, 0, s.dur ? s.pos / s.dur : 0);
  const lifted = drag ? 3 : 0;
  const flipLift = tape.flip ? Math.sin(tape.flip.t * Math.PI) * 5 : 0;
  const lift = lifted + flipLift + tape.lift;
  const sx = tape.flip ? Math.abs(Math.cos(tape.flip.t * Math.PI)) : 1;
  const w = Math.max(2, Math.round(TW * sx));
  const x = Math.round(tape.x + (TW - w) / 2);
  const y = Math.round(tape.y - lift);
  c.fillStyle = `rgba(40,12,18,${0.38 - Math.min(0.15, lift * 0.02)})`;
  c.fillRect(Math.round(tape.x + (TW - w) / 2) + 2 + Math.round(lift * 0.6), Math.round(tape.y) + 3 + Math.round(lift * 0.4), w, TH - 1);
  c.drawImage(tapeCv, 0, 0, TW, TH, x, y, w, TH);
}

function render() {
  g.drawImage(bgCv, 0, 0);
  drawLights(g);
  drawLetter(g);
  drawDeck(g);
  drawFreeTape(g);
  g.drawImage(lightCv, 0, 0);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  T += dt;
  update(dt);
  render();
  if (!active) drawLogo();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') window.__dbg = { deck, door, tape, sides, L, audio, tick: (dt) => { T += dt; update(dt); } };

// ---------- input ----------
function toLogical(e) {
  const r = cvs.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
function hitTape(p) { return tapeFree() && inRect(p, { x: tape.x - 3, y: tape.y - 3, w: TW + 6, h: TH + 6 }); }
function hitKey(p) {
  for (let i = 0; i < KEYS.length; i++) {
    if (inRect(p, { x: L.px + 8 + i * 24, y: L.keyY - 6, w: 24, h: 26 })) return KEYS[i];
  }
  return null;
}
function hitLetter(p) {
  return !envOut && inRect(p, { x: L.env.x - 5, y: L.env.y - 5, w: L.px - L.env.x + 8, h: EH + 10 });
}

cvs.addEventListener('pointerdown', (e) => {
  if (!active || letterOpen) return;
  initAudio();
  const p = toLogical(e);
  if (hitTape(p)) {
    drag = { ox: p.x - tape.x, oy: p.y - tape.y, sx: p.x, sy: p.y, t: performance.now(), moved: false, id: e.pointerId };
    try { cvs.setPointerCapture(e.pointerId); } catch (err) { /* synthetic or already-released pointer */ }
    sfx.pick();
    return;
  }
  const k = hitKey(p);
  if (k) return pressKey(k);
  if (doorOpen() && !deck.tapeIn && !deck.busy && inRect(p, bayRect())) {
    sfx.keyUp();
    return closeDoor();
  }
  if (hitLetter(p)) openLetter();
});

cvs.addEventListener('pointermove', (e) => {
  const p = toLogical(e);
  if (drag && e.pointerId === drag.id) {
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 3) drag.moved = true;
    tape.x = clamp(p.x - drag.ox, -12, W - TW + 12);
    tape.y = clamp(p.y - drag.oy, L.wallH - 24, H - TH + 4);
    return;
  }
  if (!active || e.pointerType !== 'mouse') return;
  let cur = 'default';
  if (hitTape(p)) cur = 'grab';
  else if (hitKey(p) || hitLetter(p) || (doorOpen() && !deck.tapeIn && inRect(p, bayRect()))) cur = 'pointer';
  cvs.style.cursor = cur;
});

function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (!d.moved && performance.now() - d.t < 400) flipTape();
  else dropTape();
}
cvs.addEventListener('pointerup', endDrag);
cvs.addEventListener('pointercancel', endDrag);

// ---------- start screen + password ----------
const startEl = $('#start');
const logo = $('#logo');
const logoCtx = logo.getContext('2d');
let logoAng = 0;
function drawLogo() {
  logoAng += 0.03;
  drawTape(logoCtx, 'A', logoAng, 0.35);
}

$('#pressStart').addEventListener('click', () => {
  initAudio();
  sfx.blip();
  const btn = $('#pressStart');
  btn.classList.add('fast');
  setTimeout(() => {
    btn.hidden = true;
    $('#pwForm').hidden = false;
    $('#pw').focus();
  }, 500);
});

$('#pwForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  initAudio();
  primeAudio();
  const input = $('#pw');
  const msg = $('#pwMsg');
  const pw = input.value;
  if (!pw) return;
  msg.textContent = 'CHECKING...';
  msg.className = '';
  $('#pwForm button').disabled = true;
  try {
    const letter = await vault.unlock(pw);
    $('#letterText').dataset.full = letter;
    msg.textContent = '';
    sfx.chime();
    input.blur();
    startEl.classList.add('out');
    setTimeout(() => { startEl.remove(); }, 900);
    active = true;
    loadSides();
  } catch (err) {
    sfx.buzz();
    msg.textContent = err.message === 'insecure' ? 'OPEN OVER HTTPS' : 'WRONG PASSWORD';
    msg.className = 'err';
    const form = $('#pwForm');
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
    input.select();
  } finally {
    $('#pwForm button').disabled = false;
  }
});

// iOS only lets media play after a tap, so start (and stop) the element once during one.
function primeAudio() {
  if (audioSide) return;
  audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  audio.play().then(() => audio.pause()).catch(() => {});
}

async function loadSides() {
  for (const name of ['A', 'B']) {
    try {
      const { bytes, mime } = await vault.decrypt(`side${name}`);
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      const probe = new Audio();
      probe.preload = 'metadata';
      probe.src = url;
      await once(probe, 'loadedmetadata');
      let dur = probe.duration;
      if (!isFinite(dur)) dur = 0;
      Object.assign(sides[name], { url, dur, ready: true });
    } catch (err) {
      console.error('could not load side', name, err);
    }
  }
}

// ---------- the letter ----------
let letterOpen = false;
let letterStage = 0; // 0 closed, 1 envelope centered, 2 reading
const letterEl = $('#letter');
const envEl = $('#env');
const sheetEl = $('#sheet');
const imgs = envelopeImages();
$('#envBack').src = imgs.back;
$('#envFront').src = imgs.front;
$('#envFlap').src = imgs.flap;

function sceneEnvRect() {
  const r = cvs.getBoundingClientRect();
  const k = r.width / W;
  return { x: r.left + L.env.x * k, y: r.top + L.env.y * k, w: EW * k, h: EH * k };
}

function flipFrom(rect) {
  const f = envEl.getBoundingClientRect();
  const s = rect.w / f.width;
  const dx = rect.x + rect.w / 2 - (f.left + f.width / 2);
  const dy = rect.y + rect.h / 2 - (f.top + f.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${s})`;
}

function openLetter() {
  letterOpen = true;
  letterStage = 1;
  envOut = true;
  sfx.paper();
  letterEl.hidden = false;
  envEl.className = 'env';
  envEl.style.transition = 'none';
  envEl.style.transform = flipFrom(sceneEnvRect());
  void envEl.offsetWidth;
  envEl.style.transition = '';
  envEl.style.transform = '';
  letterEl.classList.add('show');
}

envEl.addEventListener('click', (e) => {
  e.stopPropagation();
  if (letterStage !== 1) return;
  letterStage = 2;
  sfx.paper();
  envEl.classList.add('open');
  setTimeout(() => envEl.classList.add('flapback'), 230);
  setTimeout(() => {
    envEl.classList.add('away');
    sheetEl.classList.add('show');
    startTyping();
  }, 900);
});

let typer = null;
function startTyping() {
  const p = $('#letterText');
  const full = p.dataset.full || '';
  if (letterRead) { p.textContent = full; return; }
  let i = 0;
  p.textContent = '';
  clearInterval(typer);
  typer = setInterval(() => {
    i += 1;
    p.textContent = full.slice(0, i);
    if (full[i - 1] && full[i - 1].trim() && i % 2) sfx.type();
    if (i >= full.length) { clearInterval(typer); typer = null; }
  }, 28);
}
sheetEl.addEventListener('click', (e) => {
  e.stopPropagation();
  if (typer) { clearInterval(typer); typer = null; $('#letterText').textContent = $('#letterText').dataset.full || ''; }
});

function closeLetter() {
  if (!letterOpen) return;
  if (letterStage === 2) letterRead = true;
  clearInterval(typer); typer = null;
  sfx.paper();
  sheetEl.classList.remove('show');
  envEl.className = 'env';
  letterEl.classList.remove('show');
  envEl.style.transform = flipFrom(sceneEnvRect());
  setTimeout(() => {
    letterEl.hidden = true;
    envOut = false;
    letterOpen = false;
    letterStage = 0;
  }, 450);
}
$('#letterBackdrop').addEventListener('click', closeLetter);
$('#sheetClose').addEventListener('click', (e) => { e.stopPropagation(); closeLetter(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLetter(); });
