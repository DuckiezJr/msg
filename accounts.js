// Stores only usernames, public keys and locked key backups.
const fs = require('fs');
const { subtle } = require('crypto').webcrypto;
const FILE = __dirname + '/data/accounts.json';
const list = new Map(fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : []);
const NAME = /^[\p{L}\p{N}_ ]{2,24}$/u;

async function verify(pub, sig, text) {
  const key = await subtle.importKey('raw', Buffer.from(pub, 'base64'),
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key,
    Buffer.from(sig, 'base64'), Buffer.from(text));
  if (!ok) throw new Error('Could not prove this is your account.');
}
function find(name) {
  const found = list.get(String(name).toLowerCase());
  if (!found) throw new Error('No account has that username.');
  return found;
}
exports.backup = name => {
  const { name: exact, pub, backup } = find(name);
  return { name: exact, pub, backup };
};
exports.login = async (m, nonce) => {
  const a = find(m.name);
  await verify(a.pub, m.sig, nonce);
  return a.name;
};
exports.register = async (m, nonce) => {
  const name = String(m.name).trim();
  if (!NAME.test(name)) throw new Error('Use 2 to 24 letters, numbers, spaces or _.');
  await verify(m.pub, m.sig, nonce);
  if (list.has(name.toLowerCase())) throw new Error('That username is taken. Try another.');
  list.set(name.toLowerCase(), { name, pub: m.pub, backup: m.backup });
  fs.mkdirSync(__dirname + '/data', { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify([...list]));
  return name;
};
exports.publicKey = name => find(name).pub;
