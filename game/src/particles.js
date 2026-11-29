// Partikel: serpihan balok yang putus, cipratan air, debu dan bunga api kecil.
export function createParticles() {
  return { list: [] };
}

export function spawnDebris(parts, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    parts.list.push({
      kind: 'plank',
      x, y,
      vx: (rng() - 0.5) * 260,
      vy: -rng() * 220 - 40,
      angle: rng() * Math.PI,
      rot: (rng() - 0.5) * 12,
      life: 1.1 + rng() * 0.5,
      maxLife: 1.6,
      size: 5 + rng() * 9,
      color,
    });
  }
}

export function spawnSplash(parts, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    parts.list.push({
      kind: 'drop',
      x: x + (rng() - 0.5) * 16, y,
      vx: (rng() - 0.5) * 160,
      vy: -rng() * 260 - 60,
      angle: 0, rot: 0,
      life: 0.5 + rng() * 0.4,
      maxLife: 0.9,
      size: 2 + rng() * 3,
      color: '#7fd4ff',
    });
  }
}

export function spawnDust(parts, x, y, count, rng) {
  for (let i = 0; i < count; i++) {
    parts.list.push({
      kind: 'dust',
      x: x + (rng() - 0.5) * 24, y: y + (rng() - 0.5) * 6,
      vx: (rng() - 0.5) * 40,
      vy: -rng() * 30,
      angle: 0, rot: 0,
      life: 0.6 + rng() * 0.5,
      maxLife: 1.1,
      size: 3 + rng() * 5,
      color: '#cbb98f',
    });
  }
}

export function stepParticles(parts, dt) {
  for (const p of parts.list) {
    p.life -= dt;
    p.vy += 900 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.rot * dt;
    if (p.y > 706) { p.y = 706; p.vy *= -0.3; p.vx *= 0.7; }
  }
  parts.list = parts.list.filter((p) => p.life > 0);
}
