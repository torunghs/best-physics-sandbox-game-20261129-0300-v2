// Adegan staged untuk screenshot (?shot=build|collapse|vehicle|result).
// Setiap adegan dibangun dengan fungsi game yang sama (addBeam, spawnItem,
// dropTestBall) lalu disimulasikan sejumlah langkah tetap, supaya gambarnya
// adalah keadaan dunia yang nyata, bukan lukisan.
import { GROUND_Y, CLIFF_L, CLIFF_R } from './config.js';
import { addBeam, spawnItem, dropTestBall, showBanner, stepWorld } from './world.js';
import { makeRng } from './random.js';

const XS = [400, 480, 560, 640, 720, 800, 880];
// Dek lurus antar jangkar; `y` tinggi deknya, rangka BAWAH 60 px di
// bawahnya (under-truss): struktur di bawah dek, supaya kendaraan yang
// melaju di atas dek tidak bertabrakan dengan diagonal rangka.
// (Rangka atas tidak bisa dipakai: diagonalnya selalu memotong jalur
// roda di atas dek, dan roda yang spawn menempel diagonal terlempar
// ke atas lalu merobek sasis mobil.)
const deckPos = (i, y) => ({ x: XS[i], y });
const botPos = (i, y) => ({ x: XS[i], y: y + 60 });

function deck(world, mat, y, withBot) {
  for (let i = 0; i < XS.length - 1; i++) {
    const a = deckPos(i, y);
    const b = deckPos(i + 1, y);
    addBeam(world, a.x, a.y, b.x, b.y, mat, true);
  }
  if (!withBot) return;
  // Rangka bawah + vertikal + diagonal, termasuk panel ujung supaya
  // rangka benar-benar tertriangulasi dan kaku. Rangka bawah HANYA
  // antar sambungan dalam (480..800): sambungan di bawah jangkar
  // (400/880, y+60) akan menggantung dari satu balok saja dan merobek
  // rangka — ujung rangka ditahan diagonal dari jangkar.
  for (let i = 1; i < XS.length - 2; i++) {
    addBeam(world, botPos(i, y).x, botPos(i, y).y, botPos(i + 1, y).x, botPos(i + 1, y).y, mat, true);
  }
  for (let i = 1; i < XS.length - 1; i++) {
    const a = deckPos(i, y);
    const t = botPos(i, y);
    addBeam(world, a.x, a.y, t.x, t.y, mat, true);
  }
  // Diagonal panel dalam (X), plus satu diagonal di tiap panel ujung
  // dari jangkar ke sambungan bawah pertama — tanpa titik melayang.
  for (let i = 1; i < XS.length - 2; i++) {
    const a = deckPos(i, y);
    const b = deckPos(i + 1, y);
    addBeam(world, a.x, a.y, botPos(i + 1, y).x, botPos(i + 1, y).y, mat, true);
    addBeam(world, b.x, b.y, botPos(i, y).x, botPos(i, y).y, mat, true);
  }
  addBeam(world, deckPos(0, y).x, deckPos(0, y).y, botPos(1, y).x, botPos(1, y).y, mat, true);
  addBeam(world, deckPos(XS.length - 1, y).x, deckPos(XS.length - 1, y).y, botPos(XS.length - 2, y).x, botPos(XS.length - 2, y).y, mat, true);
}

function halfTruss(world, mat) {
  // Setengah jembatan cable-stayed dari tebing kiri: dek + tiang di tebing
  // + tali penahan ke ujung dek, supaya kantilever benar-benar berdiri.
  addBeam(world, 400, GROUND_Y, 480, 540, mat, true);
  addBeam(world, 480, 540, 560, 540, mat, true);
  addBeam(world, 560, 540, 640, 540, mat, true);
  addBeam(world, 400, GROUND_Y, 480, 496, mat, true);
  addBeam(world, 480, 496, 560, 496, mat, true);
  addBeam(world, 480, 540, 480, 496, mat, true);
  addBeam(world, 560, 540, 560, 496, mat, true);
  addBeam(world, 480, 540, 560, 496, mat, true);
  addBeam(world, 560, 540, 480, 496, mat, true);
  addBeam(world, 560, 496, 640, 540, mat, true);
  // Tiang + tali penahan belakang + tali penahan depan.
  addBeam(world, 400, GROUND_Y, 400, 440, mat, true);
  addBeam(world, 400, 440, 300, GROUND_Y, 'rope', true);
  addBeam(world, 400, 440, 560, 540, 'rope', true);
  addBeam(world, 400, 440, 640, 540, 'rope', true);
}

export function buildShot(world, name, seed) {
  world.screen = 'play';
  world.rng = makeRng(seed || 7);
  const steps = { build: 110, collapse: 190, vehicle: 120, result: 90 }[name] || 100;
  if (name === 'build') {
    halfTruss(world, 'wood');
    // Roda, peti, dan bola besi menunggu di tebing sebagai properti
    // bengkel. Roda JANGAN di atas dek: ia menggelinding ke ujung
    // kantilever lalu jatuh ke sungai, atau terjebak di sudut V antara
    // dek dan diagonal jangkar lalu jatuh menembus balok.
    spawnItem(world, 'wheel', 200, 528, true);
    spawnItem(world, 'crate', 330, 532, true);
    spawnItem(world, 'ball', 260, 532, true);
  } else if (name === 'collapse') {
    // Dek kayu miring tanpa rangka: runtuh di bawah bola besi berat.
    deck(world, 'wood', 540, false);
    spawnItem(world, 'ball', 560, 470, true);
    spawnItem(world, 'ball', 680, 460, true);
    spawnItem(world, 'ball', 620, 420, true);
    spawnItem(world, 'ball', 500, 430, true);
    spawnItem(world, 'crate', 740, 480, true);
  } else if (name === 'vehicle') {
    deck(world, 'steel', 560, true);
    spawnItem(world, 'cart', 520, 544, true);
    // Dorong mobil ke kanan: seluruh mobil (roda + sasis) bergerak bersama.
    for (const p of world.points) {
      if (p && p.cartId) {
        p.px = p.x - 2.0;
      }
    }
  } else if (name === 'result') {
    deck(world, 'steel', 560, true);
    const tb = dropTestBall(world);
    // Bola uji sudah sampai di seberang.
    tb.x = 950; tb.y = GROUND_Y - 14; tb.px = tb.x; tb.py = tb.y;
    world.challenge.bridge = true;
    showBanner(world, 'JEMBATAN LULUS!', 'Bola uji 50 kg sampai di seberang. Kerja bagus, Tukang!');
    spawnItem(world, 'wheel', 700, 512, true);
  }
  for (let i = 0; i < steps; i++) stepWorld(world, 1 / 60);
  // Bekukan banner untuk result agar selalu tampil di screenshot.
  if (name === 'result') world.bannerTime = 999;
  return { steps, snapped: world.stats.snaps };
}
