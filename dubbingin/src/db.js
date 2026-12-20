// Local project storage in IndexedDB (big binary data: video, separated tracks, takes).
import { createStore, get, set, del, keys } from 'idb-keyval';

const store = createStore('dubbingin', 'kv');

export const db = {
  get: k => get(k, store),
  set: (k, v) => set(k, v, store),
  del: k => del(k, store),
  keys: () => keys(store),

  async listProjects() {
    const ids = (await get('projects', store)) || [];
    const all = await Promise.all(ids.map(id => get(`p:${id}`, store)));
    return all.filter(Boolean).sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async saveProject(p) {
    p.updatedAt = Date.now();
    await set(`p:${p.id}`, p, store);
    const ids = (await get('projects', store)) || [];
    if (!ids.includes(p.id)) { ids.push(p.id); await set('projects', ids, store); }
    return p;
  },
  async deleteProject(p) {
    const ids = ((await get('projects', store)) || []).filter(x => x !== p.id);
    await set('projects', ids, store);
    const ks = await keys(store);
    await Promise.all(ks.filter(k => typeof k === 'string' && (k.endsWith(`:${p.id}`) || Object.values(p.takes || {}).some(t => k === `take:${t.id}`))).map(k => del(k, store)));
    await del(`p:${p.id}`, store);
  }
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
