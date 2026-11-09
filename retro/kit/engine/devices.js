// Aparelhos do "museu da comunicação": modelos feitos para serem reconhecidos de relance, mesmo a 270x480 pixels.
// Regras de design (valem para todos):
//   1. Silhueta primeiro: a forma já diz o que é (rack alto com portas e cabos, celular fino e retangular de cantos redondos, telefone com fone e disco).
//   2. Um detalhe "assinatura" por objeto, grande o bastante para sobreviver aos pixels: LEDs piscando, ilha de câmera + tela com apps, disco com furos, antena...
//   3. Telas e frentes são pixel art em canvas (MeshBasic, sempre acesas); corpos são Lambert com flat shading, como o resto do kit.
//   4. Paleta: corpo grafite/bege, destaques ciano/magenta/amarelo do mundo arcade.
// installDevices(PROPS) registra: server, smartphone, laptop, phone (telefone de disco), tv, radio, tablet (tábua de argila) e `comp` (alias antigo: h=1 server, 2 laptop, 3 smartphone).
import * as THREE from './lib/three.module.js';
import { tex } from './pixeltex.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
const add = (geo, mat, x, y, z, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (p) p.add(m); return m; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0, p) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
const cyl = (rt, rb, h, seg, mat, x = 0, y = 0, z = 0, p) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, p);
const cvs = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; };
const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, cx, cy, r) => { c.fillStyle = col; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 0.5) c.fillRect(cx + x, cy + y, 1, 1); };
const rrect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x + 1, y, w - 2, h); c.fillRect(x, y + 1, w, h - 2); };   // retângulo com cantos "mordidos" (1 px)
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// fonte 3x5 (dígitos e ':') para relógios e contadores
const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', ':': '000010000010000' };
const text = (c, str, x, y, s, col) => { let cx = x; for (const ch of str) { const b = DIG[ch]; if (b) for (let i = 0; i < 15; i++) if (b[i] === '1') px(c, col, cx + (i % 3) * s, y + Math.floor(i / 3) * s, s, s); cx += 4 * s; } };

const rrShape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const rrGeo = (w, h, r, depth) => { const g = new THREE.ExtrudeGeometry(rrShape(w, h, r), { depth, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -depth / 2); return g; };
const tube = (pts, r, col, seg = 24) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 4, false), lam(col));

export function installDevices(PROPS) {
  // ───────────────────────────── SERVIDOR (rack de data center) ─────────────────────────────
  // Armário alto e escuro, 8 unidades de 1U (gavetas de disco, ventilação, switch com portas), fileiras de LEDs verdes/âmbar que piscam,
  // ventoinha no topo e cabos coloridos ligando os racks. n = nº de racks (padrão 2).
  const rackFront = (seed) => cvs(48, 112, (c, w, h) => {
    px(c, '#0d1018', 0, 0, w, h); px(c, '#2a3042', 0, 0, 3, h); px(c, '#2a3042', w - 3, 0, 3, h);
    for (let y = 4; y < h; y += 8) { px(c, '#7a86a8', 1, y, 1, 1); px(c, '#7a86a8', w - 2, y, 1, 1); }
    for (let u = 0; u < 8; u++) {
      const y = 6 + u * 12, kind = (u + seed) % 4;
      px(c, '#4a5470', 4, y, w - 8, 11); px(c, '#7c88ac', 4, y, w - 8, 1); px(c, '#232838', 4, y + 10, w - 8, 1);
      if (kind === 0) for (let i = 0; i < 3; i++) { px(c, '#0b0d14', 7 + i * 10, y + 2, 8, 6); px(c, '#9aa4c4', 8 + i * 10, y + 8, 6, 1); px(c, '#2a3a5a', 8 + i * 10, y + 3, 6, 1); }   // gavetas de disco
      else if (kind === 1) for (let i = 0; i < 5; i++) px(c, '#0b0d14', 7, y + 2 + i * 2, 27, 1);                                                                               // grade de ventilação
      else if (kind === 2) for (let i = 0; i < 8; i++) { px(c, '#0b0d14', 7 + i * 3.5 | 0, y + 3, 3, 4); px(c, i % 3 ? '#0b0d14' : '#3ff0ff', (7 + i * 3.5 | 0) + 1, y + 4, 1, 2); }   // switch com portas
      else { px(c, '#10141f', 7, y + 3, 24, 5); px(c, '#3ff0ff', 9, y + 5, 9, 1); px(c, '#ffd93b', 20, y + 5, 4, 1); }                                                            // mostrador
    }
  });
  PROPS.server = (o = {}) => {
    const g = new THREE.Group(), n = Math.max(1, Math.min(3, o.n || 2)), leds = [], step = 1.12;
    const body = lam('#1b1f2c'), cap = lam('#2c3348');
    for (let r = 0; r < n; r++) {
      const x = (r - (n - 1) / 2) * step, rk = new THREE.Group(); rk.position.x = x; g.add(rk);
      box(1.0, 2.3, 0.78, body, 0, 1.2, 0, rk); box(1.08, 0.08, 0.86, cap, 0, 2.38, 0, rk); box(1.08, 0.08, 0.86, cap, 0, 0.1, 0, rk);
      for (const fx of [-0.46, 0.46]) box(0.1, 0.06, 0.1, lam('#0d1018'), fx, 0.03, 0.32, rk);
      const face = add(new THREE.PlaneGeometry(0.9, 2.1), basic('#ffffff', { map: rackFront(r) }), 0, 1.2, 0.392, rk);
      void face;
      cyl(0.27, 0.27, 0.03, 10, basic('#080a10'), 0, 2.43, -0.05, rk); cyl(0.2, 0.2, 0.035, 10, basic('#2a3042'), 0, 2.435, -0.05, rk);                                  // ventoinha
      for (let u = 0; u < 8; u++) {                                                                                                                                          // LEDs 3D (piscam)
        const yy = 1.2 + (56 - (6 + u * 12 + 5.5)) * 0.01875;
        for (let k = 0; k < 2; k++) { const m = basic('#33ff66'); const l = add(new THREE.BoxGeometry(0.05, 0.05, 0.02), m, 0.255 + k * 0.075, yy, 0.4, rk); leds.push({ m, id: r * 40 + u * 2 + k, rate: 2.2 + hash(r * 13 + u * 3 + k) * 4 }); void l; }
      }
    }
    const x0 = -((n - 1) / 2) * step, x1 = ((n - 1) / 2) * step;
    if (n > 1) {                                                                                                                                                              // cabos entre os racks
      g.add(tube([[x0 + 0.25, 2.42, 0.1], [x0 + 0.55, 2.68, 0.15], [x1 - 0.55, 2.68, 0.15], [x1 - 0.25, 2.42, 0.1]], 0.03, '#3ff0ff'));
      g.add(tube([[x0 + 0.38, 2.42, -0.12], [x0 + 0.58, 2.6, -0.1], [x1 - 0.58, 2.6, -0.1], [x1 - 0.38, 2.42, -0.12]], 0.03, '#ff3fa0'));
    }
    g.add(tube([[x1 + 0.3, 2.42, 0.2], [x1 + 0.62, 2.1, 0.3], [x1 + 0.7, 1.0, 0.4], [x1 + 0.85, 0.03, 0.55], [x1 + 1.2, 0.03, 0.7]], 0.03, '#ffd93b', 28));              // cabo de rede até o chão
    g.add(tube([[x0 - 0.3, 2.42, 0.2], [x0 - 0.62, 2.0, 0.3], [x0 - 0.7, 0.9, 0.4], [x0 - 0.9, 0.03, 0.6]], 0.03, '#33ff66', 24));
    const anim = (t) => { for (const L of leds) { const s = hash(Math.floor(t * L.rate) + L.id * 3.1); L.m.color.set(s < 0.5 ? '#33ff66' : s < 0.72 ? '#12301c' : s < 0.86 ? '#ffb020' : '#3ff0ff'); } };
    g.userData.update = anim; g.userData.envAnim = anim; anim(0);
    return g;
  };

  // ───────────────────────────── SMARTPHONE ─────────────────────────────
  // Retângulo fino de cantos redondos, moldura metálica, tela de vidro com furo da câmera, botões laterais e uma interface inteira
  // (barra de status, relógio, notificações, grade de apps, dock). Flutua e gira devagar sobre uma base com holograma ciano.
  const phoneScreen = () => cvs(54, 108, (c, w, h) => {
    const bands = ['#1b0b4a', '#2a1066', '#3d1480', '#5a1a8e', '#7a1f94', '#a02a8c', '#c8387a', '#ee5a5a'];
    for (let y = 0; y < h; y++) px(c, bands[Math.min(7, (y / h * 8) | 0)], 0, y, w, 1);
    for (let y = 0; y < h; y += 2) for (let x = (y / 2) % 2; x < w; x += 2) if (hash(x * 7 + y) > 0.55) px(c, bands[Math.min(7, ((y + 6) / h * 8) | 0)], x, y, 1, 1);   // dither entre faixas
    px(c, '#0a0618', 0, 0, w, 8);                                                                                  // barra de status
    for (let i = 0; i < 4; i++) px(c, '#ffffff', 4 + i * 2, 5 - i, 1, 1 + i);                                       // sinal
    px(c, '#ffffff', 40, 2, 9, 5); px(c, '#0a0618', 41, 3, 7, 3); px(c, '#33ff66', 41, 3, 5, 3); px(c, '#ffffff', 49, 3, 1, 3);   // bateria
    text(c, '12:30', 8, 12, 2, '#ffffff');                                                                          // relógio
    px(c, '#ffd0ee', 14, 24, 26, 1);
    rrect(c, '#f4f2ff', 4, 29, 46, 14); disc(c, '#34e08a', 10, 36, 4); px(c, '#ffffff', 8, 34, 5, 3); px(c, '#ffffff', 8, 37, 1, 2); px(c, '#6a6a86', 17, 33, 24, 2); px(c, '#b0b0c8', 17, 38, 17, 2);   // notificação de chat
    rrect(c, '#f4f2ff', 4, 46, 46, 14); disc(c, '#ff4a8a', 10, 53, 4); px(c, '#ffffff', 9, 50, 2, 6); px(c, '#ffffff', 12, 52, 2, 4); px(c, '#6a6a86', 17, 50, 20, 2); px(c, '#b0b0c8', 17, 55, 24, 2);   // notificação de foto
    const app = (i, j) => { const x = 4 + i * 12, y = 66 + j * 13, k = j * 4 + i;
      const cols = ['#33c868', '#ff4a5a', '#3a8aff', '#ffd93b', '#f4f2ff', '#3ff0ff', '#ff9a3a', '#c05aff'];
      rrect(c, cols[k], x, y, 10, 10);
      if (k === 0) { px(c, '#ffffff', x + 2, y + 2, 6, 4); px(c, '#ffffff', x + 3, y + 6, 2, 2); }                                       // chat
      if (k === 1) { px(c, '#ffffff', x + 2, y + 3, 6, 5); px(c, cols[1], x + 4, y + 4, 2, 3); px(c, '#ffffff', x + 3, y + 2, 2, 1); }      // câmera
      if (k === 2) { disc(c, '#ffffff', x + 5, y + 5, 3); px(c, cols[2], x + 2, y + 5, 6, 1); px(c, cols[2], x + 5, y + 2, 1, 6); }            // navegador/globo
      if (k === 3) { px(c, '#2a1a00', x + 4, y + 2, 1, 5); px(c, '#2a1a00', x + 4, y + 2, 3, 1); px(c, '#2a1a00', x + 2, y + 6, 3, 2); }       // música
      if (k === 4) { px(c, '#8a8aa8', x + 2, y + 3, 6, 5); px(c, '#f4f2ff', x + 3, y + 4, 4, 1); px(c, '#8a8aa8', x + 3, y + 3, 4, 1); }       // e-mail
      if (k === 5) { disc(c, '#ff3fa0', x + 5, y + 4, 2); px(c, '#ff3fa0', x + 4, y + 6, 2, 2); }                                            // mapa
      if (k === 6) { disc(c, '#ffd93b', x + 5, y + 5, 3); px(c, '#ff9a3a', x + 1, y + 8, 8, 1); }                                            // sol
      if (k === 7) { px(c, '#ffffff', x + 3, y + 2, 1, 6); px(c, '#ffffff', x + 4, y + 3, 1, 4); px(c, '#ffffff', x + 5, y + 4, 1, 2); }     // play
    };
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) app(i, j);
    rrect(c, '#1a0b3a', 3, 93, 48, 12); for (let i = 0; i < 4; i++) rrect(c, ['#33c868', '#ff4a5a', '#3a8aff', '#ffd93b'][i], 6 + i * 11, 95, 8, 8);   // dock
    px(c, '#ffffff', 20, 106, 14, 1);                                                                                 // indicador de início
  });
  PROPS.smartphone = (o = {}) => {
    const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    const H = 1.26, W = 0.64;
    cyl(0.4, 0.44, 0.06, 10, lam('#2a3042'), 0, 0.03, 0, g); cyl(0.33, 0.33, 0.03, 10, basic('#3ff0ff'), 0, 0.07, 0, g);                                                 // base e anel de luz
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 10, 1, true), basic('#3ff0ff', { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), 0, 0.23, 0, g);   // feixe
    inner.position.y = 0.38 + H / 2;
    add(rrGeo(W, H, 0.1, 0.1), lam('#b4bacc'), 0, 0, 0, inner);                                                                                                           // moldura metálica
    add(rrGeo(W - 0.03, H - 0.03, 0.09, 0.012), basic('#07080c'), 0, 0, 0.056, inner);                                                                                   // vidro preto
    add(new THREE.PlaneGeometry(0.54, 1.08), basic('#ffffff', { map: phoneScreen() }), 0, -0.01, 0.0635, inner);                                                          // tela
    cyl(0.028, 0.028, 0.01, 8, basic('#1a1e2c'), 0.15, 0.585, 0.064, inner).rotation.x = Math.PI / 2; cyl(0.014, 0.014, 0.012, 6, basic('#3a6aff'), 0.15, 0.585, 0.066, inner).rotation.x = Math.PI / 2;   // câmera frontal
    box(0.16, 0.014, 0.01, basic('#1a1e2c'), -0.04, 0.585, 0.064, inner);                                                                                                // alto-falante
    box(0.025, 0.22, 0.05, lam('#8a90a4'), W / 2 + 0.008, 0.25, 0, inner); box(0.025, 0.12, 0.05, lam('#8a90a4'), -W / 2 - 0.008, 0.3, 0, inner); box(0.025, 0.12, 0.05, lam('#8a90a4'), -W / 2 - 0.008, 0.12, 0, inner);   // botões
    const anim = (t) => { inner.position.y = 0.38 + H / 2 + Math.sin(t * 1.6) * 0.04; inner.rotation.y = Math.sin(t * 0.8) * 0.3; inner.rotation.z = Math.sin(t * 1.1) * 0.025; inner.rotation.x = -0.06; };
    g.userData.update = anim; g.userData.envAnim = anim; anim(0);
    return g;
  };

  // ───────────────────────────── NOTEBOOK (chamada de vídeo) ─────────────────────────────
  const laptopScreen = () => cvs(68, 42, (c, w, h) => {
    px(c, '#10142a', 0, 0, w, h); px(c, '#2a3050', 0, 0, w, 5); px(c, '#ff5a5a', 2, 2, 2, 2); px(c, '#ffd93b', 6, 2, 2, 2); px(c, '#33e068', 10, 2, 2, 2);
    const face = (x, y, bg, skin, hair) => { px(c, bg, x, y, 30, 24); disc(c, skin, x + 15, y + 13, 7); px(c, hair, x + 8, y + 5, 14, 5); px(c, hair, x + 8, y + 8, 2, 4); px(c, hair, x + 20, y + 8, 2, 4); px(c, '#1a1a28', x + 12, y + 12, 2, 2); px(c, '#1a1a28', x + 18, y + 12, 2, 2); px(c, '#a02a2a', x + 13, y + 17, 5, 1); px(c, bg, x, y + 22, 30, 2); px(c, hair, x + 5, y + 20, 20, 4); };
    face(3, 8, '#2a5ad8', '#f5c9a0', '#3a2418'); face(35, 8, '#c8388a', '#d9a074', '#1a1410');
    px(c, '#ffd93b', 3, 33, 62, 1); px(c, '#ffffff', 5, 35, 30, 1); px(c, '#9aa0c8', 5, 37, 20, 1);                      // legenda ao vivo
    disc(c, '#ff3a4a', 55, 37, 3); px(c, '#ffffff', 53, 36, 5, 2); disc(c, '#3a4a80', 45, 37, 3);                         // desligar / microfone
  });
  const keyboard = () => cvs(60, 30, (c, w, h) => {
    px(c, '#2a2f44', 0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) { px(c, '#4a5272', 2 + k * 4.4 | 0, 2 + r * 4, 3, 3); px(c, '#6a74a0', 2 + k * 4.4 | 0, 2 + r * 4, 3, 1); }
    px(c, '#4a5272', 14, 18, 30, 3); px(c, '#6a74a0', 14, 18, 30, 1); rrect(c, '#3a4060', 20, 23, 20, 6);
  });
  PROPS.laptop = (o = {}) => {
    const g = new THREE.Group(), metal = lam('#8e94a8');
    box(1.5, 0.07, 1.0, metal, 0, 0.035, 0, g);
    const kb = add(new THREE.PlaneGeometry(1.36, 0.68), basic('#ffffff', { map: keyboard() }), 0, 0.072, 0.1, g); kb.rotation.x = -Math.PI / 2;
    const lid = new THREE.Group(); lid.position.set(0, 0.07, -0.5); lid.rotation.x = -0.3; g.add(lid);
    box(1.5, 0.95, 0.05, metal, 0, 0.475, -0.025, lid); box(1.4, 0.85, 0.01, basic('#07080c'), 0, 0.47, 0.003, lid);
    add(new THREE.PlaneGeometry(1.34, 0.83), basic('#ffffff', { map: laptopScreen() }), 0, 0.47, 0.01, lid);
    add(new THREE.CircleGeometry(0.014, 6), basic('#3a6aff'), 0, 0.915, 0.011, lid);                                         // webcam
    box(0.2, 0.018, 0.012, lam('#cfd4e4'), 0, 0.012, 0.5, g);
    return g;
  };

  // ───────────────────────────── TELEFONE DE DISCO ─────────────────────────────
  const dialTex = () => cvs(40, 40, (c) => {
    disc(c, '#1a1a22', 20, 20, 19); disc(c, '#efe6cc', 20, 20, 17); disc(c, '#1a1a22', 20, 20, 7); disc(c, '#efe6cc', 20, 20, 5);
    for (let i = 0; i < 10; i++) { const a = (0.7 + i * 0.5) * 0.99; disc(c, '#1a1a22', Math.round(20 + Math.cos(a) * 12.5), Math.round(20 + Math.sin(a) * 12.5), 2); }
    px(c, '#1a1a22', 19, 19, 3, 3);
  });
  PROPS.phone = (o = {}) => {
    const g = new THREE.Group(), red = lam(o.color || '#dc2f3a'), dark = lam('#16161c');
    const bg = new THREE.CylinderGeometry(0.4, 0.62, 0.5, 4); bg.rotateY(Math.PI / 4); const body = add(bg, red, 0, 0.3, 0, g); body.scale.set(1.3, 1, 1.0);   // corpo trapezoidal (frustum); gira a geometria ANTES de esticar
    box(1.2, 0.06, 0.95, dark, 0, 0.03, 0, g);
    const dial = cyl(0.22, 0.22, 0.03, 16, [lam('#cfc6aa'), basic('#ffffff', { map: dialTex() }), lam('#cfc6aa')], 0, 0.31, 0.375, g);   // disco com furos na rampa frontal
    dial.rotation.x = 1.27;
    for (const x of [-0.42, 0.42]) box(0.1, 0.16, 0.14, dark, x, 0.62, -0.02, g);                                         // garfo (suporte do fone)
    const hs = new THREE.Group(); hs.position.set(0, 0.75, -0.02); g.add(hs);
    box(1.0, 0.1, 0.13, lam('#f0404a'), 0, 0, 0, hs);
    for (const x of [-0.5, 0.5]) { cyl(0.16, 0.13, 0.15, 8, lam('#f0404a'), x, -0.07, 0, hs); cyl(0.1, 0.1, 0.02, 8, dark, x, -0.15, 0, hs); }
    const pts = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = u * Math.PI * 2 * 9; pts.push([0.6 + u * 0.1 + Math.cos(a) * 0.045, 0.66 - Math.sin(u * Math.PI) * 0.35 - u * 0.3, 0.0 + u * 0.55 + Math.sin(a) * 0.045]); }
    g.add(tube(pts, 0.014, '#16161c', 120));                                                                               // fio espiral
    return g;
  };

  // ───────────────────────────── TELEVISOR DE TUBO ─────────────────────────────
  const tvStatic = (k) => cvs(48, 36, (c, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = hash(x * 3.7 + y * 11.3 + k * 91.1); const l = v < 0.5 ? 50 : v < 0.8 ? 130 : 220; px(c, `rgb(${l},${l},${l})`, x, y); } });
  const tvLive = () => cvs(48, 36, (c, w, h) => {
    for (let y = 0; y < h; y++) px(c, y < 20 ? '#2a6ad8' : '#1a3a88', 0, y, w, 1);
    disc(c, '#1f5fd0', 24, 18, 13); disc(c, '#38a850', 20, 14, 5); px(c, '#38a850', 27, 18, 7, 4); px(c, '#38a850', 18, 21, 4, 5); px(c, '#9ad0ff', 14, 10, 3, 1);   // planeta
    px(c, '#ff2a3a', 3, 3, 14, 6); px(c, '#ffffff', 5, 5, 2, 2); px(c, '#ffffff', 9, 5, 2, 2); px(c, '#ffffff', 13, 5, 2, 2);               // selo AO VIVO
    px(c, '#10142a', 0, 30, w, 6); px(c, '#ffd93b', 3, 32, 30, 1); px(c, '#ffffff', 3, 34, 20, 1);                                                                         // rodapé de notícia
  });
  PROPS.tv = (o = {}) => {
    const g = new THREE.Group(), v = o.h || 0, wood = lam('#7a5a3a');
    box(1.7, 1.35, 1.1, wood, 0, 0.98, 0, g);
    for (const x of [-0.7, 0.7]) for (const z of [-0.4, 0.4]) box(0.12, 0.3, 0.12, lam('#4a3220'), x, 0.15, z, g);
    box(1.24, 0.98, 0.04, basic('#101014'), -0.18, 1.0, 0.56, g);
    const frames = v === 0 ? [tvStatic(0), tvStatic(1), tvStatic(2)] : [tvLive()];
    const sc = add(new THREE.PlaneGeometry(1.12, 0.86), basic('#ffffff', { map: frames[0] }), -0.18, 1.0, 0.585, g);
    box(0.34, 1.0, 0.04, lam('#5a4028'), 0.67, 1.0, 0.56, g);
    for (let i = 0; i < 6; i++) box(0.22, 0.02, 0.02, basic('#14100c'), 0.67, 0.78 - i * 0.045, 0.585, g);               // alto-falante
    for (const y of [1.3, 1.07]) { cyl(0.09, 0.09, 0.05, 8, lam('#d8d0b8'), 0.67, y, 0.59, g).rotation.x = Math.PI / 2; box(0.02, 0.1, 0.02, basic('#14100c'), 0.67, y, 0.62, g); }   // botões
    for (const [x, r] of [[-0.3, 0.6], [0.3, -0.6]]) { cyl(0.015, 0.015, 0.95, 4, basic('#c0c0c8'), x, 2.1, 0, g).rotation.z = r; add(new THREE.IcosahedronGeometry(0.05, 0), basic('#e8e8f0'), x - Math.sin(r) * 0.475, 2.1 + Math.cos(r) * 0.475, 0, g); }   // antena em V
    if (frames.length > 1) { const upd = (t) => { sc.material.map = frames[Math.floor(t * 14) % frames.length]; }; g.userData.update = upd; g.userData.envAnim = upd; }
    return g;
  };

  // ───────────────────────────── RÁDIO ─────────────────────────────
  const radioFront = () => cvs(64, 40, (c, w, h) => {
    px(c, '#5a2c14', 0, 0, w, h); px(c, '#7a3c1c', 0, 0, w, 1);
    px(c, '#c8a060', 3, 3, 30, 34); for (let y = 0; y < 17; y++) for (let x = 0; x < 15; x++) { const dx = x - 7, dy = y - 8; if (dx * dx + dy * dy * 1.2 < 56 && (x + y) % 2 === 0) px(c, '#3a2410', 3 + x * 2, 3 + y * 2, 1, 1); }   // tecido do alto-falante
    px(c, '#10100c', 36, 4, 25, 15); px(c, '#ffe58a', 37, 5, 23, 13); for (let i = 0; i < 12; i++) px(c, '#5a3a10', 39 + i * 1.8 | 0, 12, 1, i % 3 ? 3 : 5); px(c, '#ff3a2a', 50, 5, 1, 13); px(c, '#5a3a10', 39, 7, 8, 1);   // mostrador com agulha
    disc(c, '#e8dcc0', 42, 29, 5); disc(c, '#e8dcc0', 56, 29, 5); px(c, '#3a2410', 42, 25, 1, 4); px(c, '#3a2410', 57, 26, 1, 4);                                                                                       // botões
  });
  PROPS.radio = (o = {}) => {
    const g = new THREE.Group();
    box(1.5, 0.95, 0.6, lam('#8a4a28'), 0, 0.6, 0, g);
    add(new THREE.PlaneGeometry(1.38, 0.86), basic('#ffffff', { map: radioFront() }), 0, 0.6, 0.302, g);
    box(1.0, 0.07, 0.07, lam('#2a1a10'), 0, 1.13, 0, g); box(0.06, 0.1, 0.06, lam('#2a1a10'), -0.5, 1.1, 0, g); box(0.06, 0.1, 0.06, lam('#2a1a10'), 0.5, 1.1, 0, g);   // alça
    cyl(0.02, 0.02, 1.3, 4, basic('#c0c0c8'), 0.6, 1.6, 0, g).rotation.z = -0.4; add(new THREE.IcosahedronGeometry(0.045, 0), basic('#c0c0c8'), 0.87, 2.2, 0, g);
    for (const x of [-0.6, 0.6]) box(0.14, 0.06, 0.14, lam('#2a1a10'), x, 0.1, 0.2, g);
    return g;
  };

  // ───────────────────────────── TÁBUA DE ARGILA (escrita cuneiforme) ─────────────────────────────
  const clayTop = () => cvs(32, 22, (c, w, h) => {
    px(c, '#c08e58', 0, 0, w, h); for (let i = 0; i < 40; i++) px(c, hash(i) > 0.5 ? '#a8784a' : '#d0a06a', hash(i * 7) * w | 0, hash(i * 3) * h | 0, 2, 1);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { if ((r * 5 + k * 3) % 4 === 0) continue; const x = 3 + k * 4.6 | 0, y = 3 + r * 4.6 | 0; px(c, '#5a3414', x, y, 3, 1); px(c, '#5a3414', x + 1, y - 1, 1, 3); if ((r + k) % 2) px(c, '#5a3414', x, y + 2, 2, 1); }
  });
  PROPS.tablet = (o = {}) => {
    const g = new THREE.Group();
    box(0.7, 0.16, 0.5, lam('#b08050'), 0, 0.08, 0, g);
    const top = add(new THREE.PlaneGeometry(0.64, 0.44), basic('#ffffff', { map: clayTop() }), 0, 0.162, 0, g); top.rotation.x = -Math.PI / 2;
    return g;
  };

  // compat: antigo comp (h: 1 servidor, 2 notebook, 3 celular)
  PROPS.comp = (o = {}) => ((o.h || 1) === 2 ? PROPS.laptop : (o.h || 1) === 3 ? PROPS.smartphone : PROPS.server)(o);
  return PROPS;
}
