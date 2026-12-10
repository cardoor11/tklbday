// All sound effects are synthesized with the Web Audio API: no sound files needed.
let ctx = null;
let out = null;
let noiseBuf = null;

export function initAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.85;
    const comp = ctx.createDynamicsCompressor();
    out.connect(comp);
    comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') ctx.resume();
}

const now = () => ctx.currentTime;

function envelope(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
}

function noise({ t = now(), dur = 0.05, type = 'bandpass', f = 2000, f2, q = 1, peak = 0.3, a = 0.001 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.frequency.setValueAtTime(f, t);
  if (f2) filt.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
  filt.Q.value = q;
  const g = ctx.createGain();
  envelope(g, t, a, peak, dur);
  src.connect(filt); filt.connect(g); g.connect(out);
  src.start(t, Math.random() * 1.5);
  src.stop(t + a + dur + 0.05);
}

function tone({ t = now(), type = 'sine', f = 440, f2, dur = 0.1, peak = 0.2, a = 0.002 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dur);
  const g = ctx.createGain();
  envelope(g, t, a, peak, dur);
  o.connect(g); g.connect(out);
  o.start(t);
  o.stop(t + a + dur + 0.05);
}

const guard = (fn) => (...args) => { if (ctx) fn(...args); };

export const sfx = {
  // Piano-key clunk going down.
  keyDown: guard(() => {
    const t = now();
    noise({ t, dur: 0.03, f: 2400, q: 0.8, peak: 0.32 });
    tone({ t: t + 0.004, type: 'triangle', f: 170, f2: 70, dur: 0.07, peak: 0.32 });
    noise({ t: t + 0.012, dur: 0.02, type: 'highpass', f: 5200, peak: 0.07 });
  }),
  // Key springing back up.
  keyUp: guard(() => {
    const t = now();
    noise({ t, dur: 0.02, f: 3600, q: 1.2, peak: 0.18 });
    tone({ t, type: 'triangle', f: 260, f2: 150, dur: 0.04, peak: 0.12 });
  }),
  // Spring-loaded door popping open.
  doorOpen: guard(() => {
    const t = now();
    noise({ t, dur: 0.025, f: 3000, peak: 0.3 });
    tone({ t: t + 0.01, type: 'triangle', f: 540, f2: 190, dur: 0.22, peak: 0.08 });
    noise({ t: t + 0.07, dur: 0.02, f: 1800, q: 2, peak: 0.12 });
    noise({ t: t + 0.12, dur: 0.02, f: 1500, q: 2, peak: 0.08 });
    tone({ t: t + 0.16, type: 'sine', f: 120, f2: 60, dur: 0.09, peak: 0.25 });
  }),
  // Door snapping shut.
  doorClose: guard(() => {
    const t = now();
    noise({ t, dur: 0.025, f: 2800, q: 1, peak: 0.4 });
    tone({ t, type: 'triangle', f: 190, f2: 80, dur: 0.08, peak: 0.35 });
    noise({ t: t + 0.01, dur: 0.015, type: 'highpass', f: 6000, peak: 0.1 });
  }),
  // Plastic cassette seating / popping.
  insert: guard(() => {
    const t = now();
    noise({ t, dur: 0.025, f: 1900, q: 2.5, peak: 0.32 });
    tone({ t, type: 'square', f: 320, f2: 210, dur: 0.025, peak: 0.05 });
    noise({ t: t + 0.06, dur: 0.03, f: 1500, q: 2.5, peak: 0.28 });
  }),
  flip: guard(() => {
    const t = now();
    noise({ t, dur: 0.16, f: 700, f2: 3200, q: 0.9, peak: 0.09, a: 0.03 });
    noise({ t: t + 0.18, dur: 0.025, f: 2000, q: 2.5, peak: 0.22 });
  }),
  pick: guard(() => noise({ dur: 0.02, f: 3200, q: 2, peak: 0.1 })),
  // Cassette landing on the wooden table.
  drop: guard(() => {
    const t = now();
    tone({ t, type: 'sine', f: 190, f2: 120, dur: 0.09, peak: 0.28 });
    noise({ t, dur: 0.04, type: 'lowpass', f: 1000, peak: 0.22 });
    noise({ t: t + 0.005, dur: 0.02, f: 2200, q: 2, peak: 0.1 });
  }),
  // Tape bumping against a closed door.
  deny: guard(() => {
    const t = now();
    tone({ t, type: 'triangle', f: 130, f2: 60, dur: 0.12, peak: 0.35 });
    noise({ t, dur: 0.05, type: 'lowpass', f: 700, peak: 0.25 });
  }),
  paper: guard(() => {
    const t = now();
    for (let i = 0; i < 5; i++) {
      noise({ t: t + i * 0.06 + Math.random() * 0.03, dur: 0.04 + Math.random() * 0.05, type: 'highpass', f: 2500 + Math.random() * 2000, peak: 0.04 + Math.random() * 0.04, a: 0.01 });
    }
  }),
  // Retro "you're in" arpeggio.
  chime: guard(() => {
    const t = now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone({ t: t + i * 0.085, type: 'square', f, dur: i === 3 ? 0.4 : 0.1, peak: 0.05 });
    });
  }),
  blip: guard(() => tone({ type: 'square', f: 880, f2: 1320, dur: 0.06, peak: 0.05 })),
  buzz: guard(() => {
    const t = now();
    tone({ t, type: 'square', f: 140, dur: 0.12, peak: 0.06 });
    tone({ t: t + 0.17, type: 'square', f: 110, dur: 0.18, peak: 0.06 });
  }),
  type: guard(() => noise({ dur: 0.012, f: 2400 + Math.random() * 800, q: 1.5, peak: 0.05 })),
};

// ---- Continuous sounds: motor hum + tape hiss, and the rewind/fast-forward squeal ----
let motor = null;
export function setMotor(on) {
  if (!ctx) return;
  if (on && !motor) {
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(out);
    const hiss = ctx.createBufferSource(); hiss.buffer = noiseBuf; hiss.loop = true;
    const hf = ctx.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 5200; hf.Q.value = 0.6;
    const hg = ctx.createGain(); hg.gain.value = 0.25;
    hiss.connect(hf); hf.connect(hg); hg.connect(g);
    const rum = ctx.createBufferSource(); rum.buffer = noiseBuf; rum.loop = true;
    const rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 220;
    const rg = ctx.createGain(); rg.gain.value = 0.9;
    rum.connect(rf); rf.connect(rg); rg.connect(g);
    const hum = ctx.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 58;
    const humg = ctx.createGain(); humg.gain.value = 0.25;
    hum.connect(humg); humg.connect(g);
    hiss.start(); rum.start(); hum.start();
    g.gain.setTargetAtTime(0.045, now(), 0.06);
    motor = { g, nodes: [hiss, rum, hum] };
  } else if (!on && motor) {
    const m = motor;
    motor = null;
    m.g.gain.setTargetAtTime(0.0001, now(), 0.05);
    m.nodes.forEach((n) => n.stop(now() + 0.3));
  }
}

let squeal = null;
export function setSqueal(on) {
  if (!ctx) return;
  if (on && !squeal) {
    const t = now();
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.connect(out);
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(650, t);
    o.frequency.exponentialRampToValueAtTime(1500, t + 1.4);
    const o2 = ctx.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(980, t);
    o2.frequency.exponentialRampToValueAtTime(2300, t + 1.4);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 8.5;
    const lg = ctx.createGain(); lg.gain.value = 28;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 3;
    const og2 = ctx.createGain(); og2.gain.value = 0.4;
    o.connect(bp); o2.connect(og2); og2.connect(bp); bp.connect(g);
    const rush = ctx.createBufferSource(); rush.buffer = noiseBuf; rush.loop = true;
    const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 3000; rf.Q.value = 0.8;
    const rg = ctx.createGain(); rg.gain.value = 0.5;
    rush.connect(rf); rf.connect(rg); rg.connect(g);
    o.start(t); o2.start(t); lfo.start(t); rush.start(t);
    g.gain.setTargetAtTime(0.05, t, 0.08);
    squeal = { g, o, o2, nodes: [o, o2, lfo, rush] };
  } else if (!on && squeal) {
    const s = squeal;
    squeal = null;
    const t = now();
    s.o.frequency.cancelScheduledValues(t);
    s.o.frequency.setTargetAtTime(300, t, 0.06);
    s.o2.frequency.cancelScheduledValues(t);
    s.o2.frequency.setTargetAtTime(450, t, 0.06);
    s.g.gain.setTargetAtTime(0.0001, t, 0.05);
    s.nodes.forEach((n) => n.stop(t + 0.35));
  }
}
