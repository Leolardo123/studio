// TEXTURAS do motor (procedurais por código ou imagens da própria skill em kit/assets/). Ponto de partida vazio: a skill preenche.
import * as THREE from './lib/three.module.js';
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
