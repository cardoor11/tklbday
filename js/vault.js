// Decrypts the files in assets/vault with a key derived from the password.
// Nothing secret lives in the repo: only ciphertext, a random salt and IVs.
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let meta = null;
let key = null;

async function getMeta() {
  if (!meta) {
    const res = await fetch('assets/vault/meta.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('vault missing');
    meta = await res.json();
  }
  return meta;
}

async function fetchBytes(url, size, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch failed: ${url}`);
  if (!res.body || !onProgress) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const out = new Uint8Array(size);
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    out.set(value, got);
    got += value.length;
    onProgress(got / size);
  }
  return got === size ? out : out.slice(0, got);
}

export async function decrypt(name, onProgress) {
  const m = await getMeta();
  const f = m.files[name];
  const data = await fetchBytes(`assets/vault/${f.file}`, f.size, onProgress);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(f.iv) }, key, data);
  return { bytes: plain, mime: f.mime };
}

// Resolves with the letter text, or throws if the password is wrong.
export async function unlock(password) {
  if (!window.crypto || !crypto.subtle) throw new Error('insecure');
  const m = await getMeta();
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: b64d(m.salt), iterations: m.iterations },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try {
    const { bytes } = await decrypt('letter');
    return new TextDecoder().decode(bytes);
  } catch (e) {
    key = null;
    throw new Error('wrong');
  }
}
