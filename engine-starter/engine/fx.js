// EFEITOS 3D e de tela do motor. FX[type](opts) -> THREE.Object3D (userData.update(t) opcional). SCREEN: filtros 2D aplicados no canvas final (ver main.js).
import * as THREE from './lib/three.module.js';
export const FX = {};
export const SCREEN = { grade: (ctx) => { ctx.filter = 'none'; } };
