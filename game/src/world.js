// Keadaan dunia: titik, penghubung, anggaran, tantangan, dan rekor.
// world.js tidak menggambar apa-apa; render.js yang membaca keadaan ini.
import {
  ANCHORS, BUDGET_TOTAL, CLIFF_L, CLIFF_R, GRID, GROUND_Y,
  MATERIALS, RECORDS_KEY, SPAWNS, TEST_BALL, WATER_Y,
} from './config.js';
import { stepPhysics, angleBetween, includedAngle } from './physics.js';
import { makeRng } from './random.js';
import { spawnDebris, spawnSplash, spawnDust, stepParticles, createParticles } from './particles.js';
import { sfx } from './audio.js';

export function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw) return { tower: 0, vehicle: 0, bridge: false, ...JSON.parse(raw) };
  } catch { /* abaikan */ }
  return { tower: 0, vehicle: 0, bridge: false };
}

export function saveRecords(records) {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(records)); } catch { /* abaikan */ }
}

export function createWorld() {
  return {
    screen: 'title',
    time: 0,
    points: [],
    links: [],
    foldPairs: [],
    nextPointId: 0,
    nextLinkId: 0,
    budget: BUDGET_TOTAL,
    spent: 0,
    tool: 'mat-wood',
    material: 'wood',
    wind: 0,
    windOn: false,
    quakeTime: 0,
    gravityScale: 1,
    gravityLow: false,
    paused: false,
    drag: null,
    hover: null,
    toasts: [],
    particles: createParticles(),
    rng: makeRng(20261129),
    records: loadRecords(),
    challenge: { bridge: false, bridgeTime: 0, tower: 0, vehicle: 0 },
    stats: { beams: 0, snaps: 0, balls: 0, tests: 0 },
    banner: null,
    bannerTime: 0,
    testBallId: null,
    muted: false,
  };
}

export function addPoint(world, x, y, opts = {}) {
  const id = world.nextPointId++;
  const p = {
    id, x, y, px: x, py: y,
    invMass: opts.pinned ? 0 : 1 / (opts.mass || 1),
    pinned: !!opts.pinned,
    r: opts.r || 0,
    kind: opts.kind || 'joint',
    inWater: false,
  };
  world.points[id] = p;
  return p;
}

export function findPointAt(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.points) {
    if (!p || p.kind !== 'joint') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function snapTarget(world, x, y) {
  for (const a of ANCHORS) {
    if (Math.hypot(a.x - x, a.y - y) < 26) return { x: a.x, y: a.y, anchor: true };
  }
  const joint = findPointAt(world, x, y, 24);
  if (joint) return { x: joint.x, y: joint.y, joint };
  return { x: Math.round(x / GRID) * GRID, y: Math.round(y / GRID) * GRID, grid: true };
}

function beamCost(mat, len) {
  const m = MATERIALS[mat];
  return Math.max(1, Math.ceil(len / m.costUnit) * m.costPer);
}

export function addBeam(world, x0, y0, x1, y1, mat, free = false) {
  const m = MATERIALS[mat];
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 12) return { ok: false, reason: 'Terlalu pendek' };
  if (len > m.maxLen) return { ok: false, reason: `Terlalu panjang (maks ${m.maxLen}px)` };
  const cost = free ? 0 : beamCost(mat, len);
  if (!free && cost > world.budget) return { ok: false, reason: 'Anggaran habis' };
  let a = findPointAt(world, x0, y0, 6) || null;
  let b = findPointAt(world, x1, y1, 6) || null;
  const pinnedA = ANCHORS.some((an) => Math.hypot(an.x - x0, an.y - y0) < 6);
  const pinnedB = ANCHORS.some((an) => Math.hypot(an.x - x1, an.y - y1) < 6);
  if (!a) a = addPoint(world, x0, y0, { pinned: pinnedA });
  if (!b) b = addPoint(world, x1, y1, { pinned: pinnedB });
  if (a.id === b.id) return { ok: false, reason: 'Titik sama' };
  for (const l of world.links) {
    if (!l.broken && ((l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id))) {
      return { ok: false, reason: 'Sudah ada balok di sini' };
    }
  }
  const link = {
    id: world.nextLinkId++, a: a.id, b: b.id, rest: len,
    kind: mat === 'rope' ? 'rope' : 'beam', mat, broken: false, strain: 0,
  };
  world.links[link.id] = link;
  // Catat sudut awal tiap pasangan balok di tiap sambungan, untuk cek lipatan.
  if (link.kind === 'beam') {
    for (const pid of [a.id, b.id]) {
      const others = world.links.filter(
        (l) => l && !l.broken && l.kind === 'beam' && l.id !== link.id && (l.a === pid || l.b === pid),
      );
      for (const o of others) {
        const p = world.points[pid];
        const endA = world.points[link.a === pid ? link.b : link.a];
        const endB = world.points[o.a === pid ? o.b : o.a];
        const angle0 = includedAngle(
          angleBetween(p.x, p.y, endA.x, endA.y),
          angleBetween(p.x, p.y, endB.x, endB.y),
        );
        // Hanya pasangan yang nyaris lurus (balok lanjutan) yang bisa
        // "terlipat": diagonal rangka memang boleh berputar di sambungan.
        const straight = angle0 > (Math.PI * 5) / 6 || angle0 < Math.PI / 6;
        if (straight) world.foldPairs.push({ p: pid, a: link.id, b: o.id, angle0 });
      }
    }
  }
  if (!free) { world.budget -= cost; world.spent += cost; }
  world.stats.beams++;
  return { ok: true, link, cost };
}

export function spawnItem(world, kind, x, y, free = false) {
  const spec = SPAWNS[kind];
  if (!spec) return { ok: false, reason: 'Tidak dikenal' };
  if (!free && spec.cost > world.budget) return { ok: false, reason: 'Anggaran habis' };
  if (kind === 'cart') {
    const built = buildCart(world, x, y, free);
    if (!built.ok) return built;
  } else {
    const p = addPoint(world, x, y, { r: spec.radius, kind, mass: spec.mass });
    p.cartId = null;
    if (kind === 'wheel') p.wheel = true;
  }
  if (!free) { world.budget -= spec.cost; world.spent += spec.cost; }
  world.stats.balls++;
  return { ok: true };
}

function buildCart(world, x, y, free) {
  const wheelR = 16;
  const w1 = addPoint(world, x - 26, y, { r: wheelR, kind: 'wheel', mass: 2 });
  const w2 = addPoint(world, x + 26, y, { r: wheelR, kind: 'wheel', mass: 2 });
  const c1 = addPoint(world, x - 26, y - 26, { kind: 'joint', mass: 1 });
  const c2 = addPoint(world, x + 26, y - 26, { kind: 'joint', mass: 1 });
  const cartId = `cart-${world.nextLinkId}`;
  for (const p of [w1, w2, c1, c2]) p.cartId = cartId;
  const mk = (a, b, kind, mat) => {
    const link = {
      id: world.nextLinkId++, a: a.id, b: b.id,
      rest: Math.hypot(b.x - a.x, b.y - a.y), kind, mat, broken: false, strain: 0,
    };
    world.links[link.id] = link;
    return link;
  };
  mk(w1, c1, 'beam', 'wood');
  mk(w2, c2, 'beam', 'wood');
  mk(c1, c2, 'beam', 'wood');
  mk(w1, c2, 'rope', 'rope');
  mk(w2, c1, 'rope', 'rope');
  return { ok: true, cartId };
}

export function eraseAt(world, x, y) {
  let bestLink = null;
  let bestD = 14;
  for (const l of world.links) {
    if (!l || l.broken) continue;
    const a = world.points[l.a];
    const b = world.points[l.b];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const len2 = abx * abx + aby * aby || 1;
    let t = ((x - a.x) * abx + (y - a.y) * aby) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (a.x + abx * t), y - (a.y + aby * t));
    if (d < bestD) { bestD = d; bestLink = l; }
  }
  let bestBall = null;
  let bestBd = 1e9;
  for (const p of world.points) {
    if (!p || p.kind === 'joint' || p.pinned) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < p.r + 8 && d < bestBd) { bestBd = d; bestBall = p; }
  }
  if (bestBall && (!bestLink || bestBd < 40)) {
    refundBall(world, bestBall);
    return { ok: true, what: 'benda' };
  }
  if (bestLink) {
    refundLink(world, bestLink);
    return { ok: true, what: 'balok' };
  }
  return { ok: false, reason: 'Tidak ada yang kena' };
}

function refundLink(world, link) {
  const m = MATERIALS[link.mat];
  const cost = Math.max(1, Math.ceil(link.rest / m.costUnit) * m.costPer);
  link.broken = true;
  world.links[link.id] = undefined;
  world.budget = Math.min(BUDGET_TOTAL, world.budget + cost);
  world.spent = Math.max(0, world.spent - cost);
  pruneOrphanJoints(world);
}

function refundBall(world, p) {
  const spec = SPAWNS[p.kind];
  if (p.cartId) {
    for (const q of world.points) {
      if (q && q.cartId === p.cartId) world.points[q.id] = undefined;
    }
    for (const l of world.links) {
      if (!l) continue;
      const a = world.points[l.a];
      const b = world.points[l.b];
      if (!a || !b) world.links[l.id] = undefined;
    }
    world.budget = Math.min(BUDGET_TOTAL, world.budget + SPAWNS.cart.cost);
    world.spent = Math.max(0, world.spent - SPAWNS.cart.cost);
    pruneOrphanJoints(world);
    return;
  }
  if (p.kind === 'wheel' || p.kind === 'crate' || p.kind === 'ball') {
    world.budget = Math.min(BUDGET_TOTAL, world.budget + (spec ? spec.cost : 0));
    world.spent = Math.max(0, world.spent - (spec ? spec.cost : 0));
  }
  world.points[p.id] = undefined;
  for (const l of world.links) {
    if (l && (l.a === p.id || l.b === p.id)) world.links[l.id] = undefined;
  }
  pruneOrphanJoints(world);
}

function pruneOrphanJoints(world) {
  for (const p of world.points) {
    if (!p || p.kind !== 'joint' || p.pinned) continue;
    const used = world.links.some((l) => l && (l.a === p.id || l.b === p.id));
    if (!used) world.points[p.id] = undefined;
  }
}

export function dropTestBall(world) {
  const x = CLIFF_L - 60;
  const y = GROUND_Y - TEST_BALL.radius - 4;
  const p = addPoint(world, x, y, { r: TEST_BALL.radius, kind: 'testball', mass: TEST_BALL.mass });
  world.testBallId = p.id;
  world.stats.tests++;
  toast(world, 'Bola uji 50 kg dilepas!');
  sfx.spawn();
  return p;
}

export function clearWorld(world) {
  const fresh = createWorld();
  fresh.screen = world.screen;
  fresh.records = world.records;
  Object.keys(world).forEach((k) => { world[k] = fresh[k]; });
  toast(world, 'Bengkel dibersihkan. Anggaran kembali 60.');
}

export function toast(world, text) {
  world.toasts.push({ text, life: 2.6 });
  if (world.toasts.length > 3) world.toasts.shift();
}

export function showBanner(world, title, sub) {
  world.banner = { title, sub };
  world.bannerTime = 4;
}

function updateChallenges(world) {
  const c = world.challenge;
  // Menara: titik struktur (sambungan) tertinggi di atas tanah.
  let top = GROUND_Y;
  for (const p of world.points) {
    if (!p || p.kind !== 'joint') continue;
    if (p.y < top) top = p.y;
  }
  const towerM = Math.max(0, (GROUND_Y - top) / 20);
  if (towerM > c.tower) {
    c.tower = towerM;
    if (towerM > world.records.tower) {
      world.records.tower = Math.round(towerM * 10) / 10;
      saveRecords(world.records);
    }
  }
  // Kendaraan: roda/mobil terjauh ke kanan.
  let far = CLIFF_L;
  for (const p of world.points) {
    if (!p || p.kind !== 'wheel') continue;
    if (p.x > far) far = p.x;
  }
  const vehicleM = Math.max(0, (far - CLIFF_L) / 20);
  if (vehicleM > c.vehicle) {
    c.vehicle = vehicleM;
    if (vehicleM > world.records.vehicle) {
      world.records.vehicle = Math.round(vehicleM * 10) / 10;
      saveRecords(world.records);
    }
  }
  // Jembatan: bola uji sampai di tebing kanan.
  if (!c.bridge && world.testBallId !== null) {
    const tb = world.points[world.testBallId];
    if (tb && tb.x > CLIFF_R + 10 && tb.y < GROUND_Y + 4) {
      c.bridge = true;
      world.records.bridge = true;
      saveRecords(world.records);
      showBanner(world, 'JEMBATAN LULUS!', 'Bola uji 50 kg sampai di seberang. Kerja bagus, Tukang!');
      toast(world, 'Tantangan JEMBATAN selesai!');
      sfx.success();
    }
  }
}

export function stepWorld(world, dt) {
  if (world.paused) return;
  if (world.quakeTime > 0) { /* gempa berjalan di stepPhysics */ }
  if (world.windOn) {
    world.wind = Math.sin(world.time * 0.5) * 0.9;
  } else {
    world.wind = 0;
  }
  const events = {
    onBreak(link) {
      world.stats.snaps++;
      const a = world.points[link.a];
      const b = world.points[link.b];
      if (a && b) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const mat = MATERIALS[link.mat];
        spawnDebris(world.particles, mx, my, mat.color, 6, world.rng);
        spawnDust(world.particles, mx, my, 3, world.rng);
      }
      sfx.snap();
      if (world.stats.snaps === 1) toast(world, 'Krak! Balok patah — perkuat sambungannya.');
    },
    onSplash(x, y) {
      spawnSplash(world.particles, x, y, 10, world.rng);
      sfx.splash();
    },
    onThud(mag) {
      if (mag > 0.5) sfx.thud();
    },
    onCreak() {
      if (world.rng() < 0.02) sfx.creak();
    },
  };
  // Motor mobil: seluruh mobil bergerak sebagai satu kesatuan mendatar
  // (kecepatan mendatar disamakan, lalu dipertahankan ~2,2 px/frame).
  // Kalau roda dan sasis kecepatannya berbeda, rangka mobil miring
  // lalu robek sendiri — sasis tertinggal atau mendahului roda.
  const cartPts = world.points.filter((p) => p && p.cartId);
  if (cartPts.length) {
    let vx = 0;
    for (const p of cartPts) vx += p.x - p.px;
    vx /= cartPts.length;
    if (vx < 2.2) vx += 0.05;
    for (const p of cartPts) p.px = p.x - vx;
  }
  // Satu langkah penuh (tanpa sub-langkah): solver yang lunak membiarkan
  // struktur melendut pelan-pelan alih-alih menumpuk tegangan.
  stepPhysics(world, dt, events);
  stepParticles(world.particles, dt);
  for (const t of world.toasts) t.life -= dt;
  world.toasts = world.toasts.filter((t) => t.life > 0);
  if (world.bannerTime > 0) {
    world.bannerTime -= dt;
    if (world.bannerTime <= 0) world.banner = null;
  }
  updateChallenges(world);
}
