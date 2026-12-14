// String hashing keeps numeric and text seeds equally reproducible.
export function hashSeed(seed) {
  let hash = 2166136261;
  for (const character of String(seed)) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed) {
  let value = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = value => value * value * (3 - 2 * value);
const mix = (a, b, amount) => a + (b - a) * amount;
const lattice = (x, y, seed) => mulberry32(hashSeed(`${seed}:${x}:${y}`))();

export function noise1D(x, seed = 0) {
  const left = Math.floor(x);
  return mix(lattice(left, 0, seed), lattice(left + 1, 0, seed), smooth(x - left));
}

export function noise2D(x, y, seed = 0) {
  const left = Math.floor(x);
  const top = Math.floor(y);
  const a = mix(lattice(left, top, seed), lattice(left + 1, top, seed), smooth(x - left));
  const b = mix(lattice(left, top + 1, seed), lattice(left + 1, top + 1, seed), smooth(x - left));
  return mix(a, b, smooth(y - top));
}
