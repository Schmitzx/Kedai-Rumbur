// Umpan balik suara kasir (Web Audio API, tanpa file audio)
let ctx = null;
const get = () => {
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    if (A && !ctx) ctx = new A();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  } catch { /* abaikan */ }
  return ctx;
};
function tone({ type = 'sine', f = 600, f2, dur = 0.05, vol = 0.1, at = 0 }) {
  const c = get(); if (!c) return;
  try {
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch { /* abaikan */ }
}
export const Sound = {
  click: () => tone({ type: 'triangle', f: 600, dur: 0.04, vol: 0.08 }),
  beep: () => tone({ f: 880, f2: 1174.66, dur: 0.08, vol: 0.12 }),
  success: () => [587.33, 880, 1174.66, 1760].forEach((f, i) => tone({ f, dur: 0.28, vol: 0.15, at: i * 0.06 })),
  error: () => tone({ type: 'sawtooth', f: 220, dur: 0.25, vol: 0.15 }),
};
