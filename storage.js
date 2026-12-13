// Everything private stays in this browser (IndexedDB).
const db = new Promise((done, fail) => {
  const open = indexedDB.open('messenger', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('kv');
  open.onsuccess = () => done(open.result);
  open.onerror = () => fail(open.error);
});
async function kv(mode, run) {
  const tx = (await db).transaction('kv', mode);
  const req = run(tx.objectStore('kv'));
  return new Promise((done, fail) => {
    tx.oncomplete = () => done(req.result);
    tx.onerror = () => fail(tx.error);
  });
}
const load = key => kv('readonly', s => s.get(key));
const save = (key, value) => kv('readwrite', s => s.put(value, key));
