// Encrypts the private files into assets/vault so they can live in a public repo.
//   node tools/encrypt.mjs
// Reads:  private/letter.txt, private/sideA.(mp3|m4a|wav|ogg), private/sideB.(...)
// Writes: assets/vault/meta.json + *.bin (AES-256-GCM, key from PBKDF2-SHA256)
// The password is asked for interactively (or read from TKL_PASSWORD). It is never written anywhere.
import { webcrypto as crypto } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const priv = path.join(root, 'private');
const out = path.join(root, 'assets', 'vault');
const ITERATIONS = 310000;
const MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', txt: 'text/plain' };

function findFile(base) {
  for (const ext of ['mp3', 'm4a', 'wav', 'ogg', 'txt']) {
    const p = path.join(priv, `${base}.${ext}`);
    if (fs.existsSync(p)) return { p, mime: MIME[ext] };
  }
  throw new Error(`Missing private/${base}.* (looked for mp3, m4a, wav, ogg, txt)`);
}

function askHidden(q) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); };
    rl.question(q, (a) => { rl.close(); process.stdout.write('\n'); resolve(a); });
  });
}

const b64 = (u8) => Buffer.from(u8).toString('base64');

async function main() {
  let pw = process.env.TKL_PASSWORD;
  if (!pw) {
    pw = await askHidden('Password: ');
    const again = await askHidden('Again:    ');
    if (pw !== again) throw new Error('Passwords did not match.');
  }
  if (!pw) throw new Error('Empty password.');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);

  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) fs.unlinkSync(path.join(out, f));

  const meta = { v: 1, iterations: ITERATIONS, salt: b64(salt), files: {} };
  for (const name of ['letter', 'sideA', 'sideB']) {
    const { p, mime } = findFile(name);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = fs.readFileSync(p);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
    // Random file names so nothing about the contents leaks.
    const file = `${b64(crypto.getRandomValues(new Uint8Array(9))).replace(/[+/=]/g, 'x')}.bin`;
    fs.writeFileSync(path.join(out, file), ct);
    meta.files[name] = { file, iv: b64(iv), mime, size: ct.length };
    console.log(`  ${name.padEnd(7)} ${path.basename(p).padEnd(14)} -> ${file}  (${(ct.length / 1048576).toFixed(2)} MB)`);
  }
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 2));
  console.log('Done. Commit assets/vault/ and push.');
}

main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
