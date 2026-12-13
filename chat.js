// Friend list and chat screen. Text is always inserted as text, never HTML.
const $ = id => document.getElementById(id);
let friends = {}, current = null;

function drawFriends() {
  $('friends').replaceChildren(...Object.keys(friends).map(name => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    const img = Object.assign(document.createElement('img'), { className: 'avatar', alt: '', src: picture(friends[name].profile.avatar) || SILHOUETTE });
    button.append(img, name);
    button.style.color = friends[name].profile.color;
    button.onclick = () => { current = name; drawChat(); };
    li.append(button);
    return li;
  }));
}
function drawChat() {
  if (!current) return;
  const { profile, log } = friends[current];
  $('title').textContent = current;
  $('avatarView').src = picture(profile.avatar) || SILHOUETTE;
  $('avatarView').hidden = false;
  $('bannerView').hidden = false;
  $('bannerView').src = picture(profile.banner) || 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="133"><rect width="100%" height="100%" fill="${/^#[0-9a-f]{6}$/i.test(profile.color) ? profile.color : '#1E293B'}"/></svg>`);
  $('about').textContent = [profile.pronouns, profile.bio].filter(Boolean).join(', ');
  $('log').replaceChildren(...log.map(m => {
    const li = document.createElement('li');
    li.textContent = m.text;
    if (m.mine) li.className = 'mine';
    return li;
  }));
  $('log').scrollTop = $('log').scrollHeight;
}
async function addFriend({ from, pub, profile }) {
  friends[from] = { pub, profile: profile || {}, log: friends[from]?.log || [] };
  await save('friends', friends);
  drawFriends();
}
async function addLine(name, line) {
  friends[name].log.push(line);
  await save('friends', friends);
  drawChat();
}
