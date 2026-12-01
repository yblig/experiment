// ===== GAME DATA =====
export const TEXSETS = {
  plate: 'metal_plate', plate2: 'metal_plate_02', blue: 'blue_metal_plate', shutter: 'painted_metal_shutter',
  rust: 'rusty_metal_02', corr: 'corrugated_iron_02', concrete: 'concrete_floor_02', grass: 'aerial_grass_rock',
  rock: 'rock_boulder_dry', asphalt: 'asphalt_02', brick: 'red_brick_03', wood: 'wood_planks_grey',
  cracked: 'cracked_red_ground', grate: 'metal_grate_rusty'
};

// Skins = finish of the armour. premium:true -> only with Premium (or gems)
export const SKINS = [
  { id: 'std', name: 'Standard Plate', tex: 'plate', metal: 0.6, rough: 0.85, price: 0 },
  { id: 'shutter', name: 'Industrial Paint', tex: 'shutter', metal: 0.5, rough: 1, price: 600 },
  { id: 'rust', name: 'Rust Bucket', tex: 'rust', metal: 0.8, rough: 1, price: 400, lockColor: false },
  { id: 'blue', name: 'Blue Steel', tex: 'blue', metal: 0.9, rough: 0.8, price: 900 },
  { id: 'plate2', name: 'Heavy Alloy', tex: 'plate2', metal: 1, rough: 0.7, price: 1200 },
  { id: 'carbon', name: 'Carbon Fiber', tex: 'carbon', metal: 0.3, rough: 0.5, premium: true, gems: 120, st: { spd: 0.4, crit: 0.02 } },
  { id: 'gold', name: 'Royal Gold', tex: 'plate2', metal: 1, rough: 0.35, fixed: '#e8b64a', premium: true, gems: 150, st: { atk: 4, crit: 0.03 } },
  { id: 'chrome', name: 'Mirror Chrome', tex: 'plate2', metal: 1, rough: 0.12, fixed: '#e6edf2', premium: true, gems: 150, st: { def: 4, hp: 40 } },
  { id: 'magma', name: 'Magma Core', tex: 'lava', metal: 0.2, rough: 0.8, emissive: true, premium: true, gems: 200, st: { atk: 5 } },
  { id: 'stealth', name: 'Stealth Black', tex: 'carbon', metal: 0.6, rough: 0.6, fixed: '#26292d', premium: true, gems: 150, st: { crit: 0.06, spd: 0.2 } },
  { id: 'grate', name: 'War Grate', tex: 'grate', metal: 0.9, rough: 0.9, premium: true, gems: 100, st: { hp: 80, def: 2 } },
  { id: 'ghost', name: 'Ghost Glass', tex: 'plate2', metal: 0.3, rough: 0.05, ghost: true, premium: true, gems: 250, st: { spd: 0.4, def: 3 } },
];

export const COLORS = ['#e8eaed', '#9aa4ad', '#3b4148', '#1c1f23', '#d7261e', '#ff6a13', '#ffc21a', '#9ccc2c', '#1fa36b', '#18b6c9', '#2b6fe0', '#5b3fd1', '#c03fd1', '#ff4f9a', '#8a5a33', '#c9a66b'];

export const HEADS = [
  { id: 'visor', name: 'Visor MK-1', price: 0, st: { def: 1 } },
  { id: 'cyclops', name: 'Cyclops Eye', price: 500, st: { atk: 2 } },
  { id: 'knight', name: 'Iron Knight', price: 900, st: { def: 3 } },
  { id: 'samurai', name: 'Ronin Kabuto', price: 1500, st: { atk: 3, spd: 0.2 } },
  { id: 'dome', name: 'Brain Dome', price: 1300, st: { en: 15 } },
  { id: 'hunter', name: 'Hunter Optics', price: 1100, st: { atk: 2, crit: 0.04 } },
  { id: 'mantis', name: 'Mantis Eyes', price: 1400, st: { spd: 0.4, crit: 0.03 } },
  { id: 'gladiator', name: 'Gladiator Helm', price: 1700, st: { def: 2, atk: 2 } },
  { id: 'turret', name: 'Turret Head', price: 1900, st: { atk: 4, spd: -0.2 } },
  { id: 'owl', name: 'Owl Scanner', price: 1200, st: { crit: 0.06 } },
  { id: 'skull', name: 'Death Skull', price: 0, premium: true, gems: 180, st: { atk: 4, crit: 0.05 } },
];
export const BODIES = [
  { id: 'standard', name: 'Frame Standard', price: 0, st: { hp: 0 } },
  { id: 'slim', name: 'Striker Slim', price: 700, st: { hp: -30, spd: 0.8 } },
  { id: 'heavy', name: 'Bulwark Heavy', price: 1200, st: { hp: 90, def: 4, spd: -0.6 } },
  { id: 'reactor', name: 'Reactor Core', price: 1600, st: { hp: 30, en: 30 } },
  { id: 'spiked', name: 'Spiked Brute', price: 1400, st: { hp: 40, atk: 3 } },
  { id: 'tank', name: 'Fortress Tank', price: 2200, st: { hp: 150, def: 6, spd: -1 } },
  { id: 'cockpit', name: 'Pilot Cockpit', price: 2000, st: { hp: 60, atk: 2, en: 10 } },
  { id: 'stealth', name: 'Stealth Frame', price: 2400, st: { hp: -10, spd: 0.9, crit: 0.04 } },
];
export const ARMS = [
  { id: 'standard', name: 'Arm Standard', price: 0, st: {} },
  { id: 'slim', name: 'Arm Slim', price: 500, st: { spd: 0.3, atk: 1 } },
  { id: 'heavy', name: 'Arm Hydraulic', price: 1000, st: { atk: 4, spd: -0.2 } },
  { id: 'spiked', name: 'Arm Spiked', price: 1400, st: { atk: 3, def: 1 } },
];
export const LEGS = [
  { id: 'biped', name: 'Walker Legs', price: 0, st: {} },
  { id: 'heavy', name: 'Titan Legs', price: 1000, st: { hp: 50, def: 2, spd: -0.4 } },
  { id: 'raptor', name: 'Raptor Legs', price: 1300, st: { spd: 1.0 } },
  { id: 'hover', name: 'Hover Thruster', price: 1800, st: { spd: 1.4, hp: -20 } },
  { id: 'tread', name: 'Tank Treads', price: 2000, st: { hp: 100, def: 4, spd: -0.3 } },
  { id: 'spider', name: 'Spider Legs', price: 2600, st: { hp: 40, spd: 0.6, def: 2 } },
];
// kind: melee/ranged. mult = dmg multiplier of atk. rate = seconds between hits
export const WEAPONS = [
  { id: 'fist', name: 'Power Fist', kind: 'melee', mult: 1.0, rate: 0.45, range: 2.3, price: 0 },
  { id: 'blade', name: 'Plasma Blade', kind: 'melee', mult: 1.3, rate: 0.55, range: 2.9, price: 600 },
  { id: 'hammer', name: 'Quake Hammer', kind: 'melee', mult: 2.0, rate: 0.95, range: 2.8, splash: 1.8, price: 1400 },
  { id: 'axe', name: 'Crescent Axe', kind: 'melee', mult: 1.6, rate: 0.7, range: 2.8, price: 1100 },
  { id: 'drill', name: 'Spiral Drill', kind: 'melee', mult: 0.6, rate: 0.2, range: 2.5, price: 900 },
  { id: 'saw', name: 'Buzz Saw', kind: 'melee', mult: 0.5, rate: 0.16, range: 2.4, price: 1000 },
  { id: 'blaster', name: 'Ion Blaster', kind: 'ranged', mult: 0.85, rate: 0.4, range: 14, speed: 32, price: 500 },
  { id: 'gatling', name: 'Gatling Gun', kind: 'ranged', mult: 0.32, rate: 0.1, range: 12, speed: 40, price: 1600 },
  { id: 'plasma', name: 'Plasma Cannon', kind: 'ranged', mult: 1.9, rate: 1.1, range: 15, speed: 18, splash: 2.2, price: 2000 },
  { id: 'lance', name: 'Thunder Lance', kind: 'melee', mult: 1.45, rate: 0.75, range: 3.6, price: 1300 },
  { id: 'claw', name: 'Raptor Claw', kind: 'melee', mult: 0.75, rate: 0.3, range: 2.3, price: 1100 },
  { id: 'flamer', name: 'Flamethrower', kind: 'ranged', mult: 0.24, rate: 0.12, range: 7, price: 1800 },
  { id: 'railgun', name: 'Railgun', kind: 'ranged', mult: 2.5, rate: 1.4, range: 22, price: 2600 },
  { id: 'shotgun', name: 'Scatter Shotgun', kind: 'ranged', mult: 0.42, rate: 0.85, range: 9, speed: 42, price: 1500 },
];
// parts add a skill button
export const PARTS = [
  { id: 'rocket', name: 'Rocket Pod', skill: 'Rocket Barrage', cd: 7, price: 1200, desc: '6 roket homing' },
  { id: 'laser', name: 'Shoulder Laser', skill: 'Laser Beam', cd: 9, price: 1500, desc: 'Laser tembus 1.4 detik' },
  { id: 'jetpack', name: 'Jetpack', skill: 'Boost Dash', cd: 3.5, price: 800, desc: 'Dash cepat + kebal sebentar' },
  { id: 'drone', name: 'Attack Drone', skill: 'Drone Strike', cd: 14, price: 1700, desc: 'Drone nembak 8 detik' },
  { id: 'repair', name: 'Repair Module', skill: 'Repair', cd: 18, price: 1300, desc: 'Pulihin 30% HP' },
  { id: 'emp', name: 'EMP Antenna', skill: 'EMP Pulse', cd: 12, price: 1600, desc: 'Stun musuh sekitar 2 detik' },
  { id: 'wings', name: 'Blade Wings', skill: 'Cyclone', cd: 10, price: 1900, desc: 'Muter nyabet sekitar' },
  { id: 'cannon', name: 'Shoulder Cannon', skill: 'Artillery', cd: 9, price: 2100, desc: 'Peluru meriam besar, ledakan luas' },
  { id: 'turret', name: 'Turret Deployer', skill: 'Auto Turret', cd: 16, price: 2300, desc: 'Pasang turret nembak 10 detik' },
];
// cosmetic accessories, up to 3
export const ACCS = [
  { id: 'horns', name: 'Demon Horns', price: 500, slot: 'head' },
  { id: 'halo', name: 'Neon Halo', price: 800, slot: 'head' },
  { id: 'antenna', name: 'Antenna Array', price: 400, slot: 'head' },
  { id: 'crown', name: 'Gold Crown', price: 0, premium: true, gems: 80, slot: 'head' },
  { id: 'mohawk', name: 'Mohawk Fin', price: 600, slot: 'head' },
  { id: 'cape', name: 'Battle Cape', price: 1200, slot: 'back' },
  { id: 'exhaust', name: 'Exhaust Pipes', price: 700, slot: 'back' },
  { id: 'tail', name: 'Mecha Tail', price: 1100, slot: 'back' },
  { id: 'spikes', name: 'Shoulder Spikes', price: 600, slot: 'shoulder' },
  { id: 'emblem', name: 'Chest Emblem', price: 500, slot: 'chest' },
  { id: 'banner', name: 'War Banner', price: 0, premium: true, gems: 90, slot: 'back' },
  { id: 'scarf', name: 'Hero Scarf', price: 900, slot: 'neck' },
];
// ready-made robots you can buy as a whole
export const BLUEPRINTS = [
  { id: 'mantis', name: 'Mantis Reaper', price: 3800, cfg: { head: 'mantis', body: 'stealth', arms: 'slim', legs: 'raptor', wl: 'claw', wr: 'blade', parts: ['jetpack'], acc: ['antenna'], skin: 'std', c1: '#9ccc2c', c2: '#1c1f23', c3: '#ffc21a', def: 'phase', ult: 'overdrive' } },
  { id: 'gladiator', name: 'Gladiator', price: 4200, cfg: { head: 'gladiator', body: 'heavy', arms: 'spiked', legs: 'biped', wl: 'lance', wr: 'axe', parts: ['rocket'], acc: ['cape', 'mohawk'], skin: 'shutter', c1: '#d7261e', c2: '#c9a66b', c3: '#ffc21a', def: 'reflect', ult: 'nova' } },
  { id: 'arachne', name: 'Arachne', price: 5200, cfg: { head: 'owl', body: 'reactor', arms: 'standard', legs: 'spider', wl: 'railgun', wr: 'gatling', parts: ['turret', 'laser'], acc: ['tail'], skin: 'blue', c1: '#2b6fe0', c2: '#1c1f23', c3: '#c03fd1', def: 'barrier', ult: 'orbital' } },
  { id: 'inferno', name: 'Inferno', price: 4600, cfg: { head: 'skull', body: 'spiked', arms: 'heavy', legs: 'heavy', wl: 'flamer', wr: 'flamer', parts: ['emp'], acc: ['horns', 'exhaust'], skin: 'rust', c1: '#a7432a', c2: '#26292d', c3: '#ff5a1a', def: 'fortify', ult: 'nova' } },
  { id: 'artillery', name: 'Siege Breaker', price: 5000, cfg: { head: 'turret', body: 'tank', arms: 'heavy', legs: 'tread', wl: 'shotgun', wr: 'plasma', parts: ['cannon', 'rocket'], acc: ['exhaust', 'banner'], skin: 'plate2', c1: '#4d5a3a', c2: '#26292d', c3: '#ffb000', def: 'fortify', ult: 'storm' } },
  { id: 'pilot', name: 'Ace Pilot', price: 4400, cfg: { head: 'hunter', body: 'cockpit', arms: 'standard', legs: 'hover', wl: 'blaster', wr: 'railgun', parts: ['drone', 'jetpack'], acc: ['halo', 'scarf'], skin: 'std', c1: '#e8eaed', c2: '#2b6fe0', c3: '#18b6c9', def: 'phase', ult: 'orbital' } },
  { id: 'paladin', name: 'Paladin', price: 4800, cfg: { head: 'knight', body: 'heavy', arms: 'heavy', legs: 'heavy', wl: 'hammer', wr: 'blade', parts: ['repair', 'wings'], acc: ['halo', 'cape'], skin: 'shutter', c1: '#e8eaed', c2: '#c9a66b', c3: '#ffc21a', def: 'reflect', ult: 'nova' } },
  { id: 'owl', name: 'Night Owl', price: 3600, cfg: { head: 'owl', body: 'slim', arms: 'slim', legs: 'biped', wl: 'shotgun', wr: 'saw', parts: ['emp'], acc: ['scarf'], skin: 'std', c1: '#5b3fd1', c2: '#1c1f23', c3: '#5ad1ff', def: 'phase', ult: 'storm' } },
];
// mini bosses (elite named robots) at levels 5, 15, 25, 35, 45
export const MINIBOSS = { 5: 'mantis', 15: 'gladiator', 25: 'inferno', 35: 'arachne', 45: 'artillery' };
export const DEFENSES = [
  { id: 'barrier', name: 'Energy Barrier', cd: 8, dur: 2.5, price: 0, desc: 'Tahan 80% damage 2.5 detik' },
  { id: 'reflect', name: 'Mirror Shield', cd: 11, dur: 2, price: 1500, desc: 'Pantulin 60% damage 2 detik' },
  { id: 'fortify', name: 'Fortify', cd: 14, dur: 5, price: 1800, desc: '-50% damage 5 detik + heal 8%' },
  { id: 'phase', name: 'Phase Shift', cd: 6, dur: 0.8, price: 2200, desc: 'Kebal + teleport mundur' },
];
export const ULTS = [
  { id: 'nova', name: 'Nova Blast', price: 0, desc: 'Ledakan raksasa 7m, 5x ATK' },
  { id: 'overdrive', name: 'Overdrive', price: 2500, desc: '8 detik: +80% dmg, +40% speed' },
  { id: 'orbital', name: 'Orbital Strike', price: 3000, desc: 'Sinar dari langit ke semua musuh' },
  { id: 'storm', name: 'Missile Storm', price: 3500, desc: '16 misil ke area musuh' },
];
export const ITEMS = {
  repair: { name: 'Repair Kit', desc: 'Pulihin 40% HP pas battle', price: 150 },
  cell: { name: 'Energy Cell', desc: 'Energy ultimate langsung penuh', price: 200 },
  power: { name: 'Power Chip', desc: '+30% damage 1 battle', price: 250 },
  xp: { name: 'XP Chip', desc: 'XP x2 1 battle', price: 200 },
  magnet: { name: 'Coin Magnet', desc: 'Koin x2 1 battle', price: 250 },
  revive: { name: 'Revive Core', desc: 'Hidup lagi 50% HP sekali', price: 500 },
  crate: { name: 'Mystery Crate', desc: 'Isi random: koin, gem, item, part', price: 0, gems: 30 },
};

export const UPGRADES = [
  { id: 'hp', name: 'Armor Plating', per: 30, max: 20, base: 120 },
  { id: 'atk', name: 'Servo Power', per: 3, max: 20, base: 140 },
  { id: 'def', name: 'Reinforce', per: 1.5, max: 20, base: 120 },
  { id: 'spd', name: 'Actuator', per: 0.15, max: 15, base: 160 },
  { id: 'en', name: 'Capacitor', per: 0.06, max: 15, base: 150 }, // energy gain multiplier
  { id: 'crit', name: 'Targeting AI', per: 0.012, max: 15, base: 180 },
];

export const THEMES = {
  factory: { name: 'Pabrik Baja', floor: 'concrete', wall: 'corr', env: 'day', fog: '#8b8f93', light: '#fff1dc' },
  desert: { name: 'Gurun Merah', floor: 'cracked', wall: 'rust', env: 'day', fog: '#c58b5d', light: '#ffd9a8' },
  lava: { name: 'Kawah Lava', floor: 'cracked', wall: 'rust', env: 'night', fog: '#3a140c', light: '#ff8a4a', lava: true },
  sky: { name: 'Menara Langit', floor: 'grate', wall: 'blue', env: 'night', fog: '#1b2438', light: '#bcd4ff' },
  omega: { name: 'Omega Core', floor: 'plate2', wall: 'plate', env: 'night', fog: '#120f1c', light: '#d9c7ff' },
};

export const BOSSES = {
  10: { name: 'TITAN CRUSHER', scale: 1.75, hp: 5, atk: 0.95, cdMul: 1.6, tele: 1.45, cfg: { head: 'knight', body: 'tank', arms: 'heavy', legs: 'heavy', wl: 'hammer', wr: 'hammer', parts: ['rocket'], skin: 'rust', c1: '#9a948c', c2: '#3b4148', c3: '#ff6a13' }, moves: ['slam', 'charge', 'rockets'] },
  20: { name: 'VIPER-X', scale: 1.5, hp: 7, atk: 1.25, cdMul: 1.3, tele: 1.25, cfg: { head: 'samurai', body: 'slim', arms: 'slim', legs: 'raptor', wl: 'blade', wr: 'blade', parts: ['wings', 'jetpack'], skin: 'stealth', c1: '#26292d', c2: '#9ccc2c', c3: '#9ccc2c' }, moves: ['dashcombo', 'cyclone', 'charge'] },
  30: { name: 'INFERNO GOLEM', scale: 2.0, hp: 9.5, atk: 1.5, cdMul: 1.15, tele: 1.15, cfg: { head: 'skull', body: 'reactor', arms: 'heavy', legs: 'heavy', wl: 'plasma', wr: 'fist', parts: ['emp'], skin: 'magma', c1: '#ffffff', c2: '#2a1410', c3: '#ff5a1a' }, moves: ['slam', 'firerain', 'emp'] },
  40: { name: 'SKY WARDEN', scale: 1.7, hp: 11, atk: 1.75, cdMul: 1.05, tele: 1.05, cfg: { head: 'dome', body: 'reactor', arms: 'standard', legs: 'hover', wl: 'gatling', wr: 'plasma', parts: ['laser', 'drone'], skin: 'chrome', c1: '#e6edf2', c2: '#2b6fe0', c3: '#18b6c9' }, moves: ['laser', 'rockets', 'firerain', 'summon'] },
  50: { name: 'OMEGA OVERLORD', scale: 2.3, hp: 13, atk: 1.95, cdMul: 1.25, tele: 1.2, cfg: { head: 'skull', body: 'spiked', arms: 'heavy', legs: 'tread', wl: 'axe', wr: 'plasma', parts: ['rocket', 'laser', 'wings'], skin: 'gold', c1: '#e8b64a', c2: '#1c1f23', c3: '#c03fd1' }, moves: ['slam', 'laser', 'rockets', 'firerain', 'summon', 'charge', 'emp'] },
};

export const MAX_LEVEL = 50;
export function themeFor(n) {
  if (n <= 10) return 'factory'; if (n <= 20) return 'desert'; if (n <= 30) return 'lava'; if (n <= 40) return 'sky'; return 'omega';
}
const PRE = ['Scrap', 'Bolt', 'Rust', 'Iron', 'Steel', 'Volt', 'Rex', 'Gear', 'Nitro', 'Crank', 'Hex', 'Zap', 'Torque', 'Piston', 'Cobalt', 'Razor'];
const SUF = ['bot', 'tron', 'droid', '-9', ' MK2', 'zilla', 'head', 'jaw', ' Unit', 'X'];
export function enemyName(seed) { return PRE[seed % PRE.length] + SUF[(seed * 7) % SUF.length]; }

export function levelDef(n) {
  const boss = BOSSES[n] || null;
  const theme = themeFor(n);
  let count = n < 3 ? 1 : n < 7 ? (n % 2 ? 2 : 1) : 1 + ((n * 7) % 3);
  if (boss) count = 1;
  const mini = MINIBOSS[n] ? BLUEPRINTS.find(b => b.id === MINIBOSS[n]) : null;
  return { n, theme, boss, count: mini ? 2 : count, elvl: n, mini };
}

export const ACHIEVEMENTS = [
  { id: 'first', name: 'Kemenangan Pertama', desc: 'Menangin 1 level', gems: 10, test: s => s.stats.wins >= 1 },
  { id: 'lv10', name: 'Penghancur Titan', desc: 'Kalahin boss level 10', gems: 30, test: s => s.level > 10 },
  { id: 'lv20', name: 'Viper Slayer', desc: 'Kalahin boss level 20', gems: 40, test: s => s.level > 20 },
  { id: 'lv30', name: 'Pemadam Api', desc: 'Kalahin boss level 30', gems: 50, test: s => s.level > 30 },
  { id: 'lv40', name: 'Penguasa Langit', desc: 'Kalahin boss level 40', gems: 60, test: s => s.level > 40 },
  { id: 'lv50', name: 'OMEGA DOWN', desc: 'Tamatin campaign', gems: 150, test: s => s.level > 50 },
  { id: 'kills50', name: 'Tukang Rongsok', desc: 'Hancurin 50 robot', gems: 25, test: s => s.stats.kills >= 50 },
  { id: 'kills200', name: 'Mesin Perang', desc: 'Hancurin 200 robot', gems: 60, test: s => s.stats.kills >= 200 },
  { id: 'ult25', name: 'Ultimate Spammer', desc: 'Pakai ultimate 25x', gems: 25, test: s => s.stats.ults >= 25 },
  { id: 'rich', name: 'Sultan Baja', desc: 'Punya 10.000 koin', gems: 30, test: s => s.coins >= 10000 },
  { id: 'stars', name: 'Bintang Lima', desc: 'Kumpulin 60 bintang', gems: 40, test: s => Object.values(s.stars).reduce((a, b) => a + b, 0) >= 60 },
  { id: 'roam', name: 'Penjelajah', desc: 'Buka 10 peti di free roam', gems: 20, test: s => s.stats.chests >= 10 },
  { id: 'pvp', name: 'Duelist', desc: 'Menang 3x multiplayer', gems: 30, test: s => s.stats.pvpWins >= 3 },
  { id: 'upg', name: 'Mekanik Handal', desc: 'Total upgrade 30', gems: 30, test: s => Object.values(s.upg).reduce((a, b) => a + b, 0) >= 30 },
  { id: 'combo', name: 'Combo Master', desc: 'Combo 25 hit', gems: 20, test: s => s.stats.bestCombo >= 25 },
  { id: 'nohit', name: 'Tak Tersentuh', desc: 'Menang tanpa kena damage', gems: 30, test: s => s.stats.flawless >= 1 },
  { id: 'wave10', name: 'Tahan Banting', desc: 'Sampai wave 10 di Survival', gems: 40, test: s => (s.best?.wave || 0) >= 10 },
  { id: 'wave25', name: 'Benteng Besi', desc: 'Sampai wave 25 di Survival', gems: 80, test: s => (s.best?.wave || 0) >= 25 },
  { id: 'rush', name: 'Pembantai Boss', desc: 'Tamatin Boss Rush', gems: 100, test: s => s.stats.rushDone >= 1 },
  { id: 'coop', name: 'Partner Sejati', desc: 'Menang co-op bareng temen', gems: 30, test: s => s.stats.coopWins >= 1 },
  { id: 'bounty5', name: 'Pemburu Bayaran', desc: 'Selesain 5 bounty di free roam', gems: 40, test: s => s.stats.bounties >= 5 },
  { id: 'pick20', name: 'Pemulung', desc: 'Ambil 20 power-up', gems: 20, test: s => s.stats.pickups >= 20 },
  { id: 'barrel10', name: 'Tukang Ledak', desc: 'Ledakin 10 tong', gems: 20, test: s => s.stats.barrels >= 10 },
  { id: 'dodge100', name: 'Licin', desc: 'Dodge roll 100x', gems: 25, test: s => s.stats.dodges >= 100 },
  { id: 'photo', name: 'Fotografer', desc: 'Pake mode foto', gems: 10, test: s => s.stats.photos >= 1 },
];

export const DAILY = [100, 150, 200, 15, 300, 400, 40]; // day 4 and 7 are gems
export const MISSIONS = [
  { id: 'kill', name: 'Hancurin 8 robot', goal: 8, key: 'kills', coins: 300 },
  { id: 'ult', name: 'Pakai ultimate 3x', goal: 3, key: 'ults', coins: 250 },
  { id: 'win', name: 'Menangin 3 level', goal: 3, key: 'wins', coins: 350 },
  { id: 'chest', name: 'Buka 3 peti free roam', goal: 3, key: 'chests', coins: 300 },
  { id: 'dmg', name: 'Kasih 5000 damage', goal: 5000, key: 'dmg', coins: 300 },
];
export const SPIN = [
  { t: 'coins', v: 200, label: '200 koin' }, { t: 'gems', v: 10, label: '10 gem' }, { t: 'item', v: 'repair', label: 'Repair Kit' },
  { t: 'coins', v: 500, label: '500 koin' }, { t: 'item', v: 'cell', label: 'Energy Cell' }, { t: 'gems', v: 30, label: '30 gem' },
  { t: 'item', v: 'crate', label: 'Mystery Crate' }, { t: 'coins', v: 1000, label: '1000 koin' },
];
export const PRESETS = [
  { name: 'Brawler', cfg: { head: 'knight', body: 'heavy', arms: 'heavy', legs: 'heavy', wl: 'fist', wr: 'hammer', parts: ['jetpack'], skin: 'shutter', c1: '#d7261e', c2: '#3b4148', c3: '#ffc21a', def: 'barrier', ult: 'nova' } },
  { name: 'Sniper', cfg: { head: 'hunter', body: 'slim', arms: 'slim', legs: 'raptor', wl: 'blaster', wr: 'plasma', parts: ['laser'], skin: 'blue', c1: '#2b6fe0', c2: '#e8eaed', c3: '#18b6c9', def: 'phase', ult: 'orbital' } },
  { name: 'Ninja', cfg: { head: 'samurai', body: 'standard', arms: 'slim', legs: 'biped', wl: 'blade', wr: 'blade', parts: ['wings'], skin: 'std', c1: '#1c1f23', c2: '#c03fd1', c3: '#ff4f9a', def: 'reflect', ult: 'overdrive' } },
  { name: 'Tank', cfg: { head: 'cyclops', body: 'tank', arms: 'heavy', legs: 'tread', wl: 'gatling', wr: 'drill', parts: ['rocket'], skin: 'rust', c1: '#c9a66b', c2: '#1c1f23', c3: '#ff6a13', def: 'fortify', ult: 'storm' } },
];
