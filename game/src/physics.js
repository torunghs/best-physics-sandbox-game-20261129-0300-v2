// Mesin fisika verlet buatan sendiri: titik + penghubung jarak.
// Balok menahan tarik dan tekan; tali hanya menarik. Balok putus kalau
// meregang melewati batas materialnya, atau kalau sambungannya terlipat
// terlalu jauh dari bentuk saat dibangun. Bola dan roda bertabrakan
// dengan balok dan menyalurkan beban ke ujung balok.
import {
  GROUND_Y, WATER_Y, RIVERBED_Y, CLIFF_L, CLIFF_R, MATERIALS,
} from './config.js';

const ITERATIONS = 5;

export function angleBetween(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Sudut terkecil antara dua arah (0..π), supaya pasangan yang selisihnya
// dekat 180° tidak meloncat saat arahnya melewati batas ±π.
export function includedAngle(a, b) {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

function linkLength(world, link) {
  const a = world.points[link.a];
  const b = world.points[link.b];
  return Math.hypot(b.x - a.x, b.y - a.y);
}

// Satu langkah simulasi. `events` menerima onBreak(link), onSplash(x, y),
// onThud(mag) dan onCreak() dari dunia; mesin tidak tahu soal skor.
export function stepPhysics(world, dt, events) {
  const pts = world.points;
  const g = 900 * world.gravityScale;
  const windAcc = world.wind * 260;
  const quake = world.quakeTime > 0
    ? Math.sin(world.time * 38) * 620 * Math.min(1, world.quakeTime)
    : 0;
  const dt2 = dt * dt;

  for (const p of pts) {
    if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
    const damp = p.inWater ? 0.94 : 0.999;
    const vx = (p.x - p.px) * damp;
    const vy = (p.y - p.py) * damp;
    const nx = p.x + vx + (windAcc + quake) * dt2;
    const ny = p.y + vy + g * dt2 * (p.inWater ? 0.25 : 1);
    p.px = p.x; p.py = p.y;
    p.x = nx; p.y = ny;
  }

  // Relaksasi penghubung. Regangan dibaca pada pass pertama, sebelum
  // solver mengembalikan panjang istirahat.
  for (let it = 0; it < ITERATIONS; it++) {
    for (const link of world.links) {
      if (link.broken) continue;
      const a = pts[link.a];
      const b = pts[link.b];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 0.0001;
      if (it === 0) link.strain = (len - link.rest) / link.rest;
      if (link.kind === 'rope' && len <= link.rest) continue;
      const diff = (len - link.rest) / len;
      const wa = a.invMass;
      const wb = b.invMass;
      const sum = wa + wb;
      if (sum === 0) continue;
      const fa = (wa / sum) * diff;
      const fb = (wb / sum) * diff;
      a.x += dx * fa; a.y += dy * fa;
      b.x -= dx * fb; b.y -= dy * fb;
    }
  }

  // Bola/roda/peti bertabrakan dengan balok; beban diteruskan ke ujung.
  // Koreksi posisi ikut menggeser posisi sebelumnya supaya tidak ada
  // kecepatan buatan (kalau tidak, bola bisa terlempar ke atas).
  // Satu bola hanya ditangani balok yang paling dalam menusuknya.
  const collided = new Set();
  for (const p of pts) {
    if (p.r <= 0 || p.kind === 'joint' || collided.has(p.id)) continue;
    let best = null;
    let bestDepth = 0;
    for (const link of world.links) {
      if (link.broken || link.kind !== 'beam') continue;
      // Roda mobil tidak bertabrakan dengan baloknya sendiri.
      if (link.a === p.id || link.b === p.id) continue;
      const a = pts[link.a];
      const b = pts[link.b];
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len2 = abx * abx + aby * aby || 0.0001;
      let t = ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = a.x + abx * t;
      const cy = a.y + aby * t;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy);
      const depth = p.r - dist;
      // Balok yang hampir datar "menempel" bola yang berada ≤3 px di
      // atasnya: bola ikut melendut/membal bersama balok, supaya roda
      // tidak kehilangan kontak saat dek bergerak lalu jatuh menembus
      // balok (normal berbalik begitu pusat bola melewati garis balok).
      const beamAngle = Math.abs(Math.atan2(aby, abx));
      const glue = (beamAngle < 0.26 || beamAngle > Math.PI - 0.26)
        && dist < p.r + 3 && dist > 0.001 && dy / dist < -0.5;
      const effDepth = depth + (glue ? 3 : 0);
      if (effDepth > bestDepth) { bestDepth = effDepth; best = { link, a, b, dx, dy, dist, depth, glue }; }
    }
    if (!best) continue;
    collided.add(p.id);
    const { link, a, b } = best;
    let { dx, dy, dist } = best;
    if (dist < 0.5) {
      // Tepat di garis balok: pakai normal balok supaya arahnya stabil.
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const len = Math.hypot(abx, aby) || 1;
      dx = -aby / len; dy = abx / len;
      if (dy < 0) { dx = -dx; dy = -dy; }
      dist = 1;
    }
    const push = best.depth / dist;
    const px = dx * push;
    const py = dy * push;
    p.x += px; p.y += py;
    p.px += px; p.py += py;
    // Bola yang menempel balok datar ikut bergerak vertikal bersama
    // balok (kecepatan vertikal disamakan sebelum beban diteruskan).
    if (best.glue) {
      const beamVy = ((a.y - a.py) + (b.y - b.py)) / 2;
      p.py = p.y - beamVy;
    }
    // Salurkan sebagian dorongan ke kedua ujung balok.
    const load = 0.22;
    const wa = a.invMass / (a.invMass + b.invMass + 0.0001);
    const ax = -px * load * wa;
    const ay = -py * load * wa;
    const bx = -px * load * (1 - wa);
    const by = -py * load * (1 - wa);
    a.x += ax; a.y += ay; a.px += ax; a.py += ay;
    b.x += bx; b.y += by; b.px += bx; b.py += by;
    const impact = Math.abs((p.x - p.px) * px + (p.y - p.py) * py);
    if (impact > 2.2 && events.onThud) events.onThud(Math.min(1, impact / 14));
  }

  // Tabrakan dengan tanah, dinding jurang, dan air.
  for (const p of pts) {
    if (p.pinned) continue;
    const overLand = p.x < CLIFF_L || p.x > CLIFF_R;
    if (overLand && p.y + p.r > GROUND_Y) {
      p.y = GROUND_Y - p.r;
      // Gesekan tanah: redam gerak mendatar secukupnya (roda hampir
      // bebas menggelinding; kalau terlalu kuat, mobil robek sendiri
      // karena roda melambat sementara sasisnya tidak).
      const keep = p.kind === 'wheel' ? 0.995 : p.kind === 'joint' ? 0.82 : 0.96;
      p.px = p.x - (p.x - p.px) * keep;
    }
    if (!overLand && p.y + p.r > GROUND_Y) {
      // Dinding jurang: jangan tembus tebing dari samping.
      if (p.x - p.r < CLIFF_L && p.x > CLIFF_L - 40) p.x = CLIFF_L + p.r;
      if (p.x + p.r > CLIFF_R && p.x < CLIFF_R + 40) p.x = CLIFF_R - p.r;
    }
    const inGap = p.x > CLIFF_L && p.x < CLIFF_R;
    if (inGap && p.y > WATER_Y && !p.inWater) {
      p.inWater = true;
      if (events.onSplash) events.onSplash(p.x, WATER_Y);
    }
    if (inGap && p.y + p.r > RIVERBED_Y) {
      p.y = RIVERBED_Y - p.r;
      p.px = p.x - (p.x - p.px) * 0.7;
    }
    if (p.y > 712) { p.y = 712; p.py = p.y; }
    if (p.x < p.r) { p.x = p.r; }
    if (p.x > 1280 - p.r) { p.x = 1280 - p.r; }
  }

  // Cek putus: regang berlebih, lalu lipatan sambungan.
  const broken = [];
  for (const link of world.links) {
    if (link.broken) continue;
    const mat = MATERIALS[link.mat] || MATERIALS.wood;
    // Balok putus karena meregang ATAU tertekan melewati batas; tali yang
    // kendur (regangan negatif) tidak putus — tali hanya putus saat ditarik.
    if (link.kind === 'rope') {
      if (link.strain > mat.stretch - 1) broken.push(link);
    } else if (Math.abs(link.strain) > mat.stretch - 1) broken.push(link);
  }
  for (const pair of world.foldPairs) {
    const la = world.links[pair.a];
    const lb = world.links[pair.b];
    if (!la || !lb || la.broken || lb.broken) continue;
    if (la.kind !== 'beam' || lb.kind !== 'beam') continue;
    const p = pts[pair.p];
    const a1 = pts[la.a === pair.p ? la.b : la.a];
    const a2 = pts[lb.a === pair.p ? lb.b : lb.a];
    const now = includedAngle(
      angleBetween(p.x, p.y, a1.x, a1.y),
      angleBetween(p.x, p.y, a2.x, a2.y),
    );
    const dev = Math.abs(now - pair.angle0);
    const matA = MATERIALS[la.mat];
    const matB = MATERIALS[lb.mat];
    const lim = Math.min(matA.foldDeg, matB.foldDeg) * Math.PI / 180;
    // Lipatan harus bertahan beberapa frame sebelum putus: benturan
    // sesaat (bola mendarat) tidak boleh mematahkan balok; hanya
    // lendutan yang menetap yang mematahkannya.
    if (dev > lim) {
      la.foldFrames = (la.foldFrames || 0) + 1;
      lb.foldFrames = (lb.foldFrames || 0) + 1;
      if (la.foldFrames >= 6 || lb.foldFrames >= 6) {
        const victim = la.foldFrames >= lb.foldFrames ? la : lb;
        broken.push(victim);
        if (world.breakLog) world.breakLog.push({ id: victim.id, fold: dev * 180 / Math.PI, lim: lim * 180 / Math.PI, mat: victim.mat });
      }
    } else {
      la.foldFrames = 0;
      lb.foldFrames = 0;
    }
  }
  const seen = new Set();
  for (const link of broken) {
    if (seen.has(link.id) || link.broken) continue;
    seen.add(link.id);
    link.broken = true;
    // Putusnya balok menyerap energi: redam kecepatan kedua ujungnya
    // supaya tidak ada cambukan yang melempar titik ke atas layar.
    for (const pid of [link.a, link.b]) {
      const p = pts[pid];
      if (p && !p.pinned) {
        p.px = p.x - (p.x - p.px) * 0.4;
        p.py = p.y - (p.y - p.py) * 0.4;
      }
    }
    if (world.breakLog) world.breakLog.push({ id: link.id, strain: link.strain, mat: link.mat });
    if (events.onBreak) events.onBreak(link);
  }

  // Bunyi derit saat ada balok nyaris putus.
  if (events.onCreak) {
    for (const link of world.links) {
      if (link.broken || link.kind !== 'beam') continue;
      if (Math.abs(link.strain) > 0.07) { events.onCreak(); break; }
    }
  }

  world.time += dt;
  if (world.quakeTime > 0) world.quakeTime -= dt;
}
