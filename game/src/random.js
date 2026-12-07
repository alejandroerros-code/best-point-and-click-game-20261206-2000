// A seeded random stream (mulberry32), so a scene staged from a seed always paints the same
// frame: rain, the gull's idle bob and the lamp's flicker all read from it, never from
// Math.random, so ?shot= scenes are reproducible.

export function createRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value = (value + 0x6d2b79f5) | 0;
    let n = value;
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
