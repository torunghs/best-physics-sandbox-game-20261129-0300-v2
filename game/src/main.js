// RUNTUH! Bengkel Jembatan — loop utama, layar judul, dan mode screenshot.
// ?shot=build|collapse|vehicle|result membangun satu adegan, menjalankannya
// sejumlah langkah tetap, lalu menggambar satu frame beku untuk screenshot.
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { buildShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const world = createWorld();
attachInput(canvas, world);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = parseInt(params.get('seed') || '7', 10);

let shotInfo = null;
if (shotName) {
  shotInfo = buildShot(world, shotName, shotSeed);
  render(ctx, world, 3.7);
  window.__shotReady = true;
}

let last = performance.now();
let acc = 0;
const DT = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName) {
    acc += elapsed;
    let n = 0;
    while (acc >= DT && n < 3) {
      if (world.screen === 'play') stepWorld(world, DT);
      acc -= DT;
      n++;
    }
    render(ctx, world, now / 1000);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Kait untuk playtest otomatis (bukan bagian dari permainan).
window.__screen = () => world.screen;
window.__world = world;
window.__shot = () => shotInfo;
window.__step = (n) => {
  for (let i = 0; i < n; i++) stepWorld(world, DT);
  render(ctx, world, 3.7);
  return {
    screen: world.screen,
    links: world.links.filter(Boolean).length,
    broken: world.links.filter((l) => l && l.broken).length,
    snaps: world.stats.snaps,
    balls: world.points.filter((p) => p && p.kind !== 'joint').length,
    budget: world.budget,
    challenge: world.challenge,
    time: world.time,
  };
};
window.__state = () => window.__step(0);
