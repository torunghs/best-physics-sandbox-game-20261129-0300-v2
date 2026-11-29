// Probe adegan staged: laporkan snaps/keadaan tiap ?shot= agar collapse
// benar-benar runtuh dan vehicle benar-benar melaju.
// Jalankan: node probe.mjs <base-url> (Chrome headless di port 9226).
const [base] = process.argv.slice(2);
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
  } else if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
    errors.push(JSON.stringify(data.params.args).slice(0, 400));
  }
};
function send(method, params = {}) {
  const mid = ++id;
  return new Promise((resolve) => { pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) errors.push(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (const name of ['build', 'collapse', 'vehicle', 'result']) {
  await send('Page.navigate', { url: `${base}?shot=${name}&seed=7` });
  await sleep(3000);
  const info = await evalJs('window.__shot()');
  const state = await evalJs('window.__state()');
  console.log(name, 'shot:', JSON.stringify(info), 'state:', JSON.stringify(state));
}
console.log('console errors:', errors.length);
for (const e of errors) console.log('  ERR:', e);
process.exit(0);
