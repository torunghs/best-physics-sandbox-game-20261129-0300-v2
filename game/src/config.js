// RUNTUH! Bengkel Jembatan — konfigurasi permainan.
// Satu tempat untuk semua angka tata letak, material, dan tantangan,
// supaya render.js dan input.js selalu sepakat soal posisi tombol.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HEADER_H = 40;
export const TOOLBAR_Y = 46;
export const TOOLBAR_H = 38;
export const STATUS_Y = 692;
export const GROUND_Y = 560;
export const WATER_Y = 648;
export const RIVERBED_Y = 706;
export const CLIFF_L = 400;
export const CLIFF_R = 880;
export const GRID = 20;
export const BUDGET_TOTAL = 60;

// Titik jangkar di tebing: balok hanya boleh mulai/berakhir di sini,
// di sambungan yang sudah ada, atau di grid 20 px.
export const ANCHORS = [
  { x: 160, y: GROUND_Y },
  { x: 300, y: GROUND_Y },
  { x: 400, y: GROUND_Y },
  { x: 880, y: GROUND_Y },
  { x: 980, y: GROUND_Y },
  { x: 1120, y: GROUND_Y },
];

// Material balok: biaya per 60 px, panjang maksimum, batas lipat
// sambungan (derajat) dan batas regang sebelum putus.
export const MATERIALS = {
  wood: {
    id: 'wood', label: 'Kayu', key: '1', costPer: 1, costUnit: 60, maxLen: 260,
    foldDeg: 20, stretch: 1.12, color: '#8a5a2b', dark: '#6b4420', light: '#a9743c',
  },
  steel: {
    id: 'steel', label: 'Baja', key: '2', costPer: 2, costUnit: 60, maxLen: 220,
    foldDeg: 30, stretch: 1.1, color: '#5d6d7e', dark: '#424f5e', light: '#7e93a8',
  },
  rope: {
    id: 'rope', label: 'Tali', key: '3', costPer: 1, costUnit: 80, maxLen: 400,
    foldDeg: 90, stretch: 1.25, color: '#c9a227', dark: '#9c7d1c', light: '#e0bc3e',
  },
};

// Benda yang bisa di-spawn dengan klik.
export const SPAWNS = {
  wheel: { id: 'wheel', label: 'Roda', key: '4', cost: 5, radius: 16, mass: 2 },
  ball: { id: 'ball', label: 'Bola Besi', key: '5', cost: 3, radius: 12, mass: 7 },
  crate: { id: 'crate', label: 'Peti', key: '6', cost: 2, radius: 14, mass: 3 },
  cart: { id: 'cart', label: 'Mobil', key: '7', cost: 8, radius: 16, mass: 2 },
};

export const TEST_BALL = { radius: 14, mass: 6, label: 'Bola Uji 50 kg' };

// Tombol toolbar, kiri ke kanan. Hit-test di input.js memakai daftar ini.
export const TOOLBAR = (() => {
  const defs = [];
  let x = 8;
  const push = (id, label, w, group) => {
    defs.push({ id, label, x, y: TOOLBAR_Y, w, h: TOOLBAR_H, group });
    x += w + 6;
  };
  push('mat-wood', 'Kayu [1]', 88, 'material');
  push('mat-steel', 'Baja [2]', 88, 'material');
  push('mat-rope', 'Tali [3]', 88, 'material');
  push('spawn-wheel', 'Roda [4]', 88, 'spawn');
  push('spawn-ball', 'Bola [5]', 88, 'spawn');
  push('spawn-crate', 'Peti [6]', 88, 'spawn');
  push('spawn-cart', 'Mobil [7]', 88, 'spawn');
  push('tool-erase', 'Hapus [X]', 88, 'tool');
  push('tool-test', 'UJI BEBAN [T]', 104, 'tool');
  push('tool-clear', 'Bersihkan [C]', 104, 'tool');
  push('toggle-wind', 'Angin [W]', 88, 'toggle');
  push('toggle-quake', 'Gempa [E]', 88, 'toggle');
  push('toggle-gravity', 'Gravitasi [G]', 96, 'toggle');
  return defs;
})();

export const CHALLENGES = [
  { id: 'bridge', label: 'JEMBATAN', hint: 'Bola uji 50 kg sampai ke tebing kanan' },
  { id: 'tower', label: 'MENARA', hint: 'Bangun setinggi mungkin dari tanah' },
  { id: 'vehicle', label: 'KENDARAAN', hint: 'Mobil melaju sejauh mungkin ke kanan' },
];

export const RECORDS_KEY = 'runtuh-bengkel-jembatan-v2';
