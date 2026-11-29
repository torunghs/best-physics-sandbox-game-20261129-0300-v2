// Ambil screenshot satu adegan ?shot=... lewat CDP.
// Jalankan: node shot.mjs <url> <out.jpg> (Chrome headless di port 9226).
import { writeFileSync } from 'node:fs';
const [url, out] = process.argv.slice(2);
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
    errors.push(JSON.stringify(data.params.exceptionDetails).slice(0, 400));
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => { pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value;
}
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep2(3000);
const ready = await evalJs('window.__shotReady === true');
const info = await evalJs('window.__shot()');
console.log('shot ready:', ready, 'info:', JSON.stringify(info), 'errors:', errors.length);
for (const e of errors) console.log('  ERR:', e);
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log('wrote', out);
process.exit(0);
