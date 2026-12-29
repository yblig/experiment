import { Baterai } from '../src/baterai.js';
const CAP = 7040000; let bad = 0, worst = 0, seen = 0;
const b = new Baterai();
let uah = CAP * 0.735;
const run = (step, until) => { while (until()) {
  uah += step; const t = uah / CAP * 100;
  const r = b.update({ level: Math.floor(t), counter: Math.round(uah / 1000) * 1000, current: 0 });
  if (r.exact) { seen++; worst = Math.max(worst, Math.abs(r.pct - Math.min(t, 100))); }
  if (Math.floor(r.pct) !== Math.floor(t)) bad++;
} };
run(-300, () => uah > CAP * 0.15); run(900, () => uah < CAP);
console.log({ seen, bad, selisihTerbesar: worst.toFixed(4), kapasitas: Math.round(b.cap / 1000) });
const x = new Baterai().update({ level: 73, counter: 0 });
if (bad || worst > 0.1 || x.exact || x.pct !== 73) { console.error('GAGAL'); process.exit(1); }
console.log('LULUS');
