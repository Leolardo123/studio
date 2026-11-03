import * as THREE from "three";

export const deg = (d: number) => (d * Math.PI) / 180;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** RNG determinístico (xorshift32): o mesmo seed gera sempre a mesma floresta. */
export const rng = (seed: number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
};

export type Ease = "linear" | "in" | "out" | "inOut" | "back";
export const ease = (e: Ease | undefined, t: number) => {
  t = clamp(t);
  switch (e) {
    case "linear": return t;
    case "in": return t * t * t;
    case "out": return 1 - Math.pow(1 - t, 3);
    case "back": { const c = 1.70158; const x = t - 1; return 1 + (c + 1) * x * x * x + c * x * x; }
    default: return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
};

export type Key = { f: number; v: number[]; ease?: Ease };
/** Interpola vetores entre keyframes (f em frames). */
export const kf = (t: number, keys: Key[]): number[] => {
  if (!keys.length) return [];
  if (t <= keys[0].f) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.f) return last.v;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.f && t <= b.f) {
      const k = ease(b.ease, (t - a.f) / Math.max(1, b.f - a.f));
      return a.v.map((x, j) => lerp(x, b.v[j] ?? x, k));
    }
  }
  return last.v;
};

/** Resolve "$token" usando mapas de paleta em ordem de prioridade. */
export const resolveColor = (c: string, ...maps: Record<string, string>[]): string => {
  if (typeof c !== "string") return "#ff00ff";
  if (c[0] !== "$") return c;
  const k = c.slice(1);
  for (const m of maps) if (m && m[k]) return m[k];
  return "#ff00ff"; // magenta = token não encontrado (fica óbvio no storyboard)
};

/** Aplica o grade do estilo (saturação/luz/tint) a uma cor. */
export const gradeColor = (hex: string, grade?: { sat?: number; light?: number; tint?: string }) => {
  const c = new THREE.Color(hex);
  if (!grade) return c;
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, clamp(hsl.s + (grade.sat ?? 0)), clamp(hsl.l + (grade.light ?? 0)));
  if (grade.tint && grade.tint.toLowerCase() !== "#ffffff") c.multiply(new THREE.Color(grade.tint));
  return c;
};

export const smoothstep = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/** Hash 2D determinístico em [0,1). */
const hash2 = (ix: number, iz: number, seed: number) => {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Ruído de valor suave 2D em [-1,1]. */
export const makeNoise = (seed: number) => (x: number, z: number) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed), c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
};

/** Soma de oitavas do ruído (fbm), normalizada para ~[-1,1]. */
export const makeFbm = (seed: number, octaves = 4) => {
  const n = makeNoise(seed);
  return (x: number, z: number) => {
    let s = 0, amp = 1, f = 1, norm = 0;
    for (let i = 0; i < octaves; i++) { s += n(x * f + i * 17.3, z * f - i * 9.1) * amp; norm += amp; amp *= 0.5; f *= 2.03; }
    return s / norm;
  };
};

/** Clareia/escurece um hex em HSL (dl) e desloca levemente o matiz (dh). */
export const shadeHex = (hex: string, dl: number, dh = 0) => {
  const c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL((hsl.h + dh + 1) % 1, hsl.s, clamp(hsl.l + dl));
  return "#" + c.getHexString();
};
