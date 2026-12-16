import type { Rng } from './types';

/** PRNG mulberry32: determinista a partir de una semilla (para tests). */
export function crearRng(semilla: number): Rng {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function enteroAlAzar(n: number, rng: Rng): number {
  return Math.min(n - 1, Math.floor(rng() * n));
}

export function elegir<T>(items: readonly T[], rng: Rng): T {
  if (items.length === 0) throw new Error('No se puede elegir de una lista vacia');
  return items[enteroAlAzar(items.length, rng)];
}

/** Fisher-Yates sobre una copia. */
export function mezclar<T>(items: readonly T[], rng: Rng): T[] {
  const r = items.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = enteroAlAzar(i + 1, rng);
    const t = r[i];
    r[i] = r[j];
    r[j] = t;
  }
  return r;
}
