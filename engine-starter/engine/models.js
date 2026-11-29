// MODELAGEM do motor. Ponto de partida NEUTRO: só primitivas. A skill reescreve este arquivo inteiro com os modelos do estilo analisado.
// Contrato com main.js: REGISTRY.actors[type](opts) -> { root: THREE.Object3D, pose(anim, t, params) }
//                      REGISTRY.props[type](opts)  -> THREE.Object3D
//                      REGISTRY.scenes[type](opts) -> { g: THREE.Group, bg: 0xRRGGBB, fog: distância }
import * as THREE from './lib/three.module.js';
export const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
export const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
export const ball = (r, c, seg = 12) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg), mat(c));
export const cyl = (rt, rb, h, c, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(c));
export const REGISTRY = {
  actors: { dummy: () => { const root = new THREE.Group(); const b = box(0.4, 0.8, 0.3, 0xcccccc); b.position.y = 0.4; root.add(b); return { root, pose: (anim, t) => { root.position.y = Math.sin(t * 2) * 0.02; } }; } },
  props: { crate: () => box(0.6, 0.6, 0.6, 0x9a7b4f) },
  scenes: { floor: () => { const g = new THREE.Group(); const f = box(20, 0.1, 20, 0x8a9a7a); f.position.y = -0.05; g.add(f); return { g, bg: 0xbfd6ea, fog: 50 }; } },
};
