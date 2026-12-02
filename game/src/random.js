// Seeded random numbers (mulberry32): the same seed always grows the same
// garden, so a screenshot staged from a seed is reproducible, and a fresh
// game can still roll a new one from the clock.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function rollWeather(rng) {
  const r = rng();
  if (r < 0.45) return 'sunny';
  if (r < 0.65) return 'rain';
  if (r < 0.88) return 'cloudy';
  return 'storm';
}
