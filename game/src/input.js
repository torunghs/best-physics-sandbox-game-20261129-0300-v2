// Mouse dan keyboard. Semua hit-test tombol memakai TOOLBAR dari config.js
// supaya sama persis dengan yang digambar render.js.
import { TOOLBAR, TOOLBAR_Y, TOOLBAR_H, MATERIALS, SPAWNS, GROUND_Y } from './config.js';
import {
  addBeam, snapTarget, spawnItem, eraseAt, dropTestBall, clearWorld, toast,
} from './world.js';
import { sfx, ensureAudio, setMuted } from './audio.js';

function toCanvas(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (canvas.width / rect.width),
    y: (clientY - rect.top) * (canvas.height / rect.height),
  };
}

function toolbarHit(x, y) {
  if (y < TOOLBAR_Y || y > TOOLBAR_Y + TOOLBAR_H) return null;
  return TOOLBAR.find((d) => x >= d.x && x <= d.x + d.w) || null;
}

export function attachInput(canvas, world) {
  let dragging = false;

  function selectTool(id) {
    world.tool = id;
    if (id === 'mat-wood') world.material = 'wood';
    if (id === 'mat-steel') world.material = 'steel';
    if (id === 'mat-rope') world.material = 'rope';
  }

  function runButton(def) {
    switch (def.id) {
      case 'mat-wood': case 'mat-steel': case 'mat-rope':
      case 'spawn-wheel': case 'spawn-ball': case 'spawn-crate': case 'spawn-cart':
        selectTool(def.id);
        sfx.click();
        break;
      case 'tool-erase':
        selectTool('tool-erase');
        sfx.click();
        break;
      case 'tool-test':
        dropTestBall(world);
        break;
      case 'tool-clear':
        clearWorld(world);
        sfx.erase();
        break;
      case 'toggle-wind':
        world.windOn = !world.windOn;
        toast(world, world.windOn ? 'Angin bertiup!' : 'Angin berhenti.');
        sfx.click();
        break;
      case 'toggle-quake':
        world.quakeTime = 2.5;
        toast(world, 'GEMPA! Tahan strukturnya!');
        sfx.thud();
        break;
      case 'toggle-gravity':
        world.gravityLow = !world.gravityLow;
        world.gravityScale = world.gravityLow ? 0.35 : 1;
        toast(world, world.gravityLow ? 'Gravitasi rendah.' : 'Gravitasi normal.');
        sfx.click();
        break;
      default:
        break;
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const p = toCanvas(canvas, e.clientX, e.clientY);
    if (world.screen === 'title') {
      world.screen = 'play';
      sfx.click();
      return;
    }
    const btn = toolbarHit(p.x, p.y);
    if (btn) { runButton(btn); return; }
    if (p.y < 96 || p.y > 688) return;
    if (world.tool === 'tool-erase') {
      const r = eraseAt(world, p.x, p.y);
      if (r.ok) { toast(world, `Dihapus, anggaran kembali.`); sfx.erase(); }
      return;
    }
    if (world.tool.startsWith('spawn-')) {
      const kind = world.tool.slice('spawn-'.length);
      const r = spawnItem(world, kind, p.x, Math.min(p.y, GROUND_Y - 20));
      if (r.ok) sfx.spawn();
      else toast(world, r.reason || 'Tidak bisa spawn di sini');
      return;
    }
    // Material: mulai seret balok dari titik snap.
    const s = snapTarget(world, p.x, p.y);
    world.drag = { x0: s.x, y0: s.y, x1: s.x, y1: s.y, show: true, valid: false };
    dragging = true;
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(canvas, e.clientX, e.clientY);
    world.hover = p;
    if (!dragging || !world.drag) return;
    const s = snapTarget(world, p.x, p.y);
    const d = world.drag;
    d.x1 = s.x; d.y1 = s.y;
    const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
    const mat = MATERIALS[world.material];
    const cost = Math.max(1, Math.ceil(len / mat.costUnit) * mat.costPer);
    d.cost = cost;
    if (len < 12) { d.valid = false; d.reason = 'Terlalu pendek'; }
    else if (len > mat.maxLen) { d.valid = false; d.reason = `Terlalu panjang (maks ${mat.maxLen}px)`; }
    else if (cost > world.budget) { d.valid = false; d.reason = 'Anggaran tidak cukup'; }
    else { d.valid = true; d.reason = ''; }
  });

  canvas.addEventListener('mouseup', () => {
    if (!dragging || !world.drag) return;
    dragging = false;
    const d = world.drag;
    world.drag = null;
    if (!d.valid) return;
    const r = addBeam(world, d.x0, d.y0, d.x1, d.y1, world.material);
    if (r.ok) sfx.place();
    else toast(world, r.reason || 'Tidak bisa dipasang');
  });

  canvas.addEventListener('mouseleave', () => {
    dragging = false;
    world.drag = null;
    world.hover = null;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (world.screen === 'title') {
      if (k === 'enter' || k === ' ') { world.screen = 'play'; sfx.click(); }
      return;
    }
    if (k === '1') selectTool('mat-wood');
    else if (k === '2') selectTool('mat-steel');
    else if (k === '3') selectTool('mat-rope');
    else if (k === '4') selectTool('spawn-wheel');
    else if (k === '5') selectTool('spawn-ball');
    else if (k === '6') selectTool('spawn-crate');
    else if (k === '7') selectTool('spawn-cart');
    else if (k === 'x') selectTool('tool-erase');
    else if (k === 't') dropTestBall(world);
    else if (k === 'c') { clearWorld(world); sfx.erase(); }
    else if (k === 'w') { world.windOn = !world.windOn; toast(world, world.windOn ? 'Angin bertiup!' : 'Angin berhenti.'); }
    else if (k === 'e') { world.quakeTime = 2.5; toast(world, 'GEMPA! Tahan strukturnya!'); }
    else if (k === 'g') {
      world.gravityLow = !world.gravityLow;
      world.gravityScale = world.gravityLow ? 0.35 : 1;
      toast(world, world.gravityLow ? 'Gravitasi rendah.' : 'Gravitasi normal.');
    } else if (k === 'p') {
      world.paused = !world.paused;
      toast(world, world.paused ? 'Jeda.' : 'Lanjut!');
    } else if (k === 'm') {
      world.muted = !world.muted;
      setMuted(world.muted);
      toast(world, world.muted ? 'Suara mati.' : 'Suara hidup.');
    }
  });
}
