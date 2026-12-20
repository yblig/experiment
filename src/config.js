// All tunable numbers in one place.
export const CFG = {
  N: 320,            // grid size (cells)
  R: 150,            // arena radius (cells)
  CX: 160, CY: 160,  // arena centre
  SPEED: 10,         // cells / second
  TURN: 7.5,         // rad / second
  CUBE: 2.2,         // cube size (cells)
  TRAIL_R: 1.25,     // trail brush radius
  START_R: 6,        // start land radius
  SELF_HIT: 3.4,     // own trail older than this distance is deadly
  PROTECT: 2.2,      // spawn protection seconds
  DT: 1 / 60,
  BOT_RESPAWN: 2.4,
  TIME_MODE: 180,    // Adu 3 Menit
  PU_MAX: 7,
  PU_EVERY: 2.6,
  FAST_T: 5, FAST_MUL: 1.5, SHIELD_T: 6, BOMB_R: 7.5,
  NET_HZ: 20,
  WIN_PCT: 95,       // land share that counts as eating the whole map
  EDGE_ZONE: 6.5, EDGE_MUL: 1.45,   // speed boost when hugging the arena edge
  BONUS_T: 10, BONUS_SPEED: 15,
};

export const MODES = {
  klasik:  { id: 'klasik',  name: 'Klasik',      desc: 'Kuasai peta, jangan sampai jejakmu dipotong', bots: 12, powerups: false, time: 0 },
  powerup: { id: 'powerup', name: 'Power-Up',    desc: 'Ngebut, perisai, nyawa +1, bom cat',           bots: 12, powerups: true,  time: 0 },
  waktu:   { id: 'waktu',   name: 'Adu 3 Menit', desc: 'Wilayah terbesar pas waktu habis menang',      bots: 11, powerups: true,  time: 180 },
  berdua:  { id: 'berdua',  name: 'Main Berdua', desc: 'Satu tablet, layar dibagi dua',               bots: 10, powerups: true,  time: 0 },
};

export const BOT_LEVELS = {
  santai: { name: 'Santai', think: 0.26, l1: [5, 13], l2: [4, 11], danger: 9,  attack: 0.0, maxTrail: 45, look: 3.2 },
  normal: { name: 'Normal', think: 0.17, l1: [6, 19], l2: [5, 15], danger: 13, attack: 0.45, maxTrail: 75, look: 4.2 },
  jago:   { name: 'Jago',   think: 0.1,  l1: [8, 26], l2: [6, 20], danger: 17, attack: 0.85, maxTrail: 95, look: 5.4 },
};

export const BOT_NAMES = ['Budi', 'Siti', 'Ucup', 'Joko', 'Rina', 'Asep', 'Dewi', 'Bambang', 'Tono', 'Putri', 'Galang',
  'Nanda', 'Kevin', 'Agus', 'Mamat', 'Lilis', 'Bayu', 'Citra', 'Dimas', 'Fajar', 'Intan', 'Rizky', 'Salsa', 'Yoga',
  'Kucing123', 'xXProXx', 'NoobMaster', 'BangJago', 'SiCepat', 'Ninja77', 'KotakLucu', 'Raja Petak', 'Si Kotak',
  'Mbak Rara', 'Pak RT', 'Cimol', 'Seblak', 'Bakso', 'Martabak', 'Tahu Bulat', 'Kerupuk', 'Es Teh', 'Gorengan',
  'Wibu', 'Turbo', 'Gaspol', 'SantuyAja', 'Mager', 'Bocil', 'Sultan'];
