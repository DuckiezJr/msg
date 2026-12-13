// Connection, sign-up and server events.
let ws, me, nonce, draft, timer;
const send = m => ws.send(JSON.stringify(m));
const say = text => { $('status').textContent = text; };
const show = () => {
  $('setup').hidden = !!me;
  $('app').hidden = !me;
  if (me) { $('me').textContent = me.name; drawFriends(); }
};

function connect() {
  ws = new WebSocket(SERVER_URL || location.origin.replace(/^http/, 'ws'));
  let queue = Promise.resolve();
  ws.onmessage = e => { queue = queue.then(() => handle(JSON.parse(e.data))).catch(err => say(err.message)); };
  ws.onclose = () => { say('Can’t reach the server. Retrying…'); setTimeout(connect, 3000); };
}
const on = {
  async hello(m) {
    nonce = m.nonce;
    say(me ? 'Signing in…' : 'Ready to set up.');
    if (me) send({ t: 'login', name: me.name, sig: await sign(me.key, nonce) });
  },
  async ready() {
    if (draft) {
      me = draft.me;
      await save('me', me);
      if (draft.code) alert('Write down your recovery code. It is shown only once:\n\n' + draft.code);
      draft = null;
    }
    show();
    say('Online');
  },
  async backup(m) {
    const key = await unlock(m.backup, $('code').value.trim().toUpperCase())
      .catch(() => { throw new Error('That recovery code does not match.'); });
    draft = { me: { name: m.name, key, profile: profile() } };
    send({ t: 'login', name: m.name, sig: await sign(key, nonce) });
  },
  error(m) { draft = null; say(m.msg); },
  offline(m) { say(m.name + ' is offline. Nothing was delivered.'); },
  id(m) {
    let left = 60;
    clearInterval(timer);
    const tick = () => {
      $('shareId').textContent = left > 0 ? m.id : '';
      say(left > 0 ? `Your ID works for ${left} more seconds.` : 'Your ID expired. Share again for a new one.');
      if (left-- <= 0) clearInterval(timer);
    };
    timer = setInterval(tick, 1000);
    tick();
  },
  request(m) {
    $('who').textContent = m.from + ' wants to be friends';
    $('whoAvatar').src = picture(m.profile?.avatar) || SILHOUETTE;
    $('info').textContent = [m.profile?.pronouns, m.profile?.bio].filter(Boolean).join(', ');
    $('accept').onclick = async () => {
      $('request').close();
      await addFriend(m);
      send({ t: 'accept', to: m.from, profile: shared(me.profile) });
    };
    $('request').showModal();
  },
  async accepted(m) { await addFriend(m); say(m.from + ' accepted your request.'); },
  async profile(m) {
    if (!friends[m.from]) return;
    friends[m.from].profile = m.profile;
    await save('friends', friends);
    drawFriends();
    drawChat();
  },
  async msg(m) {
    const friend = friends[m.from];
    if (!friend) return;
    if (!await check(friend.pub, m.sig, JSON.stringify([m.from, me.name, m.ts, m.text])))
      return say('Blocked a message that failed the key check.');
    await addLine(m.from, { text: m.text, ts: m.ts });
  }
};
const handle = m => on[m.t]?.(m);

$('name').oninput = () => { $('create').disabled = $('name').value.trim().length < 2; };
$('create').onclick = async () => {
  const name = $('name').value.trim();
  const { code, key, pub, backup } = await newAccount();
  draft = { code, me: { name, key, profile: profile() } };
  send({ t: 'register', name, pub, backup, sig: await sign(key, nonce) });
};
$('restore').onclick = () => send({ t: 'restore', name: $('name').value.trim() });
$('share').onclick = () => send({ t: 'share' });
$('add').onclick = () => send({ t: 'add', id: $('addId').value.trim(), profile: shared(me.profile) });
$('decline').onclick = () => $('request').close();
$('request').onclick = e => { if (e.target === $('request')) $('request').close(); };
$('send').onsubmit = async e => {
  e.preventDefault();
  const text = $('text').value.trim();
  if (!text || !current) return;
  const to = current, ts = Date.now();
  send({ t: 'msg', to, ts, text, sig: await sign(me.key, JSON.stringify([me.name, to, ts, text])) });
  $('text').value = '';
  await addLine(to, { text, ts, mine: true });
};

$('edit').onclick = () => {
  fill(me.profile);
  $('editSlot').append($('fields'));
  $('editor').showModal();
};
$('done').onclick = () => $('editor').close();
$('editor').onclose = async () => {
  me.profile = profile();
  await save('me', me);
  for (const to in friends) send({ t: 'profile', to, profile: shared(me.profile) });
};
$('export').onclick = () => {
  const file = new Blob([JSON.stringify({ friends, profile: me.profile })], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: 'messenger-backup.json' });
  link.click();
};
$('import').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    friends = { ...data.friends, ...friends };
    me.profile = data.profile || me.profile;
    await save('friends', friends);
    await save('me', me);
    drawFriends();
    say('Backup imported.');
  } catch { say('That file is not a messenger backup.'); }
};

(async () => {
  me = await load('me');
  friends = (await load('friends')) || {};
  show();
  connect();
})();
