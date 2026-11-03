import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, deg, gradeColor, rng, shadeHex } from "./util";

/** Peça de um prop procedural. Cores já resolvidas (hex). */
export type FPart = {
  geo: "cone" | "cyl" | "ico" | "octa" | "box" | "tetra" | "rock";
  size: number[]; pos?: number[]; rot?: number[]; scale?: number[]; color: string;
  /** Deslocamento aleatório dos vértices (fração do tamanho): tira o ar de "molde" das formas. */
  jit?: number;
};
export type FloraCtx = { c: (i: number, def: string) => string; r: () => number; snow: boolean; round: boolean };

const vhash = (x: number, y: number, z: number, s: number) => {
  let h = (Math.imul(Math.round(x * 997), 374761393) + Math.imul(Math.round(y * 997), 668265263) + Math.imul(Math.round(z * 997), 2246822519) + Math.imul(s, 1013904223)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5;
};

const baseGeo = (p: FPart): THREE.BufferGeometry => {
  const s = p.size;
  switch (p.geo) {
    case "cone": return new THREE.ConeGeometry(s[0], s[1], s[2] ?? 6, 1);
    case "cyl": return new THREE.CylinderGeometry(s[0], s[1], s[2], s[3] ?? 6, 1);
    case "ico": return new THREE.IcosahedronGeometry(s[0], s[1] ?? 0);
    case "octa": return new THREE.OctahedronGeometry(s[0], s[1] ?? 0);
    case "tetra": return new THREE.TetrahedronGeometry(s[0], s[1] ?? 0);
    case "rock": return new THREE.IcosahedronGeometry(s[0], s[1] ?? 1);
    default: return new THREE.BoxGeometry(s[0], s[1], s[2]);
  }
};

/** Junta todas as peças num único mesh com cor por vértice (1 draw call por prop) e escurece a base (oclusão barata). */
/** Normais suaves (Gouraud) só entre faces quase coplanares: copas ficam redondas, arestas vivas (base de cone) continuam. */
const smoothNormals = (g: THREE.BufferGeometry, cosT = 0.6) => {
  const pos = g.attributes.position, n = pos.count, fn = new Float32Array(n * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nm = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    nm.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    for (let k = 0; k < 3; k++) { fn[(i + k) * 3] = nm.x; fn[(i + k) * 3 + 1] = nm.y; fn[(i + k) * 3 + 2] = nm.z; }
  }
  const key = (i: number) => `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
  const map = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const k = key(i); (map.get(k) ?? map.set(k, []).get(k)!).push(i); }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0;
    for (const j of map.get(key(i))!) {
      if (fn[i * 3] * fn[j * 3] + fn[i * 3 + 1] * fn[j * 3 + 1] + fn[i * 3 + 2] * fn[j * 3 + 2] > cosT) { x += fn[j * 3]; y += fn[j * 3 + 1]; z += fn[j * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1;
    out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
  }
  g.setAttribute("normal", new THREE.BufferAttribute(out, 3));
};

export const mergeParts = (parts: FPart[], grade: any, seed: number, ao = 0.26, smooth = false): THREE.BufferGeometry => {
  const geos: THREE.BufferGeometry[] = [];
  parts.forEach((p, k) => {
    const g = baseGeo(p).toNonIndexed();
    g.deleteAttribute("uv");
    const jit = p.jit ?? (p.geo === "rock" ? 0.28 : 0);
    if (jit > 0) {
      const pos = g.attributes.position, sz = Math.max(p.size[0] ?? 0, p.size[1] ?? 0, 0.01);
      const f = jit * (p.geo === "cone" || p.geo === "cyl" ? Math.min(p.size[0], p.size[1] ?? p.size[0]) * 1.4 : sz);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        pos.setXYZ(i, x + vhash(x, y, z, seed + k * 3) * f, y + vhash(x, y, z, seed + k * 3 + 1) * f * 0.7, z + vhash(x, y, z, seed + k * 3 + 2) * f);
      }
    }
    if (p.geo === "rock") { // base achatada: a pedra "senta" no chão
      const pos = g.attributes.position, lim = -p.size[0] * 0.35;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < lim) pos.setY(i, lim);
    }
    const r = p.rot ?? [0, 0, 0], sc = p.scale ?? [1, 1, 1], t = p.pos ?? [0, 0, 0];
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(t[0], t[1], t[2]),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(r[0]), deg(r[1]), deg(r[2]))),
      new THREE.Vector3(sc[0], sc[1], sc[2])));
    geos.push(g);
  });
  const merged = mergeGeometries(geos, false)!;
  const pos = merged.attributes.position;
  let top = 0.001;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i));
  const col = new Float32Array(pos.count * 3);
  let vi = 0;
  geos.forEach((g, k) => {
    const c = gradeColor(parts[k].color, grade);
    for (let i = 0; i < g.attributes.position.count; i++, vi++) {
      const k2 = 1 - ao * (1 - clamp(pos.getY(vi) / top));
      col[vi * 3] = c.r * k2; col[vi * 3 + 1] = c.g * k2; col[vi * 3 + 2] = c.b * k2;
    }
  });
  merged.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (smooth) smoothNormals(merged); else merged.computeVertexNormals();
  return merged;
};

type Builder = (x: FloraCtx) => FPart[];
const jr = (x: FloraCtx, a: number) => (x.r() - 0.5) * 2 * a;

const BUILDERS: Record<string, Builder> = {
  pine: (x) => {
    const tiers = 4 + Math.floor(x.r() * 2), out: FPart[] = [];
    const h = 2.9 + x.r() * 0.6, lean = jr(x, 2.5);
    out.push({ geo: "cyl", size: [0.08, 0.15, 1.0, 5], pos: [0, 0.5, 0], color: x.c(2, "$trunk") });
    for (let i = 0; i < tiers; i++) {
      const u = i / (tiers - 1), rad = 1.0 - u * 0.68, ht = 1.35 - u * 0.35, y = 0.85 + u * (h - 1.3);
      const col = i % 2 ? x.c(1, "$foliage2") : x.c(0, "$foliage");
      out.push({ geo: "cone", size: [rad, ht, 7], pos: [jr(x, 0.03), y + ht / 2, jr(x, 0.03)], rot: [lean, x.r() * 60, lean * 0.6], color: shadeHex(col, jr(x, 0.03)), jit: 0.1 });
      if (x.snow) out.push({ geo: "cone", size: [rad * 0.82, ht * 0.5, 7], pos: [0, y + ht * 0.75, 0], rot: [lean, 0, lean * 0.6], color: "#f4f8fc", jit: 0.1 });
    }
    return out;
  },
  tree: (x) => {
    if (x.round) { // copa grande e redonda, tronco curto e grosso (visual de jogo 3D dos anos 90)
      const th = 1.0 + x.r() * 0.35, s = 1.15 + x.r() * 0.25;
      return [
        { geo: "cyl", size: [0.15, 0.24, th + 0.5, 7], pos: [0, (th + 0.5) / 2, 0], color: x.c(2, "$trunk") },
        { geo: "ico", size: [s, 2], pos: [0, th + s * 0.75, 0], scale: [1, 0.92, 1], color: shadeHex(x.c(0, "$foliage"), jr(x, 0.03)), jit: 0.05 },
        { geo: "ico", size: [s * 0.62, 2], pos: [s * 0.62, th + s * 0.4, s * 0.25], color: shadeHex(x.c(1, "$foliage2"), jr(x, 0.03)), jit: 0.05 },
        { geo: "ico", size: [s * 0.55, 2], pos: [-s * 0.55, th + s * 0.45, -s * 0.3], color: shadeHex(x.c(0, "$foliage"), 0.03), jit: 0.05 },
      ];
    }
    const out: FPart[] = [], th = 1.2 + x.r() * 0.5;
    out.push({ geo: "cyl", size: [0.11, 0.2, th, 5], pos: [0, th / 2, 0], rot: [jr(x, 3), 0, jr(x, 3)], color: x.c(2, "$trunk"), jit: 0.1 });
    out.push({ geo: "cyl", size: [0.04, 0.08, 0.7, 4], pos: [0.2, th * 0.8, 0], rot: [0, 0, -42], color: x.c(2, "$trunk") });
    const n = 4 + Math.floor(x.r() * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + x.r(), rr = i === 0 ? 0 : 0.5 + x.r() * 0.25, s = 0.62 + x.r() * 0.35 - (i === 0 ? 0 : 0.1);
      out.push({ geo: "ico", size: [s, 1], pos: [Math.cos(a) * rr, th + 0.55 + (i === 0 ? 0.45 : x.r() * 0.5), Math.sin(a) * rr], scale: [1, 0.85, 1], color: shadeHex(i % 2 ? x.c(1, "$foliage2") : x.c(0, "$foliage"), jr(x, 0.04), jr(x, 0.012)), jit: 0.3 });
    }
    return out;
  },
  birch: (x) => {
    const out: FPart[] = [], th = 2.2 + x.r() * 0.6;
    out.push({ geo: "cyl", size: [0.07, 0.11, th, 5], pos: [0, th / 2, 0], rot: [jr(x, 2), 0, jr(x, 2)], color: "#ece8dc" });
    for (let i = 0; i < 5; i++) out.push({ geo: "box", size: [0.15, 0.05, 0.15], pos: [0, 0.3 + i * (th / 5.5), 0], rot: [0, x.r() * 90, 0], color: "#2b2823" });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.28 + x.r();
      out.push({ geo: "ico", size: [0.5 + x.r() * 0.2, 1], pos: [Math.cos(a) * 0.35, th + 0.1 + x.r() * 0.6, Math.sin(a) * 0.35], scale: [1, 0.9, 1], color: shadeHex(i % 2 ? x.c(1, "#9ab84a") : x.c(0, "#7da63c"), jr(x, 0.05)), jit: 0.3 });
    }
    return out;
  },
  bush: (x) => {
    const out: FPart[] = [], n = 3 + Math.floor(x.r() * 2), det = x.round ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + x.r();
      out.push({ geo: "ico", size: [0.3 + x.r() * 0.2, det], pos: [Math.cos(a) * 0.3, 0.26 + x.r() * 0.1, Math.sin(a) * 0.3], scale: [1.1, 0.8, 1.1], color: shadeHex(i % 2 ? x.c(1, "$foliage2") : x.c(0, "$foliage"), jr(x, 0.04)), jit: x.round ? 0.05 : 0.3 });
    }
    return out;
  },
  fern: (x) => {
    const out: FPart[] = [], n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360 + jr(x, 15), L = 0.5 + x.r() * 0.25;
      // folha: cone achatado, deitado para fora (rotY orienta, depois inclina em X local do grupo)
      out.push({ geo: "cone", size: [0.07, L, 3], scale: [1, 1, 0.35], pos: [Math.sin(deg(a)) * L * 0.3, 0.2 + L * 0.12, Math.cos(deg(a)) * L * 0.3], rot: [0, 0, 0], color: shadeHex(x.c(i % 2, "$foliage2"), jr(x, 0.05)) });
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(deg(62), deg(a), 0, "YXZ"));
      const e = new THREE.Euler().setFromQuaternion(q);
      out[out.length - 1].rot = [e.x * 180 / Math.PI, e.y * 180 / Math.PI, e.z * 180 / Math.PI];
    }
    return out;
  },
  rock: (x) => {
    const s = 0.5 + x.r() * 0.3, out: FPart[] = [{ geo: "rock", size: [s, 1], pos: [0, s * 0.25, 0], scale: [1.25, 0.8, 1], rot: [0, x.r() * 360, 0], color: shadeHex(x.c(0, "$rock"), jr(x, 0.04)) }];
    out.push({ geo: "rock", size: [s * 0.5, 1], pos: [s * 0.95, s * 0.1, s * 0.2], rot: [0, x.r() * 360, 0], color: shadeHex(x.c(0, "$rock"), jr(x, 0.05)) });
    if (x.r() > 0.5) out.push({ geo: "rock", size: [s * 0.35, 1], pos: [-s * 0.7, s * 0.05, -s * 0.5], color: shadeHex(x.c(0, "$rock"), jr(x, 0.05)) });
    if (x.snow) out.push({ geo: "rock", size: [s * 0.72, 1], pos: [0, s * 0.6, 0], scale: [1.2, 0.35, 0.95], color: "#f4f8fc" });
    return out;
  },
  stump: (x) => [
    { geo: "cyl", size: [0.2, 0.26, 0.38, 6], pos: [0, 0.19, 0], color: x.c(2, "$trunk"), jit: 0.1 },
    { geo: "cyl", size: [0.185, 0.185, 0.02, 6], pos: [0, 0.385, 0], color: "#c9a574" },
  ],
  log: (x) => [
    { geo: "cyl", size: [0.2, 0.22, 1.7, 6], pos: [0, 0.2, 0], rot: [0, 0, 90], color: x.c(0, "$trunk"), jit: 0.08 },
    { geo: "cyl", size: [0.15, 0.15, 0.02, 6], pos: [0.86, 0.2, 0], rot: [0, 0, 90], color: "#c9a574" },
    { geo: "ico", size: [0.15, 0], pos: [-0.2, 0.4, 0.1], scale: [1.3, 0.5, 1], color: shadeHex("#5f8f45", jr(x, 0.04)) }, // musgo
  ],
  mushroom: (x) => {
    const s = 0.8 + x.r() * 0.5, out: FPart[] = [];
    for (let i = 0; i < 2; i++) {
      const o = i ? 0.2 : 0, k = i ? 0.65 : 1;
      out.push({ geo: "cyl", size: [0.05 * s * k, 0.08 * s * k, 0.22 * s * k, 5], pos: [o, 0.11 * s * k, o * 0.5], color: "#f1e6d2" });
      out.push({ geo: "cone", size: [0.22 * s * k, 0.15 * s * k, 7], pos: [o, 0.28 * s * k, o * 0.5], color: x.c(0, "#d94f4f"), jit: 0.06 });
      out.push({ geo: "ico", size: [0.03 * s * k, 0], pos: [o + 0.05 * s, 0.34 * s * k, o * 0.5 + 0.04 * s], color: "#fff4e0" });
    }
    return out;
  },
  grass: (x) => {
    const out: FPart[] = [], n = 6 + Math.floor(x.r() * 3);
    for (let i = 0; i < n; i++) {
      const a = x.r() * 360, rr = x.r() * 0.1, L = 0.3 + x.r() * 0.4;
      out.push({ geo: "cone", size: [0.035, L, 3], pos: [Math.sin(deg(a)) * rr, L / 2, Math.cos(deg(a)) * rr], rot: [jr(x, 14), a, jr(x, 14)], color: shadeHex(x.c(0, "$foliage2"), 0.03 + jr(x, 0.05)) });
    }
    return out;
  },
  flower: (x) => {
    const out: FPart[] = [], n = 2 + Math.floor(x.r() * 2), pal = [x.c(0, "$flower"), "#f5d84a", "#ffffff"];
    for (let i = 0; i < n; i++) {
      const ox = jr(x, 0.12), oz = jr(x, 0.12), h = 0.28 + x.r() * 0.2;
      out.push({ geo: "cyl", size: [0.012, 0.012, h, 3], pos: [ox, h / 2, oz], color: x.c(1, "$foliage") });
      out.push({ geo: "octa", size: [0.07, 0], pos: [ox, h + 0.02, oz], scale: [1, 0.55, 1], color: pal[Math.floor(x.r() * 3)] });
    }
    return out;
  },
  cactus: (x) => [
    { geo: "cyl", size: [0.15, 0.17, 1.2, 6], pos: [0, 0.6, 0], color: x.c(0, "$foliage"), jit: 0.05 },
    { geo: "cyl", size: [0.08, 0.08, 0.5, 5], pos: [0.28, 0.8, 0], color: x.c(0, "$foliage") },
    { geo: "cyl", size: [0.08, 0.08, 0.35, 5], pos: [-0.26, 0.6, 0], color: x.c(0, "$foliage") },
  ],
  reed: (x) => {
    const out: FPart[] = [];
    for (let i = 0; i < 4; i++) { const L = 0.9 + x.r() * 0.6; out.push({ geo: "cone", size: [0.03, L, 3], pos: [jr(x, 0.08), L / 2, jr(x, 0.08)], rot: [jr(x, 8), 0, jr(x, 8)], color: shadeHex(x.c(0, "$foliage"), jr(x, 0.05)) }); }
    return out;
  },
  coral: (x) => [
    { geo: "cone", size: [0.18, 0.9, 5], pos: [0, 0.45, 0], color: x.c(0, "$coral1"), jit: 0.1 },
    { geo: "cone", size: [0.14, 0.7, 5], pos: [0.2, 0.35, 0.1], rot: [0, 0, -18], color: x.c(1, "$coral2"), jit: 0.1 },
    { geo: "cone", size: [0.12, 0.6, 5], pos: [-0.18, 0.3, -0.05], rot: [0, 0, 20], color: x.c(2, "$coral3"), jit: 0.1 },
  ],
  mountain: (x) => {
    const out: FPart[] = [], n = 3 + Math.floor(x.r() * 2);
    for (let i = 0; i < n; i++) {
      const k = i === 0 ? 1 : 0.45 + x.r() * 0.35, ox = i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.55 + x.r() * 0.35), oz = jr(x, 0.3);
      const H = 1.7 * k, R = 0.95 * k + 0.15;
      out.push({ geo: "cone", size: [R, H, 5 + (i % 2)], pos: [ox, H / 2 - 0.05, oz], rot: [0, x.r() * 90, 0], color: shadeHex(x.c(0, "$rock"), jr(x, 0.05)), jit: 0.16 });
      if (x.snow) out.push({ geo: "cone", size: [R * 0.46, H * 0.42, 5 + (i % 2)], pos: [ox, H * 0.79 - 0.05, oz], color: x.c(1, "$snow"), jit: 0.16 });
    }
    return out;
  },
  crystal: (x) => [
    { geo: "octa", size: [0.3, 0], pos: [0, 0.5, 0], scale: [0.7, 2, 0.7], color: x.c(0, "#7fe8ff") },
    { geo: "octa", size: [0.2, 0], pos: [0.3, 0.3, 0.1], scale: [0.7, 1.7, 0.7], color: shadeHex(x.c(0, "#7fe8ff"), 0.05) },
  ],
};

export const FLORA_KINDS = new Set(Object.keys(BUILDERS));

export const buildFlora = (kind: string, seed: number, colors: (string | undefined)[], snow: boolean, resolve: (c: string) => string, round = false): FPart[] =>
  BUILDERS[kind]({ c: (i, def) => resolve(colors[i] ?? def), r: rng(seed * 7919 + kind.length * 131 + 5), snow, round });
