// Tiny synthesized sounds: no audio files, no network — a few oscillator
// blips for planting, watering, harvesting and the day bell. Silent when
// the browser has no audio (headless screenshots) or when muted.
let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

function beep(freq, dur, type, gain) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // No audio available: the game plays on silently.
  }
}

export const sfx = {
  plant() { beep(520, 0.09, 'triangle'); setTimeout(() => beep(660, 0.09, 'triangle'), 70); },
  water() { beep(880, 0.06, 'sine', 0.04); setTimeout(() => beep(740, 0.06, 'sine', 0.04), 60); },
  harvest() { beep(660, 0.1, 'triangle'); setTimeout(() => beep(880, 0.12, 'triangle'), 80); },
  coin() { beep(990, 0.08, 'square', 0.03); setTimeout(() => beep(1320, 0.12, 'square', 0.03), 70); },
  bell() { beep(523, 0.25, 'sine', 0.07); setTimeout(() => beep(784, 0.35, 'sine', 0.07), 160); },
  error() { beep(180, 0.15, 'sawtooth', 0.04); },
};
