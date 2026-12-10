// Writes stand-in audio + letter into private/ so the site can be tested before the real files exist.
import fs from 'node:fs';
import path from 'node:path';
const priv = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'private');
fs.mkdirSync(priv, { recursive: true });

function wav(notes, bpm, file) {
  const sr = 22050, beat = 60 / bpm;
  const total = notes.reduce((t, n) => t + n[1], 0) * beat;
  const n = Math.ceil(total * sr), pcm = new Int16Array(n);
  let t0 = 0;
  for (const [midi, len] of notes) {
    const f = 440 * 2 ** ((midi - 69) / 12), dur = len * beat;
    if (midi > 0) for (let i = 0; i < dur * 1.6 * sr; i++) {
      const t = i / sr, idx = Math.floor((t0 + t) * sr);
      if (idx >= n) break;
      const env = Math.exp(-t * 3.2) * Math.min(1, t * 200);
      pcm[idx] += 5200 * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t));
    }
    t0 += dur;
  }
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  Buffer.from(pcm.buffer).copy(buf, 44);
  fs.writeFileSync(path.join(priv, file), buf);
}
// Side A: a little music-box tune. Side B: a slower, different one.
const A = [[72,1],[76,1],[79,1],[76,1],[74,1],[77,1],[81,2],[79,1],[76,1],[72,1],[74,1],[76,4]];
const B = [[67,2],[71,1],[74,1],[72,2],[69,2],[65,2],[69,1],[72,1],[71,4],[0,1],[64,1],[67,1],[71,1],[69,4]];
wav([].concat(A, A, A, A), 112, 'sideA.wav');
wav([].concat(B, B, B), 84, 'sideB.wav');
if (!fs.existsSync(path.join(priv, 'letter.txt'))) fs.writeFileSync(path.join(priv, 'letter.txt'), 'text');
console.log('Placeholders written to private/');
