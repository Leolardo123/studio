import * as THREE from "three";
import { rng } from "./util";

/** Malha por anéis (y, rx, rz, ox, oz): modela troncos, cabeças e membros cônicos com poucos polígonos. */
export const loftGeometry = (rings: number[][], sides = 6, sq = 1) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const m = rings.length;
  rings.forEach((r, j) => {
    const [y, rx, rz = rx, ox = 0, oz = 0] = r;
    for (let i = 0; i <= sides; i++) {
      const a = ((i % sides) / sides) * Math.PI * 2 + Math.PI / sides;
      const c = Math.cos(a), s = Math.sin(a);
      pos.push(ox + rx * Math.sign(c) * Math.pow(Math.abs(c), sq), y, oz + rz * Math.sign(s) * Math.pow(Math.abs(s), sq));
      uv.push(i / sides, j / Math.max(1, m - 1));
    }
  });
  const w = sides + 1;
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const cap = (j: number, flip: boolean) => {
    const [y, , , ox = 0, oz = 0] = rings[j];
    const k = pos.length / 3;
    pos.push(ox, y, oz); uv.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const a = j * w + i, b = a + 1;
      flip ? idx.push(k, a, b) : idx.push(k, b, a);
    }
  };
  cap(0, true); cap(m - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Casco por balizas [z, meia-boca, y da quilha, y da borda]: seção em U, com curvatura real de proa a popa. */
export const hullGeometry = (st: number[][]) => {
  const prof: [number, number][] = [[1, 1], [0.97, 0.62], [0.82, 0.3], [0.48, 0.08], [0, 0]]; // x, y normalizados da borda à quilha
  const n = prof.length * 2 - 1;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  st.forEach(([z, hw, ky, sy], j) => {
    for (let i = 0; i < n; i++) {
      const side = i < prof.length ? 1 : -1;
      const p = i < prof.length ? prof[i] : prof[n - 1 - i];
      pos.push(side * p[0] * hw, ky + (sy - ky) * p[1], z);
      uv.push((j / (st.length - 1)) * 4, (i / (n - 1)) * 3);
    }
  });
  for (let j = 0; j < st.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const texCache = new Map<string, THREE.CanvasTexture>();

/** Texturas procedurais 64x64 em tons de cinza: multiplicam a cor da peça. Sem filtro, como no PS1. */
export const getTexture = (name: string, rep = 1, linear = false) => {
  const key = `${name}:${rep}:${linear}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const S = 64, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  const r = rng(name.length * 31 + name.charCodeAt(0));
  const g = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;
  x.fillStyle = g(232); x.fillRect(0, 0, S, S);
  const speck = (n: number, lo: number, hi: number, w = 1, h = 1) => {
    for (let i = 0; i < n; i++) { x.fillStyle = g(lo + r() * (hi - lo)); x.fillRect(r() * S | 0, r() * S | 0, w, h); }
  };
  switch (name) {
    case "planks":
      for (let i = 0; i < 6; i++) {
        const y = (i * S) / 6; x.fillStyle = g(205 + r() * 45); x.fillRect(0, y, S, S / 6);
        speck(18, 150, 200, 6, 1);
        x.fillStyle = g(70); x.fillRect(0, y, S, 1);
        const j = r() * S | 0; x.fillRect(j, y, 1, S / 6);
        x.fillStyle = g(40); x.fillRect((j + 4) % S, y + 3, 1, 1); x.fillRect((j + 4) % S, y + 7, 1, 1);
      }
      break;
    case "canvas":
      speck(500, 205, 250);
      x.fillStyle = g(165);
      for (let i = 0; i < 4; i++) x.fillRect((i * S) / 4 + 6, 0, 1, S);
      x.fillRect(0, S - 3, S, 2); x.fillRect(0, 2, S, 1);
      break;
    case "cloth":
      for (let i = 0; i < S; i += 2) { x.fillStyle = g(i % 4 ? 240 : 208); x.fillRect(0, i, S, 1); }
      speck(160, 175, 255);
      break;
    case "skin": speck(220, 205, 245); break;
    case "grass": { // manchas suaves de luz e sombra que repetem sem emenda (estilo gramado de N64)
      x.fillStyle = g(222); x.fillRect(0, 0, S, S);
      for (let i = 0; i < 22; i++) {
        const cx = r() * S, cy = r() * S, rad = 6 + r() * 10, light = r() > 0.45;
        for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
          const gr = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rad);
          gr.addColorStop(0, light ? "rgba(255,255,255,0.55)" : "rgba(150,150,150,0.4)"); gr.addColorStop(1, "rgba(255,255,255,0)");
          x.fillStyle = gr; x.fillRect(cx + ox - rad, cy + oy - rad, rad * 2, rad * 2);
        }
      }
      break;
    }
    case "sand": speck(1300, 150, 255); speck(40, 110, 140, 2, 1); break;
    case "rock":
      speck(900, 120, 245);
      for (let i = 0; i < 9; i++) { x.fillStyle = g(95); let a = r() * S, b = r() * S; for (let k = 0; k < 16; k++) { a += r() * 3 - 1; b += r() * 3 - 1.5; x.fillRect(a | 0, b | 0, 1, 1); } }
      break;
    case "leaf": speck(1100, 120, 255, 2, 2); break;
    case "water":
      speck(500, 195, 255, 3, 1);
      x.fillStyle = "#fff"; for (let i = 0; i < 7; i++) x.fillRect(r() * S | 0, r() * S | 0, 4 + r() * 8 | 0, 1);
      break;
    default: speck(400, 190, 250);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  if (linear) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; }
  else { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
};
