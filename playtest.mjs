// Playtest RUNTUH! lewat CDP: judul -> mulai, seret satu balok kayu dari
// jangkar tebing, spawn roda, lepas bola uji, lalu laporkan keadaan dunia
// dan console error. Jalankan: node playtest.mjs <url> (Chrome headless
// harus sudah jalan dengan --remote-debugging-port=9226).
const [url] = process.argv.slice(2);
const port = process.env.CDP_PORT || '9226';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const errors = [];
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) { pending.get(data.id)(data); pending.delete(data.id); }
  else if (data.method === 'Runtime.exceptionThrown') {
    errors.push(JSON.stringify(data.params.exceptionDetails).slice(0, 500));
  } else if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
    errors.push(JSON.stringify(data.params.args).slice(0, 500));
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => { pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errors.push(JSON.stringify(r.result.exceptionDetails).slice(0, 500));
  return r.result?.result?.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function click(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(150);
}
async function drag(x0, y0, x1, y1) {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', clickCount: 1 });
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps, button: 'left' });
    await sleep(30);
  }
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', clickCount: 1 });
  await sleep(200);
}
async function key(k) {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k });
  await sleep(150);
}
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(2500);

console.log('screen at load:', await evalJs('window.__screen()'));
await click(640, 572); // MULAI MEMBANGUN
await sleep(500);
console.log('screen after start:', await evalJs('window.__screen()'));
if (await evalJs('window.__screen()') !== 'play') { console.log('PLAYTEST FAIL: did not reach play'); process.exit(1); }

// Satu balok kayu dari jangkar tebing kiri ke tengah jurang.
await drag(400, 560, 500, 540);
await sleep(300);
console.log('after beam drag:', JSON.stringify(await evalJs('window.__state()')));

// Pilih spawn roda (klik tombol toolbar Roda), lalu klik di atas balok.
await click(430, 65);
await sleep(200);
await click(470, 500);
await sleep(300);

// Uji beban dengan tombol T.
await key('t');
await sleep(300);
const after = await evalJs('window.__step(180)');
console.log('after 180 steps:', JSON.stringify(after));
console.log('console errors:', errors.length);
for (const e of errors) console.log('  ERR:', e);
const ok = after && after.links >= 1 && after.balls >= 2 && after.time > 2 && errors.length === 0;
console.log(ok ? 'PLAYTEST PASS' : 'PLAYTEST FAIL');
process.exit(ok ? 0 : 1);
