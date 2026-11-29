// Semua gambar digambar dengan bentuk canvas di kode — tanpa file gambar.
import {
  VIEW_W, VIEW_H, HEADER_H, TOOLBAR, TOOLBAR_Y, TOOLBAR_H, STATUS_Y,
  GROUND_Y, WATER_Y, CLIFF_L, CLIFF_R, ANCHORS, MATERIALS, CHALLENGES,
} from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(ctx, world, time) {
  drawSky(ctx, time);
  drawCliffs(ctx, time);
  drawRiver(ctx, time);
  drawLinks(ctx, world);
  drawJoints(ctx, world);
  drawBodies(ctx, world);
  drawParticles(ctx, world);
  drawDragPreview(ctx, world);
  drawHeader(ctx, world);
  drawToolbar(ctx, world);
  drawStatusBar(ctx, world);
  drawToasts(ctx, world);
  if (world.banner) drawBanner(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world, time);
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#8ec9ee');
  g.addColorStop(0.55, '#cfe9f7');
  g.addColorStop(0.78, '#f6e3b4');
  g.addColorStop(1, '#e8c98f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari sore.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(1120, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
  ctx.beginPath(); ctx.arc(1120, 110, 66, 0, Math.PI * 2); ctx.fill();
  // Awan bergerak pelan.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [[180, 90, 1], [520, 60, 0.7], [860, 130, 0.85], [300, 170, 0.6]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + time * 6 * s) % (VIEW_W + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(x, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * s, cy + 6 * s, 44 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36 * s, cy + 7 * s, 40 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bukit jauh.
  ctx.fillStyle = '#9db98a';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(200, 380, 420, 460);
  ctx.quadraticCurveTo(640, 520, 880, 450);
  ctx.quadraticCurveTo(1100, 390, 1280, 460);
  ctx.lineTo(1280, VIEW_H); ctx.lineTo(0, VIEW_H);
  ctx.closePath(); ctx.fill();
}

function drawCliffs(ctx, time) {
  // Tebing kiri dan kanan: batu berlapis + rumput di atasnya.
  for (const [x0, x1] of [[0, CLIFF_L], [CLIFF_R, VIEW_W]]) {
    const g = ctx.createLinearGradient(x0, GROUND_Y, x0, VIEW_H);
    g.addColorStop(0, '#8a6a44');
    g.addColorStop(1, '#5d4429');
    ctx.fillStyle = g;
    ctx.fillRect(x0, GROUND_Y, x1 - x0, VIEW_H - GROUND_Y);
    // Lapisan batu.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let y = GROUND_Y + 26; y < VIEW_H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, y + 5, x0 + (x1 - x0) * 0.6, y - 5, x1, y + 2);
      ctx.stroke();
    }
    // Rumput.
    ctx.fillStyle = '#5f9e4d';
    ctx.fillRect(x0, GROUND_Y - 6, x1 - x0, 10);
    ctx.fillStyle = '#79b866';
    for (let x = x0 + 6; x < x1; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 6);
      ctx.lineTo(x + 4, GROUND_Y - 16);
      ctx.lineTo(x + 8, GROUND_Y - 6);
      ctx.fill();
    }
    // Sisi jurang yang curam.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    if (x0 === 0) ctx.fillRect(CLIFF_L - 8, GROUND_Y, 8, VIEW_H - GROUND_Y);
    else ctx.fillRect(CLIFF_R, GROUND_Y, 8, VIEW_H - GROUND_Y);
  }
  // Baut jangkar.
  for (const a of ANCHORS) {
    ctx.fillStyle = '#3a3f45';
    ctx.beginPath(); ctx.arc(a.x, a.y - 4, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath(); ctx.arc(a.x, a.y - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a3f45';
    ctx.fillRect(a.x - 1, a.y - 5, 2, 2);
  }
}

function drawRiver(ctx, time) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, '#3d9bd6');
  g.addColorStop(1, '#1d5f8f');
  ctx.fillStyle = g;
  ctx.fillRect(CLIFF_L, WATER_Y, CLIFF_R - CLIFF_L, VIEW_H - WATER_Y);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = WATER_Y + 10 + i * 14;
    ctx.beginPath();
    for (let x = CLIFF_L; x <= CLIFF_R; x += 16) {
      const yy = y + Math.sin(x * 0.05 + time * 2 + i * 1.7) * 3;
      if (x === CLIFF_L) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawLinks(ctx, world) {
  for (const link of world.links) {
    if (!link || link.broken) continue;
    const a = world.points[link.a];
    const b = world.points[link.b];
    if (!a || !b) continue;
    const mat = MATERIALS[link.mat];
    const strain = Math.abs(link.strain || 0);
    const hot = link.kind === 'beam' ? Math.min(1, Math.max(0, (strain - 0.04) / 0.06)) : 0;
    if (link.kind === 'rope') {
      // Tali menggantung melengkung.
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 + Math.max(0, Math.hypot(b.x - a.x, b.y - a.y) * 0.06);
      ctx.strokeStyle = mat.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
      continue;
    }
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = link.mat === 'steel' ? 7 : 9;
    ctx.save();
    if (hot > 0.25) {
      ctx.strokeStyle = `rgba(255, ${Math.round(120 - 80 * hot)}, 40, ${0.25 + hot * 0.6})`;
      ctx.lineWidth = w + 6;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.fillStyle = mat.color;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * w / 2, a.y + ny * w / 2);
    ctx.lineTo(b.x + nx * w / 2, b.y + ny * w / 2);
    ctx.lineTo(b.x - nx * w / 2, b.y - ny * w / 2);
    ctx.lineTo(a.x - nx * w / 2, a.y - ny * w / 2);
    ctx.closePath(); ctx.fill();
    if (link.mat === 'wood') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    } else {
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * w / 4, a.y + ny * w / 4);
      ctx.lineTo(b.x + nx * w / 4, b.y + ny * w / 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawJoints(ctx, world) {
  for (const p of world.points) {
    if (!p || p.kind !== 'joint') continue;
    ctx.fillStyle = '#2f3338';
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7dade';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBodies(ctx, world) {
  for (const p of world.points) {
    if (!p || p.kind === 'joint') continue;
    if (p.kind === 'wheel') drawWheel(ctx, p, world.time);
    else if (p.kind === 'ball') drawBall(ctx, p, '#4a4f55', '#9aa1a8');
    else if (p.kind === 'testball') {
      drawBall(ctx, p, '#7a1f1f', '#c0392b');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('50kg', p.x, p.y + 3);
    } else if (p.kind === 'crate') drawCrate(ctx, p);
  }
}

function drawBall(ctx, p, color, light) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
}

function drawWheel(ctx, p, time) {
  const angle = (p.x * 0.06 + time * 0.4) % (Math.PI * 2);
  ctx.fillStyle = '#22252a';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8b939c';
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22252a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const a = angle + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * p.r * 0.9, p.y + Math.sin(a) * p.r * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#22252a';
  ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
}

function drawCrate(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.y - p.py, p.x - p.px) * 0.3);
  ctx.fillStyle = '#a4713a';
  ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
  ctx.strokeStyle = '#6b4420';
  ctx.lineWidth = 2;
  ctx.strokeRect(-p.r, -p.r, p.r * 2, p.r * 2);
  ctx.beginPath();
  ctx.moveTo(-p.r, -p.r); ctx.lineTo(p.r, p.r);
  ctx.moveTo(p.r, -p.r); ctx.lineTo(-p.r, p.r);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles.list) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'plank') {
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.angle);
      ctx.fillRect(-pt.size, -2.5, pt.size * 2, 5);
    } else {
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawDragPreview(ctx, world) {
  const d = world.drag;
  if (!d || !d.show) return;
  const mat = MATERIALS[world.material];
  ctx.save();
  ctx.strokeStyle = d.valid ? mat.light : '#e74c3c';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(d.x0, d.y0); ctx.lineTo(d.x1, d.y1); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = d.valid ? '#2c7a3f' : '#c0392b';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  const label = d.valid ? `Biaya ${d.cost}` : (d.reason || 'Tidak bisa');
  ctx.fillText(label, Math.min(d.x1, d.x0) + 8, Math.min(d.y1, d.y0) - 8);
  ctx.restore();
}

function drawHeader(ctx, world) {
  ctx.fillStyle = 'rgba(20, 28, 38, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, HEADER_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('RUNTUH! Bengkel Jembatan', 12, 27);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'right';
  const budgetColor = world.budget <= 10 ? '#ff8a7a' : '#bff0c0';
  ctx.fillStyle = budgetColor;
  ctx.fillText(`Anggaran: ${world.budget} / 60`, VIEW_W - 12, 26);
  ctx.fillStyle = '#cfe9f7';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  const windTxt = world.windOn ? `Angin ${world.wind > 0 ? '→' : '←'} ${Math.abs(world.wind).toFixed(1)}` : 'Angin mati';
  const gTxt = world.gravityLow ? 'Gravitasi rendah' : 'Gravitasi normal';
  ctx.fillText(`${windTxt}   •   ${gTxt}${world.quakeTime > 0 ? '   •   GEMPA!' : ''}`, VIEW_W / 2 + 60, 25);
}

function toolbarButtonState(world, def) {
  if (def.group === 'material') return world.tool === def.id;
  if (def.group === 'spawn') return world.tool === def.id;
  if (def.id === 'toggle-wind') return world.windOn;
  if (def.id === 'toggle-gravity') return world.gravityLow;
  if (def.id === 'toggle-quake') return world.quakeTime > 0;
  return false;
}

function drawToolbar(ctx, world) {
  for (const def of TOOLBAR) {
    const active = toolbarButtonState(world, def);
    ctx.fillStyle = active ? '#ffd76a' : 'rgba(20, 28, 38, 0.78)';
    roundRect(ctx, def.x, def.y, def.w, def.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#8a6d1a' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, def.x, def.y, def.w, def.h, 8);
    ctx.stroke();
    ctx.fillStyle = active ? '#231f0a' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.label, def.x + def.w / 2, def.y + 24);
  }
}

function drawStatusBar(ctx, world) {
  ctx.fillStyle = 'rgba(20, 28, 38, 0.82)';
  ctx.fillRect(0, STATUS_Y, VIEW_W, VIEW_H - STATUS_Y);
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  let x = 12;
  const c = world.challenge;
  const items = [
    { label: 'JEMBATAN', value: c.bridge ? 'LULUS ✓' : 'belum', done: c.bridge },
    { label: 'MENARA', value: `${c.tower.toFixed(1)} m  (rekor ${world.records.tower.toFixed(1)} m)`, done: false },
    { label: 'KENDARAAN', value: `${c.vehicle.toFixed(1)} m  (rekor ${world.records.vehicle.toFixed(1)} m)`, done: false },
  ];
  for (const it of items) {
    ctx.fillStyle = it.done ? '#7be495' : '#ffd76a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(it.label, x, STATUS_Y + 18);
    x += ctx.measureText(it.label).width + 6;
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(it.value, x, STATUS_Y + 18);
    x += ctx.measureText(it.value).width + 22;
  }
  ctx.fillStyle = '#9fc3d8';
  ctx.textAlign = 'right';
  ctx.fillText('Seret untuk pasang balok • Klik untuk spawn • T = uji beban • P = jeda • M = suara', VIEW_W - 12, STATUS_Y + 18);
}

function drawToasts(ctx, world) {
  ctx.textAlign = 'center';
  let y = 108;
  for (const t of world.toasts) {
    const alpha = Math.min(1, t.life);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 14px sans-serif';
    const w = ctx.measureText(t.text).width + 28;
    ctx.fillStyle = 'rgba(20, 28, 38, 0.85)';
    roundRect(ctx, VIEW_W / 2 - w / 2, y, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(t.text, VIEW_W / 2, y + 19);
    ctx.restore();
    y += 34;
  }
}

function drawBanner(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 28, 38, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.banner.title, VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(world.banner.sub, VIEW_W / 2, VIEW_H / 2 + 30);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 20, 30, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('RUNTUH!', VIEW_W / 2, 210);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('Bengkel Jembatan', VIEW_W / 2, 258);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#d9ecf7';
  ctx.fillText('Bangun jembatan dari kayu, baja, dan tali. Tahan beban, angin, dan gempa.', VIEW_W / 2, 300);
  ctx.fillText('Loloskan bola uji 50 kg ke seberang, bangun menara tertinggi,', VIEW_W / 2, 326);
  ctx.fillText('atau lajukan mobil sejauh mungkin. Anggaranmu: 60.', VIEW_W / 2, 352);
  // Tombol mulai.
  const pulse = 1 + Math.sin(time * 3) * 0.03;
  const bw = 320 * pulse;
  const bh = 64;
  const bx = VIEW_W / 2 - bw / 2;
  const by = 540;
  ctx.fillStyle = '#ffd76a';
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6d1a';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.stroke();
  ctx.fillStyle = '#231f0a';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('MULAI MEMBANGUN', VIEW_W / 2, by + 41);
  ctx.fillStyle = '#9fc3d8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Klik atau tekan tombol apa saja untuk mulai', VIEW_W / 2, by + 92);
  ctx.restore();
}

export { CHALLENGES };
