// Pictures, privacy switches and what gets shared.
const SILHOUETTE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#93C5FD"/><circle cx="32" cy="24" r="12"/><path d="M10 64c0-30 44-30 44 0z"/></svg>');
const pictures = { avatar: '', banner: '' };
const SIZES = { avatar: [128, 128, 20000], banner: [400, 133, 30000] };

async function shrink(file, [w, h, max]) {
  const image = await createImageBitmap(file);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const scale = Math.max(w / image.width, h / image.height);
  const dw = image.width * scale, dh = image.height * scale;
  canvas.getContext('2d').drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
  for (let quality = 0.9; quality > 0.2; quality -= 0.1) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= max) return url;
  }
  throw new Error('That picture is too detailed. Try another.');
}
for (const kind of ['avatar', 'banner']) {
  document.getElementById(kind).onchange = async e => {
    try { pictures[kind] = await shrink(e.target.files[0], SIZES[kind]); }
    catch (err) { document.getElementById('status').textContent = err.message; }
  };
}
const value = id => document.getElementById(id).value.trim();
const on_ = id => document.getElementById(id).checked;
const profile = () => ({ ...pictures, color: value('color'), pronouns: value('pronouns'), bio: value('bio'),
  showBanner: on_('showBanner'), showColor: on_('showColor'), showPronouns: on_('showPronouns'), showBio: on_('showBio') });

// Hidden fields are left out, so they never leave this device.
const shared = p => ({
  avatar: p.avatar,
  banner: p.showBanner === false ? '' : p.banner,
  color: p.showColor === false ? '' : p.color,
  pronouns: p.showPronouns === false ? '' : p.pronouns,
  bio: p.showBio === false ? '' : p.bio
});
function fill(p) {
  Object.assign(pictures, { avatar: p.avatar || '', banner: p.banner || '' });
  for (const id of ['color', 'pronouns', 'bio']) if (p[id]) document.getElementById(id).value = p[id];
  for (const id of ['showBanner', 'showColor', 'showPronouns', 'showBio']) document.getElementById(id).checked = p[id] !== false;
}
const picture = url => /^data:image\/jpeg;base64,/.test(url || '') ? url : '';
