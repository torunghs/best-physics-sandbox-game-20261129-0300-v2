// Semua bunyi disintesis dengan WebAudio — tanpa file audio, tanpa network.
let ctx = null;
let muted = false;

export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch { /* headless atau tanpa audio: main tetap jalan senyap */ }
  return ctx;
}

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(ac.currentTime + dur + 0.02);
  } catch { /* abaikan */ }
}

function noiseBurst(dur, gain, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
  } catch { /* abaikan */ }
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.05); },
  place() { tone(180, 0.12, 'sine', 0.16, 90); noiseBurst(0.05, 0.08, 900); },
  spawn() { tone(320, 0.09, 'triangle', 0.12, 520); },
  erase() { tone(420, 0.08, 'sawtooth', 0.06, 160); },
  creak() { tone(140, 0.18, 'sawtooth', 0.05, 95); },
  snap() { noiseBurst(0.16, 0.22, 2400); tone(90, 0.14, 'square', 0.1, 45); },
  splash() { noiseBurst(0.3, 0.14, 1200); },
  thud() { tone(70, 0.16, 'sine', 0.2, 40); },
  success() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 110);
    });
  },
  fail() { tone(220, 0.4, 'sawtooth', 0.08, 110); },
};
