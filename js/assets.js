import * as THREE from './three.module.min.js';
import { TEXSETS } from './data.js';

export const TEX = {};      // TEX.plate = {map, nor, arm}
export const ENV = {};      // ENV.day / ENV.night = {bg, env}
export const FX = {};       // glow sprites etc.
export const QS = { xlow: false }; // super-low graphics: skip normal/ARM maps
let renderer = null;

export function loadAll(rend, onProgress) {
  renderer = rend;
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, rend.capabilities.getMaxAnisotropy());
  const jobs = [];
  const add = (key, url, srgb) => jobs.push(new Promise(res => {
    loader.load(url, t => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      res([key, t]);
    }, undefined, () => res([key, null]));
  }));
  for (const [k, f] of Object.entries(TEXSETS)) {
    add(k + '.map', `tex/${f}_diff.jpg`, true);
    add(k + '.nor', `tex/${f}_nor.jpg`, false);
    add(k + '.arm', `tex/${f}_arm.jpg`, false);
  }
  add('carbon.map', 'tex/carbon_diff.png', true);
  add('carbon.nor', 'tex/carbon_nor.png', false);
  add('lava.map', 'tex/lava_diff.jpg', true);
  add('lava.cloud', 'tex/lava_cloud.png', true);
  add('spark.map', 'tex/spark.png', true);
  const pm = new THREE.PMREMGenerator(rend);
  const addEnv = (k, url) => jobs.push(new Promise(res => {
    loader.load(url, t => {
      t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
      const env = pm.fromEquirectangular(t).texture;
      res(['env.' + k, { bg: t, env }]);
    }, undefined, () => res(['env.' + k, null]));
  }));
  addEnv('day', 'env/day.jpg');
  addEnv('night', 'env/night.jpg');
  let done = 0; const total = jobs.length;
  jobs.forEach(p => p.then(() => { done++; onProgress && onProgress(done / total); }));
  return Promise.all(jobs).then(list => {
    for (const [k, v] of list) {
      const [a, b] = k.split('.');
      if (a === 'env') { ENV[b] = v; continue; }
      (TEX[a] = TEX[a] || {})[b] = v;
    }
    makeFx();
  });
}

function radial(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeFx() {
  FX.glow = radial([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
  FX.smoke = radial([[0, 'rgba(255,255,255,0.7)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]);
  FX.ring = (() => {
    const s = 256, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 8, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 8, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  FX.spark = TEX.spark && TEX.spark.map || FX.glow;
}

// cloned texture with own repeat (shares image)
export function rep(t, x, y) { if (!t) return null; const c = t.clone(); c.repeat.set(x, y ?? x); c.needsUpdate = true; return c; }

// standard PBR material from a texture set
export function pbr(set, opts = {}) {
  const T = TEX[set] || {}; const r = opts.repeat || 1;
  const m = new THREE.MeshStandardMaterial({
    color: opts.color || '#ffffff', metalness: opts.metal ?? 1, roughness: opts.rough ?? 1,
    map: r === 1 ? T.map : rep(T.map, r), normalMap: QS.xlow ? null : r === 1 ? T.nor : rep(T.nor, r),
  });
  if (QS.xlow) { m.metalness = Math.min(m.metalness, 0.6); m.roughness = Math.max(m.roughness * 0.8, 0.5); return m; }
  if (T.arm) { const a = r === 1 ? T.arm : rep(T.arm, r); m.roughnessMap = a; m.metalnessMap = a; m.aoMap = a; m.aoMapIntensity = 0.8; }
  if (opts.normalScale) m.normalScale.set(opts.normalScale, opts.normalScale);
  return m;
}
