// IndexedDB storage for songs (charts) and their audio files (can be many MB,
// too big for Preferences/localStorage).
const DB = 'nada-tiles', VER = 1;
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('songs')) d.createObjectStore('songs', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('audio')) d.createObjectStore('audio');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    const req = fn(s);
    if (req) req.onsuccess = () => { out = req.result; };
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const db = {
  allSongs: () => tx('songs', 'readonly', s => s.getAll()).then(a => a || []),
  getSong: (id) => tx('songs', 'readonly', s => s.get(id)),
  putSong: (song) => tx('songs', 'readwrite', s => s.put(song)),
  delSong: (id) => tx('songs', 'readwrite', s => s.delete(id)),
  getAudio: (id) => tx('audio', 'readonly', s => s.get(id)),
  putAudio: (id, buf) => tx('audio', 'readwrite', s => s.put(buf, id)),
  delAudio: (id) => tx('audio', 'readwrite', s => s.delete(id))
};
