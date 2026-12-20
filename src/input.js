// Floating joystick: touch anywhere and drag; direction = finger relative to where it
// went down. Multi-touch aware so split-screen can route touches by side.
// Keyboard: WASD (player 1) and arrows (player 2 in split screen, or player 1 otherwise).
export class Input {
  constructor(el, joyLayer) {
    this.el = el; this.joyLayer = joyLayer;
    this.zones = [{ x0: 0, x1: 1, y0: 0, y1: 1 }];
    this.state = [{ ang: null, touch: null }, { ang: null, touch: null }];
    this.keys = new Set();
    this.enabled = false;
    this.sens = 14;
    this.joys = [this.mkJoy(), this.mkJoy()];
    el.addEventListener('pointerdown', e => this.down(e));
    window.addEventListener('pointermove', e => this.move(e));
    window.addEventListener('pointerup', e => this.up(e));
    window.addEventListener('pointercancel', e => this.up(e));
    window.addEventListener('keydown', e => { this.keys.add(e.code); });
    window.addEventListener('keyup', e => { this.keys.delete(e.code); });
  }
  mkJoy() {
    const j = document.createElement('div'); j.className = 'joy'; j.innerHTML = '<div class="knob"></div>';
    this.joyLayer.appendChild(j); return j;
  }
  setZones(z) { this.zones = z; this.reset(); }
  reset() { for (const s of this.state) { s.ang = null; s.touch = null; } this.joys.forEach(j => j.classList.remove('on')); }
  zoneOf(x, y) {
    const fx = x / innerWidth, fy = y / innerHeight;
    for (let i = 0; i < this.zones.length; i++) { const z = this.zones[i]; if (fx >= z.x0 && fx < z.x1 && fy >= z.y0 && fy < z.y1) return i; }
    return 0;
  }
  down(e) {
    if (!this.enabled) return;
    const i = this.zoneOf(e.clientX, e.clientY), s = this.state[i];
    s.touch = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
    const j = this.joys[i]; j.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; j.classList.add('on');
    j.firstChild.style.transform = 'translate(-50%,-50%)';
  }
  move(e) {
    if (!this.enabled) return;
    for (let i = 0; i < this.state.length; i++) {
      const s = this.state[i]; if (!s.touch || s.touch.id !== e.pointerId) continue;
      let dx = e.clientX - s.touch.x0, dy = e.clientY - s.touch.y0;
      const d = Math.hypot(dx, dy);
      if (d > 6) s.ang = Math.atan2(dy, dx);
      const max = 46;
      if (d > max * 1.8) { // drag the base along so the stick never feels stuck
        s.touch.x0 += dx * (1 - max * 1.8 / d); s.touch.y0 += dy * (1 - max * 1.8 / d);
        this.joys[i].style.transform = `translate(${s.touch.x0}px, ${s.touch.y0}px)`;
        dx = e.clientX - s.touch.x0; dy = e.clientY - s.touch.y0;
      }
      const k = Math.min(1, max / Math.max(1, Math.hypot(dx, dy)));
      this.joys[i].firstChild.style.transform = `translate(calc(-50% + ${dx * k}px), calc(-50% + ${dy * k}px))`;
    }
  }
  up(e) {
    for (let i = 0; i < this.state.length; i++) {
      const s = this.state[i]; if (s.touch && s.touch.id === e.pointerId) { s.touch = null; this.joys[i].classList.remove('on'); }
    }
  }
  keyAngle(i, split) {
    const k = this.keys;
    const set = split ? (i === 0 ? ['KeyW', 'KeyS', 'KeyA', 'KeyD'] : ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
      : null;
    const has = c => (set ? k.has(c) : false);
    let up, dn, lf, rt;
    if (set) { up = has(set[0]); dn = has(set[1]); lf = has(set[2]); rt = has(set[3]); }
    else { up = k.has('KeyW') || k.has('ArrowUp'); dn = k.has('KeyS') || k.has('ArrowDown'); lf = k.has('KeyA') || k.has('ArrowLeft'); rt = k.has('KeyD') || k.has('ArrowRight'); }
    const x = (rt ? 1 : 0) - (lf ? 1 : 0), y = (dn ? 1 : 0) - (up ? 1 : 0);
    if (!x && !y) return null;
    return Math.atan2(y, x);
  }
  // returns world-angle target (screen right = +x, screen down = +y) or null
  angle(i, split = false) {
    const ka = this.keyAngle(i, split);
    if (ka != null) { this.state[i].ang = ka; return ka; }
    return this.state[i].ang;
  }
}
