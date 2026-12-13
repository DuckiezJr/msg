// Passes requests and chats between online users. Nothing is saved.
const accounts = require('./accounts');
const pending = new Set(); // "requester>owner"

// Keep only known fields, within size limits.
const text = (v, max) => String(v || '').slice(0, max);
const image = (v, max) => typeof v === 'string' && v.length <= max && v.startsWith('data:image/jpeg;base64,') ? v : '';
const clean = (p = {}) => ({
  avatar: image(p.avatar, 20000), banner: image(p.banner, 30000),
  color: text(p.color, 7), pronouns: text(p.pronouns, 20), bio: text(p.bio, 160)
});

module.exports = (ws, m, { online, shares, send }) => {
  const me = ws.user;
  const to = name => {
    const peer = online.get(String(name).toLowerCase());
    if (!peer) send({ t: 'offline', name });
    return peer;
  };
  const pass = (peer, data) => peer.send(JSON.stringify(data));
  const profile = clean(m.profile);
  const card = { from: me, pub: accounts.publicKey(me), profile };

  if (m.t === 'share') send({ t: 'id', id: shares.create(me) });
  if (m.t === 'add') {
    const owner = shares.lookup(m.id, me);
    const peer = to(owner);
    if (!peer) return;
    pending.add(me + '>' + owner);
    pass(peer, { t: 'request', ...card });
  }
  if (m.t === 'accept' && pending.delete(m.to + '>' + me)) {
    const peer = to(m.to);
    if (peer) pass(peer, { t: 'accepted', ...card });
  }
  if (m.t === 'profile') {
    const peer = online.get(String(m.to).toLowerCase());
    if (peer) pass(peer, { t: 'profile', from: me, profile });
  }
  if (m.t === 'msg') {
    const peer = to(m.to);
    if (peer) pass(peer, { t: 'msg', from: me, ts: m.ts, text: m.text, sig: m.sig });
  }
};
