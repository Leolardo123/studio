import { Easing, interpolate } from "remotion";

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** progresso 0..1 de `start` por `dur` frames, com easing. */
export const prog = (frame: number, start: number, dur: number, ease: (t: number) => number = easeOut) =>
  ease(clamp01((frame - start) / Math.max(1, dur)));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** PRNG determinístico (mulberry32) para traços "à mão" que não tremem entre frames. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export { interpolate };
