// Harness Node untuk menguji fisika tanpa browser: pakai buildShot dari
// shots.js (adegan yang sama dengan yang difoto) + uji kantilever.
// Bukan bagian dari game.
import { createWorld, stepWorld } from './game/src/world.js';
import { addBeam, spawnItem } from './game/src/world.js';
import { buildShot } from './game/src/shots.js';
import { GROUND_Y } from './game/src/config.js';

function report(name, world) {
  const links = world.links.filter(Boolean);
  const broken = links.filter((l) => l.broken).length;
  const pts = world.points.filter(Boolean);
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y));
  const maxStress = Math.max(0, ...links.map((l) => l.stress || 0));
  console.log(`${name}: links=${links.length} broken=${broken} snaps=${world.stats.snaps} minY=${minY.toFixed(0)} maxY=${maxY.toFixed(0)} maxStress=${maxStress.toFixed(2)} tower=${world.challenge.tower.toFixed(1)}`);
}

function plainDeck(world, mat) {
  // Dek miring seperti adegan collapse: sambungan dalam di y=540.
  const xs = [400, 480, 560, 640, 720, 800, 880];
  for (let i = 0; i < xs.length - 1; i++) {
    addBeam(world, xs[i], i === 0 ? GROUND_Y : 540, xs[i + 1], i === xs.length - 2 ? GROUND_Y : 540, mat, true);
  }
}

{
  const w = createWorld(); w.screen = 'play'; w.breakLog = [];
  plainDeck(w, 'wood');
  let peakStress = 0;
  for (let i = 0; i < 190; i++) {
    stepWorld(w, 1 / 60);
    for (const l of w.links) if (l && (l.stress || 0) > peakStress) peakStress = l.stress;
  }
  report('plain wood deck, no load', w);
  console.log('  peakStress:', peakStress.toFixed(2), 'breaks:', JSON.stringify(w.breakLog));
}
{
  const w = createWorld(); w.screen = 'play'; w.breakLog = [];
  plainDeck(w, 'wood');
  spawnItem(w, 'ball', 560, 470, true);
  spawnItem(w, 'ball', 680, 460, true);
  spawnItem(w, 'ball', 620, 420, true);
  let peakStress = 0;
  for (let i = 0; i < 190; i++) {
    stepWorld(w, 1 / 60);
    for (const l of w.links) if (l && (l.stress || 0) > peakStress) peakStress = l.stress;
  }
  report('plain wood deck + 3 balls', w);
  console.log('  peakStress:', peakStress.toFixed(2), 'breaks:', JSON.stringify(w.breakLog));
}
for (const name of ['build', 'collapse', 'vehicle', 'result']) {
  const w = createWorld();
  w.breakLog = [];
  const info = buildShot(w, name, 7);
  const wheels = w.points.filter((p) => p && p.kind === 'wheel');
  console.log(`shot ${name}: steps=${info.steps} snaps=${info.snapped}`);
  report(`  ${name}`, w);
  if (wheels.length) console.log('  wheel x:', wheels.map((p) => p.x.toFixed(0)).join(', '));
  if (w.breakLog) console.log('  breaks:', JSON.stringify(w.breakLog.slice(0, 8)));
}
