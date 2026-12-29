// Ngubah persen bulat + isi baterai (mikroampere-jam) jadi persen desimal.
// Patokan cuma diambil pas persen bulat berubah 1, karena di detik itu
// persen aslinya pasti ada di batas antara dua angka.
export class Baterai {
  constructor(saved = {}) {
    this.anchor = saved.anchor || null;   // { pct, uah }
    this.ref = saved.ref || null;         // patokan awal buat belajar kapasitas
    this.cap = saved.cap || 0;            // kapasitas penuh hasil belajar
    this.level = null;
    this.changed = false;
  }
  save() { this.changed = false; return { anchor: this.anchor, ref: this.ref, cap: this.cap }; }

  static uah(raw) {
    const c = raw.counter;
    if (!(c > 0)) return 0;
    return c < 100000 ? c * 1000 : c;      // sebagian HP ngasih mAh
  }
  static ma(raw) {
    const i = Math.abs(raw.current || 0);
    return i < 20000 ? i : i / 1000;       // Samsung sering ngasih mA, bukan uA
  }

  update(raw) {
    const level = Math.floor(raw.level + 1e-6);
    const uah = Baterai.uah(raw);
    const out = { level, pct: level, exact: false, uah, ma: Baterai.ma(raw), cap: 0 };
    if (!uah || level <= 0) { this.level = level; return out; }

    const rough = uah / ((level + 0.5) / 100);
    if (this.cap && Math.abs(this.cap / rough - 1) > 0.25) {   // data lama gak cocok lagi
      this.cap = 0; this.ref = null; this.anchor = null; this.changed = true;
    }
    if (this.level != null && Math.abs(level - this.level) === 1) {
      const now = { pct: Math.max(level, this.level), uah };
      if (this.ref) {
        const d = now.pct - this.ref.pct;
        const cap = (now.uah - this.ref.uah) / d * 100;
        if (Math.abs(d) >= 3 && cap > rough * 0.8 && cap < rough * 1.25) this.cap = cap;
      } else this.ref = now;
      this.anchor = now;
      this.changed = true;
    }
    this.level = level;
    out.cap = this.cap || rough;
    if (level >= 100) { out.pct = 100; out.exact = true; return out; }
    if (this.anchor) {
      const p = this.anchor.pct + (uah - this.anchor.uah) / out.cap * 100;
      out.pct = Math.min(level + 0.99, Math.max(level, p));
      out.exact = true;
    }
    return out;
  }
}
