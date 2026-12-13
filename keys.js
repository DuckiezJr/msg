// Key pair, signatures and the 20-character recovery code.
const EC = { name: 'ECDSA', namedCurve: 'P-256' };
const SIGN = { name: 'ECDSA', hash: 'SHA-256' };
const bytes = text => new TextEncoder().encode(text);
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

async function codeKey(code, salt) {
  const base = await crypto.subtle.importKey('raw', bytes(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const privateKey = raw => crypto.subtle.importKey('pkcs8', raw, EC, false, ['sign']);

async function newAccount() {
  const pair = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']);
  const code = [...crypto.getRandomValues(new Uint8Array(20))].map(n => ABC[n % 32]).join('');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const raw = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  const locked = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await codeKey(code, salt), raw);
  return {
    code,
    key: await privateKey(raw),
    pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)),
    backup: { salt: b64(salt), iv: b64(iv), data: b64(locked) }
  };
}
async function unlock(backup, code) {
  const key = await codeKey(code, unb64(backup.salt));
  return privateKey(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(backup.iv) }, key, unb64(backup.data)));
}
const sign = async (key, text) => b64(await crypto.subtle.sign(SIGN, key, bytes(text)));
async function check(pub, sig, text) {
  const key = await crypto.subtle.importKey('raw', unb64(pub), EC, false, ['verify']);
  return crypto.subtle.verify(SIGN, key, unb64(sig), bytes(text));
}
