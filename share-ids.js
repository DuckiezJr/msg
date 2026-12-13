// Six-digit share IDs that live for one minute, kept in memory only.
const { randomInt } = require('crypto');
const ids = new Map();    // id -> { name, expires }
const misses = new Map(); // name -> recent wrong guesses
const MINUTE = 60000;

exports.create = name => {
  for (const [id, s] of ids) if (s.expires < Date.now() || s.name === name) ids.delete(id);
  let id;
  do { id = String(randomInt(1000000)).padStart(6, '0'); } while (ids.has(id));
  ids.set(id, { name, expires: Date.now() + MINUTE });
  return id;
};
exports.lookup = (id, by) => {
  const recent = (misses.get(by) || []).filter(t => t > Date.now() - MINUTE);
  if (recent.length >= 5) throw new Error('Too many wrong IDs. Wait a minute.');
  const s = ids.get(String(id));
  if (s && s.expires > Date.now() && s.name !== by) return s.name;
  misses.set(by, [...recent, Date.now()]);
  throw new Error('That ID is wrong or expired. Ask for a new one.');
};
