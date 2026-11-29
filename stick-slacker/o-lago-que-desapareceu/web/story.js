// o-lago-que-desapareceu — stick-slacker, canal Zé Insanidades (comédia). 30 fps, 1080×1920.
// Lago Peigneur (1980) contado como "história de desenho"; a data e o lugar só aparecem perto do fim.
// Objetos e cenário do episódio ficam em EXTRA (nada vai para o kit).
import * as THREE from './lib/three.module.js';
import { box, cyl, sph, ink, REGISTRY } from './models.js';
import { tex, rnd, reseed } from './tex.js';

export const FPS = 30; export const TOTAL = 3371;
export const WORDS = [{"w":"Um","s":0.1,"e":0.238},{"w":"buraco","s":0.25,"e":0.688},{"w":"do","s":0.7,"e":0.787},{"w":"tamanho","s":0.8,"e":1.225},{"w":"de","s":1.238,"e":1.312},{"w":"uma","s":1.325,"e":1.462},{"w":"pizza","s":1.475,"e":1.788},{"w":"engoliu","s":1.8,"e":2.125},{"w":"um","s":2.138,"e":2.25},{"w":"lago","s":2.263,"e":2.538},{"w":"inteiro,","s":2.55,"e":3.012},{"w":"com","s":3.325,"e":3.55},{"w":"barcos,","s":3.562,"e":4.088},{"w":"árvores","s":4.35,"e":4.737},{"w":"e","s":4.75,"e":4.875},{"w":"um","s":4.888,"e":4.975},{"w":"pedaço","s":4.987,"e":5.475},{"w":"de","s":5.487,"e":5.638},{"w":"ilha","s":5.65,"e":5.888},{"w":"de","s":5.9,"e":5.988},{"w":"sobremesa.","s":6.0,"e":6.662},{"w":"Era","s":7.525,"e":7.7},{"w":"um","s":7.713,"e":7.8},{"w":"lago","s":7.812,"e":8.113},{"w":"pacato,","s":8.125,"e":8.637},{"w":"com","s":8.963,"e":9.125},{"w":"uns","s":9.137,"e":9.287},{"w":"três","s":9.3,"e":9.613},{"w":"metros","s":9.625,"e":10.025},{"w":"de","s":10.037,"e":10.125},{"w":"fundura.","s":10.137,"e":10.675},{"w":"Gente","s":11.537,"e":11.887},{"w":"pescando,","s":11.9,"e":12.45},{"w":"garça","s":12.637,"e":13.012},{"w":"de","s":13.025,"e":13.138},{"w":"pé","s":13.15,"e":13.325},{"w":"numa","s":13.338,"e":13.575},{"w":"perna","s":13.588,"e":13.938},{"w":"só.","s":13.95,"e":14.237},{"w":"Embaixo","s":15.1,"e":15.675},{"w":"dele,","s":15.688,"e":16.0},{"w":"uma","s":16.288,"e":16.475},{"w":"mina","s":16.488,"e":16.725},{"w":"de","s":16.738,"e":16.85},{"w":"sal","s":16.863,"e":17.075},{"w":"gigante,","s":17.087,"e":17.637},{"w":"com","s":17.887,"e":18.062},{"w":"salões","s":18.075,"e":18.412},{"w":"altos","s":18.425,"e":18.838},{"w":"como","s":18.85,"e":19.1},{"w":"prédios.","s":19.113,"e":19.65},{"w":"Numa","s":20.512,"e":20.787},{"w":"manhã","s":20.8,"e":21.125},{"w":"de","s":21.137,"e":21.275},{"w":"quinta,","s":21.288,"e":21.663},{"w":"uma","s":22.012,"e":22.212},{"w":"plataforma","s":22.225,"e":22.875},{"w":"no","s":22.887,"e":22.988},{"w":"meio","s":23.0,"e":23.238},{"w":"do","s":23.25,"e":23.35},{"w":"lago","s":23.363,"e":23.713},{"w":"começa","s":23.725,"e":24.15},{"w":"a","s":24.163,"e":24.188},{"w":"furar","s":24.2,"e":24.475},{"w":"atrás","s":24.488,"e":24.85},{"w":"de","s":24.863,"e":24.95},{"w":"petróleo.","s":24.962,"e":25.475},{"w":"A","s":26.337,"e":26.45},{"w":"broca","s":26.462,"e":26.85},{"w":"trava.","s":26.863,"e":27.275},{"w":"Os","s":28.137,"e":28.325},{"w":"sete","s":28.337,"e":28.662},{"w":"homens","s":28.675,"e":29.012},{"w":"puxam,","s":29.025,"e":29.5},{"w":"ela","s":29.762,"e":29.925},{"w":"não","s":29.938,"e":30.1},{"w":"sai.","s":30.113,"e":30.45},{"w":"Puxam","s":31.312,"e":31.663},{"w":"de","s":31.675,"e":31.788},{"w":"novo,","s":31.8,"e":32.163},{"w":"e","s":32.45,"e":32.513},{"w":"a","s":32.525,"e":32.6},{"w":"plataforma","s":32.612,"e":33.3},{"w":"começa","s":33.312,"e":33.725},{"w":"a","s":33.737,"e":33.762},{"w":"tombar.","s":33.775,"e":34.163},{"w":"A","s":35.025,"e":35.125},{"w":"broca","s":35.138,"e":35.525},{"w":"tinha","s":35.538,"e":35.8},{"w":"furado","s":35.812,"e":36.237},{"w":"bem","s":36.25,"e":36.45},{"w":"no","s":36.462,"e":36.575},{"w":"teto","s":36.587,"e":36.913},{"w":"da","s":36.925,"e":37.012},{"w":"mina.","s":37.025,"e":37.4},{"w":"E","s":38.263,"e":38.388},{"w":"o","s":38.4,"e":38.438},{"w":"lago","s":38.45,"e":38.812},{"w":"achou","s":38.825,"e":39.15},{"w":"o","s":39.163,"e":39.212},{"w":"ralo.","s":39.225,"e":39.6},{"w":"Por","s":40.462,"e":40.637},{"w":"sorte,","s":40.65,"e":41.087},{"w":"os","s":41.312,"e":41.45},{"w":"sete","s":41.462,"e":41.8},{"w":"da","s":41.812,"e":41.913},{"w":"plataforma","s":41.925,"e":42.587},{"w":"fugiram","s":42.6,"e":43.05},{"w":"de","s":43.062,"e":43.163},{"w":"barco.","s":43.175,"e":43.6},{"w":"Por","s":44.462,"e":44.612},{"w":"azar,","s":44.625,"e":45.0},{"w":"o","s":45.325,"e":45.375},{"w":"lago","s":45.388,"e":45.738},{"w":"foi","s":45.75,"e":45.925},{"w":"atrás.","s":45.938,"e":46.525},{"w":"A","s":47.388,"e":47.525},{"w":"água","s":47.538,"e":47.863},{"w":"doce","s":47.875,"e":48.212},{"w":"derrete","s":48.225,"e":48.587},{"w":"o","s":48.6,"e":48.638},{"w":"sal,","s":48.65,"e":49.0},{"w":"o","s":49.325,"e":49.4},{"w":"furo","s":49.413,"e":49.738},{"w":"cresce","s":49.75,"e":50.237},{"w":"e","s":50.25,"e":50.325},{"w":"vira","s":50.337,"e":50.625},{"w":"redemoinho.","s":50.638,"e":51.25},{"w":"Ele","s":52.112,"e":52.3},{"w":"engole","s":52.312,"e":52.7},{"w":"a","s":52.712,"e":52.775},{"w":"plataforma.","s":52.788,"e":53.562},{"w":"Depois","s":54.425,"e":54.875},{"w":"um","s":54.888,"e":55.038},{"w":"rebocador.","s":55.05,"e":55.725},{"w":"Depois","s":56.587,"e":57.025},{"w":"onze","s":57.038,"e":57.45},{"w":"barcaças.","s":57.462,"e":58.237},{"w":"Depois","s":59.1,"e":59.525},{"w":"árvores","s":59.538,"e":60.025},{"w":"e","s":60.038,"e":60.15},{"w":"boa","s":60.163,"e":60.45},{"w":"parte","s":60.462,"e":60.812},{"w":"da","s":60.825,"e":60.975},{"w":"ilha.","s":60.987,"e":61.262},{"w":"Lá","s":62.125,"e":62.312},{"w":"embaixo,","s":62.325,"e":62.85},{"w":"cinquenta","s":63.062,"e":63.538},{"w":"e","s":63.55,"e":63.575},{"w":"cinco","s":63.587,"e":63.85},{"w":"mineiros","s":63.862,"e":64.287},{"w":"veem","s":64.3,"e":64.55},{"w":"um","s":64.562,"e":64.688},{"w":"rio","s":64.7,"e":64.95},{"w":"descendo","s":64.963,"e":65.4},{"w":"o","s":65.412,"e":65.45},{"w":"corredor.","s":65.463,"e":65.975},{"w":"Todos","s":66.838,"e":67.225},{"w":"saem","s":67.237,"e":67.5},{"w":"vivos,","s":67.513,"e":67.975},{"w":"e","s":68.225,"e":68.3},{"w":"nenhum","s":68.312,"e":68.7},{"w":"fica","s":68.713,"e":69.013},{"w":"para","s":69.025,"e":69.213},{"w":"perguntar.","s":69.225,"e":69.812},{"w":"Aí","s":70.675,"e":70.962},{"w":"o","s":70.975,"e":71.037},{"w":"canal","s":71.05,"e":71.438},{"w":"que","s":71.45,"e":71.55},{"w":"ligava","s":71.562,"e":71.875},{"w":"o","s":71.888,"e":71.913},{"w":"lago","s":71.925,"e":72.2},{"w":"ao","s":72.213,"e":72.3},{"w":"mar","s":72.312,"e":72.5},{"w":"começou","s":72.513,"e":72.95},{"w":"a","s":72.963,"e":73.013},{"w":"correr","s":73.025,"e":73.35},{"w":"ao","s":73.362,"e":73.438},{"w":"contrário,","s":73.45,"e":73.975},{"w":"e","s":74.275,"e":74.388},{"w":"virou","s":74.4,"e":74.613},{"w":"uma","s":74.625,"e":74.763},{"w":"cachoeira","s":74.775,"e":75.312},{"w":"de","s":75.325,"e":75.438},{"w":"uns","s":75.45,"e":75.638},{"w":"cinquenta","s":75.65,"e":76.163},{"w":"metros.","s":76.175,"e":76.712},{"w":"É","s":77.575,"e":77.713},{"w":"a","s":77.725,"e":77.762},{"w":"banheira","s":77.775,"e":78.25},{"w":"sem","s":78.263,"e":78.5},{"w":"tampa.","s":78.513,"e":78.913},{"w":"Só","s":79.775,"e":80.075},{"w":"que","s":80.088,"e":80.163},{"w":"a","s":80.175,"e":80.2},{"w":"banheira","s":80.213,"e":80.613},{"w":"era","s":80.625,"e":80.737},{"w":"um","s":80.75,"e":80.85},{"w":"lago","s":80.862,"e":81.2},{"w":"e","s":81.213,"e":81.263},{"w":"o","s":81.275,"e":81.325},{"w":"ralo","s":81.338,"e":81.688},{"w":"era","s":81.7,"e":81.838},{"w":"uma","s":81.85,"e":81.987},{"w":"mina.","s":82.0,"e":82.362},{"w":"E","s":83.225,"e":83.337},{"w":"nada","s":83.35,"e":83.675},{"w":"disso","s":83.688,"e":84.062},{"w":"é","s":84.075,"e":84.125},{"w":"desenho.","s":84.138,"e":84.713},{"w":"Lago","s":85.575,"e":85.987},{"w":"Peigneur,","s":86.0,"e":86.425},{"w":"Louisiana,","s":86.688,"e":87.338},{"w":"vinte","s":87.638,"e":87.925},{"w":"de","s":87.938,"e":88.0},{"w":"novembro","s":88.013,"e":88.5},{"w":"de","s":88.513,"e":88.625},{"w":"mil","s":88.638,"e":88.775},{"w":"novecentos","s":88.787,"e":89.35},{"w":"e","s":89.362,"e":89.462},{"w":"oitenta.","s":89.475,"e":89.975},{"w":"Dias","s":90.838,"e":91.175},{"w":"depois,","s":91.188,"e":91.713},{"w":"nove","s":91.912,"e":92.225},{"w":"barcaças","s":92.237,"e":92.85},{"w":"voltaram","s":92.862,"e":93.25},{"w":"boiando","s":93.263,"e":93.737},{"w":"que","s":93.75,"e":93.862},{"w":"nem","s":93.875,"e":94.088},{"w":"rolha.","s":94.1,"e":94.487},{"w":"O","s":95.35,"e":95.462},{"w":"lago","s":95.475,"e":95.825},{"w":"de","s":95.838,"e":95.963},{"w":"três","s":95.975,"e":96.3},{"w":"metros","s":96.312,"e":96.75},{"w":"ficou","s":96.763,"e":97.088},{"w":"com","s":97.1,"e":97.262},{"w":"quatrocentos","s":97.275,"e":97.988},{"w":"de","s":98.0,"e":98.088},{"w":"fundura,","s":98.1,"e":98.625},{"w":"e","s":98.912,"e":98.962},{"w":"salgado.","s":98.975,"e":99.55},{"w":"A","s":100.412,"e":100.55},{"w":"turma","s":100.562,"e":100.95},{"w":"do","s":100.963,"e":101.062},{"w":"petróleo","s":101.075,"e":101.525},{"w":"pagou","s":101.537,"e":101.887},{"w":"trinta","s":101.9,"e":102.15},{"w":"e","s":102.162,"e":102.2},{"w":"dois","s":102.213,"e":102.425},{"w":"milhões","s":102.438,"e":102.875},{"w":"de","s":102.888,"e":102.975},{"w":"dólares,","s":102.987,"e":103.438},{"w":"e","s":103.75,"e":103.825},{"w":"ninguém","s":103.838,"e":104.188},{"w":"nunca","s":104.2,"e":104.538},{"w":"provou","s":104.55,"e":104.938},{"w":"de","s":104.95,"e":105.075},{"w":"quem","s":105.088,"e":105.325},{"w":"foi","s":105.338,"e":105.562},{"w":"o","s":105.575,"e":105.725},{"w":"erro.","s":105.737,"e":105.987},{"w":"Então,","s":106.85,"e":107.337},{"w":"se","s":107.612,"e":107.725},{"w":"alguém","s":107.737,"e":107.975},{"w":"disser","s":107.987,"e":108.412},{"w":"que","s":108.425,"e":108.5},{"w":"um","s":108.513,"e":108.612},{"w":"furinho","s":108.625,"e":108.963},{"w":"não","s":108.975,"e":109.125},{"w":"faz","s":109.138,"e":109.325},{"w":"estrago,","s":109.338,"e":109.913},{"w":"lembra","s":110.138,"e":110.475},{"w":"que","s":110.487,"e":110.712}];
export const STYLE = { bloom: 0.2, vignette: 0.16, progress: true, motionBlur: 0.6 };

// ======================= objetos e cenário do episódio =======================
const D = Math.PI / 180;
const put = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

function pizza() { const g = new THREE.Group(); const base = cyl(0.42, 0.42, 0.06, 0xe8a548, 28); g.add(put(base, 0, 0.03, 0)); g.add(put(cyl(0.37, 0.37, 0.065, 0xd8452e, 28, 0), 0, 0.035, 0));
  reseed(8); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + rnd() * 0.4, r = 0.12 + rnd() * 0.18; g.add(put(cyl(0.055, 0.055, 0.075, 0x9a1e22, 12, 0.004), Math.cos(a) * r, 0.04, Math.sin(a) * r)); }
  for (let i = 0; i < 9; i++) g.add(put(sph(0.035, 0xfff0b0, 8, 0), (rnd() - 0.5) * 0.6, 0.07, (rnd() - 0.5) * 0.6)); return g; }
// redemoinho: disco com espiral que gira (função pura de t)
const spiralTex = () => tex(512, 512, (c, w) => { const cx = w / 2; const gr = c.createRadialGradient(cx, cx, 10, cx, cx, cx); gr.addColorStop(0, '#0a1a3a'); gr.addColorStop(0.35, '#1f5fb0'); gr.addColorStop(1, '#5fb0f0'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cx, cx, 0, 7); c.fill();
  c.lineCap = 'round'; for (let k = 0; k < 6; k++) { c.beginPath(); for (let i = 0; i < 120; i++) { const r = cx * (1 - i / 120) * 0.97, a = k * 1.047 + i * 0.075; const x = cx + Math.cos(a) * r, y = cx + Math.sin(a) * r; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = k % 2 ? 'rgba(234,247,255,0.85)' : 'rgba(150,210,255,0.6)'; c.lineWidth = k % 2 ? 10 : 6; c.stroke(); }
  c.fillStyle = '#05060f'; c.beginPath(); c.arc(cx, cx, cx * 0.12, 0, 7); c.fill(); });
function redemoinho(o = {}) { const g = new THREE.Group(), r = o.r || 3; const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: spiralTex(), transparent: true })); d.rotation.x = -Math.PI / 2; d.position.y = 0.02; g.add(d);
  const rim = new THREE.Mesh(new THREE.RingGeometry(r * 0.98, r * 1.05, 48), basic(0xeaf7ff)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.025; g.add(rim);
  g.userData.update = (t, p) => { d.rotation.z = t * (p.spinRate ?? 2.4); const s = p.growTo ? 1 + (p.growTo - 1) * sm(0, p.growDur || 3, t) : 1; d.scale.set(s, s, 1); rim.scale.set(s, s, 1); }; return g; }
// plataforma de petróleo sobre balsa: torre treliçada + broca; p.drill (gira), p.tiltAt/p.tilt (tomba), p.sinkAt (afunda girando)
function plataforma(o = {}) { const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(put(box(4.2, 0.7, 3.2, 0x5a5f74), 0, 0.2, 0), put(box(4.4, 0.12, 3.4, 0xd6252e, 0.008), 0, 0.6, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = box(0.12, 6.2, 0.12, 0xe8eaf2, 0.008); l.position.set(x * 0.9, 3.7, z * 0.9); l.rotation.set(-z * 0.1, 0, x * 0.1); body.add(l); }
  for (let y = 1.4; y < 6.4; y += 1.1) body.add(put(box(2.0 - (y - 0.6) * 0.2, 0.09, 2.0 - (y - 0.6) * 0.2, 0xd6252e, 0.006), 0, y, 0));
  body.add(put(box(0.6, 0.3, 0.6, 0x231a38), 0, 6.8, 0), put(box(1.4, 1.1, 1.2, 0xf0c030), -1.5, 1.2, 0.6), put(box(1.5, 0.12, 1.3, 0x3a3f54), -1.5, 1.8, 0.6));
  const pipe = cyl(0.09, 0.09, 6.5, 0x8f96aa, 10, 0.006); pipe.position.set(0, 3.4, 0); body.add(pipe); const bit = M3(new THREE.ConeGeometry(0.18, 0.4, 10), 0x3a3f54); bit.rotation.x = Math.PI; bit.position.set(0, -0.2, 0); body.add(bit);
  g.userData.anchors = { top: new THREE.Vector3(0, 6.9, 0), deck: new THREE.Vector3(0, 0.7, 1.4), pipe: new THREE.Vector3(0, 0.7, 0) };
  g.userData.update = (t, p) => { pipe.rotation.y = p.drill ? t * 14 * (p.stuck !== undefined && t > p.stuck ? 0 : 1) : 0;
    const tl = p.tiltAt !== undefined ? sm(p.tiltAt, p.tiltAt + (p.tiltDur || 1.2), t) * (p.tilt ?? 14) : (p.tilt0 || 0); body.rotation.z = tl * D + (p.wobble ? Math.sin(t * 22) * p.wobble * D * (t > (p.tiltAt ?? 0) ? 1 : 0) : 0);
    if (p.sinkAt !== undefined) { const k = sm(p.sinkAt, p.sinkAt + (p.sinkDur || 1.6), t); g.position.y -= k * 9; body.rotation.y = k * 3.5; body.rotation.z += k * 0.5; } }; return g; }
function M3(geo, c) { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); ink(m, 0.008); return m; }
// barcaça (comprida, ferrugem), rebocador, barquinho, ilha, garça, cachoeira, banheira
function barcaca(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xa8552e; g.add(put(box(5, 0.9, 1.8, c), 0, 0.25, 0), put(box(5.1, 0.12, 1.9, 0x3a2a2a, 0.006), 0, 0.72, 0)); for (const x of [-1.6, 0, 1.6]) g.add(put(box(1.2, 0.5, 1.3, 0xd8c8a0), x, 0.98, 0)); g.userData.update = (t, p) => { g.rotation.z = Math.sin(t * 1.6 + (p.ph || 0)) * 2 * D; }; return g; }
function rebocador(o = {}) { const g = new THREE.Group(); g.add(put(box(2.6, 0.8, 1.4, 0x2a5ab8), 0, 0.25, 0), put(box(1.2, 0.9, 1.0, 0xf2efe8), -0.2, 1.1, 0), put(box(1.3, 0.1, 1.1, 0xd6252e, 0.006), -0.2, 1.6, 0), put(cyl(0.14, 0.16, 0.7, 0xd6252e, 10), 0.4, 1.9, 0));
  for (const x of [-0.5, 0.1]) g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), basic(0x9fd0ff)), x, 1.2, 0.51)); return g; }
function barco(o = {}) { const g = new THREE.Group(), c = o.color ?? 0xf2efe8; const hull = box(2.2, 0.45, 1.0, c); hull.position.y = 0.12; g.add(hull, put(box(2.25, 0.1, 1.05, o.stripe ?? 0xd6252e, 0.006), 0, 0.3, 0)); if (o.motor) g.add(put(box(0.3, 0.6, 0.3, 0x231a38), -1.2, 0.45, 0)); return g; }
function ilha(o = {}) { const g = new THREE.Group(), s = o.s || 1; const m = new THREE.Mesh(new THREE.SphereGeometry(3 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x5fae52, flatShading: true })); ink(m, 0.02); m.scale.y = 0.35; g.add(m);
  reseed(5); for (let i = 0; i < 5; i++) { const t = REGISTRY.props.tree({ s: 0.7 * s, color: i % 2 ? 0x3f9a4a : 0x55b05a }); t.position.set((rnd() - 0.5) * 3 * s, 0.6 * s, (rnd() - 0.5) * 2 * s); g.add(t); }
  g.add(put(box(1.2 * s, 0.9 * s, 1 * s, 0xf2e8d0), 1.2 * s, 1.1 * s, 0.4 * s), put(box(1.3 * s, 0.15 * s, 1.1 * s, 0xa8452e), 1.2 * s, 1.6 * s, 0.4 * s)); return g; }
function garca(o = {}) { const g = new THREE.Group(), W = 0xf6f4ee; const b = sph(0.32, W, 16); b.scale.set(1.3, 0.8, 0.7); b.position.y = 1.15; g.add(b);
  const neck = cyl(0.05, 0.06, 0.6, W, 8); neck.position.set(0.3, 1.5, 0); neck.rotation.z = -0.3; g.add(neck); g.add(put(sph(0.1, W, 12), 0.42, 1.8, 0)); const bk = M3(new THREE.ConeGeometry(0.035, 0.32, 8), 0xf0b030); bk.rotation.z = -Math.PI / 2; bk.position.set(0.62, 1.79, 0); g.add(bk);
  g.add(put(sph(0.022, 0x231a38, 6, 0), 0.46, 1.83, 0.08)); g.add(put(cyl(0.02, 0.02, 0.95, 0xe0a040, 6, 0.004), 0, 0.48, 0)); const lg = cyl(0.02, 0.02, 0.4, 0xe0a040, 6, 0.004); lg.position.set(-0.1, 0.85, 0); lg.rotation.z = 1.2; g.add(lg);
  g.userData.anchors = { head: new THREE.Vector3(0.42, 1.8, 0) }; g.userData.update = (t) => { neck.rotation.z = -0.3 + Math.sin(t * 1.3) * 0.05; }; return g; }
const fallTex = () => tex(256, 512, (c, w, h) => { c.fillStyle = '#4fa0e8'; c.fillRect(0, 0, w, h); reseed(9); for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? 'rgba(234,247,255,0.8)' : 'rgba(30,90,170,0.6)'; c.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 10, 40 + rnd() * 90); } });
function cachoeira(o = {}) { const g = new THREE.Group(), h = o.h || 14, w = o.w || 8; const cliffM = new THREE.MeshLambertMaterial({ color: 0x7a5a3e, flatShading: true });
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(6, h + 2, 4), cliffM); ink(c, 0.02); c.position.set(s * (w / 2 + 3), (h + 2) / 2 - 1, -0.5); g.add(c); }
  const t = fallTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); f.position.set(0, h / 2, 0); g.add(f);
  g.add(put(box(w + 12, 0.4, 6, 0x4fae52), 0, h + 0.2, -2)); const top = new THREE.Mesh(new THREE.PlaneGeometry(w, 6), basic(0x5fb0f0)); top.rotation.x = -Math.PI / 2; top.position.set(0, h + 0.45, -2); g.add(top);
  const foam = []; reseed(4); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rnd() * 0.7, 10, 6), basic(0xf2fbff)); s.position.set((rnd() - 0.5) * w, 0.2, 0.6 + rnd()); g.add(s); foam.push(s); }
  g.userData.update = (tt) => { t.offset.y = tt * 1.6; foam.forEach((s, i) => { const k = 1 + 0.25 * Math.sin(tt * 9 + i * 1.7); s.scale.set(k, k, k); }); }; return g; }
function banheira(o = {}) { const g = new THREE.Group(); const tub = cyl(1.1, 0.95, 0.9, 0xf6f4ee, 28); tub.scale.z = 0.55; tub.position.y = 0.6; g.add(tub); const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), new THREE.MeshBasicMaterial({ map: spiralTex() })); water.rotation.x = -Math.PI / 2; water.scale.y = 0.5; water.position.y = 1.0; g.add(water);
  for (const x of [-0.8, 0.8]) g.add(put(sph(0.12, 0xe0b048, 10, 0.006), x, 0.12, 0.3)); g.add(put(cyl(0.05, 0.05, 0.5, 0xc8ccd8, 8, 0.004), 1.0, 1.25, 0));
  g.userData.update = (t, p) => { water.rotation.z = t * 3; water.position.y = 1.0 - sm(0, p.drainDur || 2.2, t) * (p.drain ? 0.32 : 0); }; return g; }
function cifrao(o = {}) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ map: tex(256, 140, (c, w, h) => { c.fillStyle = '#4fb060'; c.fillRect(0, 0, w, h); c.strokeStyle = '#231a38'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#eaffdc'; c.font = '900 90px "Archivo Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', w / 2, h / 2 + 4); }), side: THREE.DoubleSide })); g.add(m); g.userData.update = (t, p) => { m.rotation.y = t * (p.flip ?? 4) + (p.ph || 0); }; return g; }
// mina de sal: salão branco enorme com pilares
function minaSal(sp = {}) { const g = new THREE.Group(), saltM = new THREE.MeshLambertMaterial({ map: tex(256, 256, (c, w, h) => { c.fillStyle = '#e8e4ea'; c.fillRect(0, 0, w, h); reseed(3); for (let i = 0; i < 300; i++) { c.fillStyle = rnd() > 0.5 ? 'rgba(170,165,190,0.35)' : 'rgba(255,255,255,0.7)'; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 3); } }) });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0xcfcad8 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x8a86a0 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = sp.h || 24; g.add(ceil);
  for (let x = -24; x <= 24; x += 12) for (let z = -36; z <= 0; z += 12) { if (Math.abs(x) < 4 && z > -6) continue; const p = new THREE.Mesh(new THREE.BoxGeometry(6, sp.h || 24, 6), saltM); ink(p, 0.02); p.position.set(x + (z / 12 % 2 ? 6 : 0), (sp.h || 24) / 2, z); g.add(p); }
  for (let i = 0; i < 6; i++) { g.add(put(new THREE.PointLight(0xfff0d0, 30, 30, 1.4), -10 + i * 4, 10, -6 - i * 4)); }
  return { g, bg: 0x2a2838, light: { amb: 0xe8e0ff, ambI: 0.9, key: 0xfff0d8, keyI: 0.7, pos: [3, 10, 6] } }; }
// leito seco do lago (cratera lamacenta) para o "nada disso é desenho"
function leito(sp = {}) { const sc = REGISTRY.scenes.lago({ ...sp }); const mud = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshLambertMaterial({ color: 0x7a5a3e })); mud.rotation.x = -Math.PI / 2; mud.position.set(0, 0.03, -20); sc.g.add(mud); return sc; }

export const EXTRA = { props: { pizza, redemoinho, plataforma, barcaca, rebocador, barco, ilha, garca, cachoeira, banheira, cifrao }, scenes: { minaSal, leito } };

// ======================= tempos =======================
const S = (s) => Math.round(s * 30), Y = '#ffd23c', WB = '#bfe2ff';
const norm = (w) => w.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
// quadro em que a palavra `w` começa (primeira ocorrência a partir do quadro `from`)
const WF = (w, from = 0) => { const n = norm(w); const x = WORDS.find((q) => norm(q.w) === n && q.s * 30 >= from - 1); return x ? Math.round(x.s * 30) : from; };
const CUT = { gancho: 0, engole: 97, ilha: 128, pacato: 223, fundura: 266, pesca: 344, garca: 377, embaixo: 451, salao: 534, quinta: 613, fura: 658, broca: 725, trava: 788, puxam: 842, puxa2: 937,
  furou: 1048, ralo: 1145, sorte: 1211, azar: 1331, sal: 1419, cresce: 1477, engPlat: 1561, reboc: 1630, barcacas: 1695, arvores: 1771, mineiros: 1861, corredor: 1930, vivos: 2003, pergunta: 2044,
  canal: 2118, cachoeira: 2226, banheira: 2325, troca: 2391, desenho: 2494, local: 2565, data: 2627, rolha: 2723, nove: 2755, fundo: 2858, salgado: 2965, dinheiro: 3010, culpa: 3110, fecho: 3203, loop: 3296 };
const K = Object.keys(CUT), A = (k) => CUT[k], B = (k) => (K.indexOf(k) + 1 < K.length ? CUT[K[K.indexOf(k) + 1]] - 1 : TOTAL - 1);
const at = (k, w, from) => Math.max(0, (WF(w, from ?? A(k)) - A(k)) / 30 - 0.05); // segundo da palavra dentro do plano (reação 1–2 q antes)

// elenco
const ZE = { tie: true, hair: 'tuft' };
const ze = (pos, anim, p, extra = {}) => ({ type: 'bean', opts: ZE, pos, anim, p, ...extra });
const PEAO = (i) => ({ outfit: i % 2 ? 'yellow' : 'blue', hat: 'helmet', hatColor: i % 2 ? '#f0c030' : '#ffffff', hair: i % 3 ? 'short' : 'none' });
const MINER = (i) => ({ outfit: i % 2 ? 'grey' : 'blue', hat: 'miner', beard: i % 3 === 0, hair: 'short' });
const PESC = { outfit: 'green', hat: 'cap', hatColor: '#d6252e', beard: true, hold: { R: 'stick' } };
const TERNO = (c) => ({ outfit: 'black', tie: true, hair: 'short', hairColor: c });

// ======================= diagramas (planta azul) =======================
const INKB = '#141a48';
const txt = (g, api, t, x, y, size, col = '#fff') => { g.font = `${size}px ${api.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = INKB; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
const arrow = (g, x0, y0, x1, y1, col, w = 16) => { const an = Math.atan2(y1 - y0, x1 - x0); for (const [c, lw] of [[INKB, w * 1.9], [col, w]]) { g.strokeStyle = c; g.fillStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); const h = w * 2.4 + (lw - w) * 0.5; g.beginPath(); g.moveTo(x1 + Math.cos(an) * h, y1 + Math.sin(an) * h); g.lineTo(x1 + Math.cos(an + 2.3) * h, y1 + Math.sin(an + 2.3) * h); g.lineTo(x1 + Math.cos(an - 2.3) * h, y1 + Math.sin(an - 2.3) * h); g.closePath(); g.fill(); } };
const wave = (g, W, y0, t, amp = 7) => { g.beginPath(); g.moveTo(0, y0); for (let x = 0; x <= W; x += 20) g.lineTo(x, y0 + Math.sin(x * 0.013 + t * 3) * amp); };
// corte do terreno: água (y0..y1), terra/sal embaixo; a mina = retângulos escuros
const section = (g, api, { lakeTop, lakeBot, waterK = 1, mineY = 0.66, hole = 0, drill = -1, flow = 0 }) => { const { W, H, t } = api;
  g.fillStyle = 'rgba(150,110,70,0.55)'; g.fillRect(0, lakeBot * H, W, H); // terra
  g.fillStyle = 'rgba(240,236,250,0.85)'; g.beginPath(); g.ellipse(W * 0.5, H * 0.95, W * 0.55, H * 0.42, 0, Math.PI, 0); g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); // domo de sal
  txt(g, api, 'SAL', W * 0.2, H * 0.86, 64, '#ffffff');
  for (const [x, w] of [[0.24, 0.16], [0.44, 0.2], [0.68, 0.14]]) { g.fillStyle = '#1a1e3a'; g.fillRect(W * x, mineY * H, W * w, H * 0.05); g.strokeStyle = '#eaf7ff'; g.lineWidth = 5; g.strokeRect(W * x, mineY * H, W * w, H * 0.05); }
  txt(g, api, 'MINA', W * 0.54, (mineY + 0.1) * H, 60, Y);
  const top = api.lerp(lakeBot, lakeTop, waterK) * H; g.fillStyle = 'rgba(120,190,255,0.55)'; wave(g, W, top, t); g.lineTo(W, lakeBot * H); g.lineTo(0, lakeBot * H); g.closePath(); g.fill(); wave(g, W, top, t); g.lineWidth = 9; g.strokeStyle = '#eaf7ff'; g.stroke();
  if (drill >= 0) { const yb = api.lerp(top - 140, mineY * H, drill); g.strokeStyle = '#d6dbe8'; g.lineWidth = 16; g.beginPath(); g.moveTo(W * 0.52, top - 160); g.lineTo(W * 0.52, yb); g.stroke(); g.fillStyle = '#ffd23c'; g.beginPath(); g.moveTo(W * 0.52 - 22, yb - 20); g.lineTo(W * 0.52 + 22, yb - 20); g.lineTo(W * 0.52, yb + 26); g.closePath(); g.fill(); }
  if (hole > 0) { g.fillStyle = 'rgba(120,190,255,0.8)'; const hw = 18 + hole * 120; g.beginPath(); g.moveTo(W * 0.52 - hw, lakeBot * H); g.lineTo(W * 0.52 + hw, lakeBot * H); g.lineTo(W * 0.52 + hw * 0.6, mineY * H); g.lineTo(W * 0.52 - hw * 0.6, mineY * H); g.closePath(); g.fill(); }
  if (flow > 0) for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i / 3) % 1; g.globalAlpha = Math.sin(Math.PI * k) * flow; arrow(g, W * (0.47 + i * 0.05), lakeBot * H - 40 + k * 160, W * (0.47 + i * 0.05), lakeBot * H + 40 + k * 160, WB, 12); } g.globalAlpha = 1; };
const pFundura = (g, api) => { const { W, H, u } = api; section(g, api, { lakeTop: 0.4, lakeBot: 0.46 }); const k = api.ease.out(api.clamp(u * 2.5));
  g.strokeStyle = Y; g.lineWidth = 8; g.beginPath(); g.moveTo(W * 0.82, H * 0.4); g.lineTo(W * 0.82, api.lerp(0.4, 0.46, k) * H); g.stroke(); for (const y of [0.4, 0.46]) { g.beginPath(); g.moveTo(W * 0.78, y * H); g.lineTo(W * 0.86, y * H); g.stroke(); } };
const pFurou = (g, api) => { const { u } = api; const d = api.ease.inOut(api.clamp(u / 0.55)); section(g, api, { lakeTop: 0.4, lakeBot: 0.46, drill: d, hole: u > 0.6 ? 0.08 : 0, flow: u > 0.62 ? 1 : 0 }); };
const pRalo = (g, api) => { const { W, H, t, u } = api; section(g, api, { lakeTop: 0.4, lakeBot: 0.46, hole: 0.12, flow: 1, waterK: 1 - u * 0.2 });
  g.save(); g.translate(W * 0.52, H * 0.4); g.scale(1, 0.32); g.strokeStyle = '#ffffff'; g.lineWidth = 10; for (let k = 0; k < 3; k++) { g.beginPath(); for (let i = 0; i < 60; i++) { const a = t * 5 + k * 2.1 + i * 0.12, r = 220 * (1 - i / 60); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); } g.restore(); };
const pSal = (g, api) => { const { W, H, u, t } = api; section(g, api, { lakeTop: 0.4, lakeBot: 0.46, hole: 0.12 + api.ease.inOut(u) * 0.9, flow: 1, waterK: 1 - u * 0.45 });
  for (let i = 0; i < 10; i++) { const k = (t * 0.9 + i / 10) % 1, x = W * (0.52 + Math.sin(i * 2.3) * (0.05 + u * 0.12)); g.globalAlpha = 1 - k; g.fillStyle = '#ffffff'; g.fillRect(x, H * (0.5 + k * 0.12), 12, 12); } g.globalAlpha = 1; };
const pTroca = (g, api) => { const { W, H, u, f } = api; const k = api.ease.out(api.clamp(u * 2));
  g.fillStyle = 'rgba(120,190,255,0.55)'; g.strokeStyle = '#eaf7ff'; g.lineWidth = 10; g.beginPath(); g.roundRect(W * 0.12, H * 0.32, W * 0.76, H * 0.16, 60); g.fill(); g.stroke();
  g.fillStyle = '#1a1e3a'; g.beginPath(); g.arc(W * 0.5, H * 0.48, 34, 0, 7); g.fill(); g.stroke();
  txt(g, api, u < 0.45 ? 'BANHEIRA' : 'LAGO', W * 0.5, H * 0.27, 96, u < 0.45 ? '#ffffff' : Y); if (u > 0.62) { txt(g, api, 'RALO = MINA', W * 0.5, H * 0.58, 84, Y); arrow(g, W * 0.5, H * 0.53, W * 0.5, H * 0.5, Y, 12); } };
const pFundo = (g, api) => { const { W, H, u, t } = api; const d = api.lerp(0.06, 0.5, api.ease.inOut(api.clamp((u - 0.15) / 0.6)));
  g.fillStyle = 'rgba(150,110,70,0.55)'; g.fillRect(0, H * 0.34, W, H); g.fillStyle = u > 0.85 ? 'rgba(80,150,200,0.75)' : 'rgba(120,190,255,0.65)'; g.beginPath(); g.moveTo(W * 0.05, H * 0.34); g.bezierCurveTo(W * 0.2, H * (0.34 + d), W * 0.8, H * (0.34 + d), W * 0.95, H * 0.34); g.closePath(); g.fill(); g.lineWidth = 9; g.strokeStyle = '#eaf7ff'; g.stroke();
  g.strokeStyle = Y; g.lineWidth = 8; g.beginPath(); g.moveTo(W * 0.5, H * 0.34); g.lineTo(W * 0.5, H * (0.34 + d * 0.75)); g.stroke(); };

// ======================= HUD =======================
export const HUD = { captions: true, caption: { size: 78, max: 3, emph: /^(pizza|lago|ralo|mina|petróleo|trava|azar|redemoinho|onze|cinquenta|vivos|contrário|cachoeira|desenho|peigneur,?|louisiana,?|rolha|quatrocentos|salgado|milhões|erro|furinho)[.,]?$/i },
  titles: [
    { a: A('gancho') + 2, b: B('gancho'), text: 'UM FURO DE PIZZA', sub: 'ENGOLIU UM LAGO?', y: 0.085, size: 92, subSize: 92 },
    { a: A('local') + 2, b: B('local'), text: 'LAGO PEIGNEUR', sub: 'LOUISIANA · ESTADOS UNIDOS', y: 0.1, size: 104, subSize: 46 },
  ],
  boxes: [
    { a: A('pacato') + 8, b: B('pacato'), x: 0.5, y: 0.1, lines: [{ t: 'UM LAGO PACATO', s: 52, c: Y }, { t: 'NADA PODE DAR ERRADO', s: 30 }] },
    { a: A('salao') + 10, b: B('salao'), x: 0.5, y: 0.1, lines: [{ t: 'MINA DE SAL', s: 56, c: Y }, { t: 'SALÕES ALTOS COMO PRÉDIOS', s: 30 }] },
    { a: A('fura') + 30, b: B('broca'), x: 0.5, y: 0.1, lines: [{ t: 'BROCA', s: 46 }, { t: '36 CM', s: 70, c: Y }, { t: '(UMA PIZZA)', s: 30 }] },
    { a: A('furou') + 8, b: B('furou'), x: 0.5, y: 0.1, lines: [{ t: 'BEM NO TETO', s: 52, c: Y }, { t: 'DA MINA', s: 40 }] },
    { a: A('troca') + 6, b: B('troca'), x: 0.5, y: 0.08, lines: [{ t: 'MESMA FÍSICA', s: 46, c: Y }] },
    { a: A('culpa') + 12, b: B('culpa'), x: 0.5, y: 0.1, lines: [{ t: 'CULPADO:', s: 50 }, { t: '???', s: 80, c: Y }] },
  ],
  labels: [
    { a: A('garca') + 14, b: B('garca'), x: 0.74, y: 0.3, lines: ['NUMA PERNA SÓ'], size: 48, target: { prop: 0, name: 'head' } },
    { a: A('salao') + 30, b: B('salao'), x: 0.25, y: 0.62, lines: ['MINEIROS'], size: 46, target: { actor: 0, name: 'head' } },
  ],
  counters: [{ a: A('engPlat'), b: B('arvores'), n: 4, steps: [A('engPlat') + 2, A('reboc') + 2, A('barcacas') + 2, A('arvores') + 2], y: 0.065 }],
  numbers: [
    { a: A('fundura') + 6, b: B('fundura'), from: 0, to: 3, frames: 26, curve: 'out', label: 'METROS DE FUNDURA', y: 0.14, size: 200 },
    { a: A('barcacas') + 4, b: B('barcacas'), from: 0, to: 11, frames: 34, curve: 'out', label: 'BARCAÇAS', y: 0.14, size: 200, endColor: '#ff5a4a' },
    { a: A('mineiros') + 30, b: B('mineiros'), from: 0, to: 55, frames: 34, curve: 'out', label: 'MINEIROS LÁ EMBAIXO', y: 0.14, size: 190 },
    { a: A('cachoeira') + 14, b: B('cachoeira'), from: 0, to: 50, frames: 40, curve: 'out', label: 'METROS DE QUEDA', prefix: '~', y: 0.13, size: 200 },
    { a: A('nove') + 6, b: B('nove'), from: 0, to: 9, frames: 30, curve: 'out', label: 'BARCAÇAS VOLTARAM', y: 0.13, size: 200 },
    { a: A('fundo') + 6, b: B('fundo'), from: 3, to: 400, frames: 70, curve: 'inOut', label: 'METROS DE FUNDURA', y: 0.13, size: 200, endColor: '#ff5a4a' },
    { a: A('dinheiro') + 30, b: B('dinheiro'), from: 0, to: 32, frames: 46, curve: 'out', prefix: 'US$ ', label: 'MILHÕES NUM ACORDO', y: 0.13, size: 170 },
  ],
  stamps: [
    { a: A('trava') + 4, b: B('trava'), text: 'TRAVOU', y: 0.18, size: 150, rot: -8 },
    { a: A('azar') + 4, b: B('azar'), text: 'POR AZAR...', y: 0.16, size: 120, bg: '#1a1e3a', rot: -5 },
    { a: A('sorte') + 2, b: B('sorte'), text: 'POR SORTE', y: 0.16, size: 120, bg: '#1f8a4a', rot: 5 },
    { a: A('vivos') + 4, b: B('vivos'), text: '55 DE 55 VIVOS', y: 0.17, size: 110, bg: '#1f8a4a', rot: -4 },
    { a: A('canal') + 40, b: B('canal'), text: 'CONTRA-MÃO', y: 0.16, size: 120, rot: 6 },
    { a: A('desenho') + 8, b: B('desenho'), text: 'É REAL', y: 0.2, size: 210, rot: -8 },
    { a: A('data') + 2, b: B('data'), text: '20/11/1980', y: 0.24, size: 170, bg: '#1a1e3a', rot: -5 },
    { a: A('salgado') + 6, b: B('salgado'), text: 'E SALGADO', y: 0.12, size: 140, bg: '#2a5ab8', rot: 5 },
  ],
  cards: [{ a: A('ralo'), b: B('ralo') - 26, bg: '#0b1030', y: 0.42, lines: [{ t: 'E O LAGO', s: 76 }, { t: 'ACHOU O RALO', s: 104, rule: true, c: Y }] }],
};

// ======================= planos =======================
const LAGO = 'lago', WATER = { type: 'lago', shore: false };
const shot = (id, o) => ({ id, a: A(id), b: B(id), ...o });
const C0 = { pos: [0.6, 1.55, 14.4], look: [0, 1.25, 10.5], fov: 44 }; // câmera do gancho (o loop termina nela)
const WHIRL = (r, extra = {}) => ({ type: 'redemoinho', opts: { r }, pos: [0, 0.01, -2], p: { spinRate: 2.6 }, ...extra });

export const SHOTS = [
  // 1 · gancho: Zé em close, pizza flutuando, redemoinho atrás
  shot('gancho', { scene: LAGO, bgBlur: 3, captionY: 0.8,
    actors: [ze([0, 0, 10.5], 'shrug', { eyes: 'shock', mouth: 'open', brow: -0.5, sweat: true, look: [0.6, 0.1] }, { enter: 'pop', deform: [{ at: 0.05, type: 'stretch' }], seq: [{ at: 1.5, anim: 'point', p: { eyes: 'big', mouth: 'o', brow: 0.4, turn: 0.5 } }] })],
    props: [{ type: 'pizza', pos: [0.48, 1.92, 11.3], scale: 0.42, rotX: 70, bob: 0.06, enter: 'pop', enterAt: 0.4, spin: 40 }, WHIRL(6, { pos: [2, 0.01, -6] })],
    vfx: [{ type: 'emote', at: 0.6, text: '?', anchor: { actor: 0, name: 'head', off: [0.5, -0.1] }, dur: 1.0 }, { type: 'glint', at: 0.55, anchor: { prop: 0 }, size: 0.8 }],
    cam: { from: C0, to: { pos: [0.5, 1.5, 13.6], look: [0.1, 1.3, 10.5], fov: 44 }, ease: 'out', punch: { at: 1.5, scale: 1.18, hold: 0.25, release: 8 } } }),
  // 2 · redemoinho engole barco
  shot('engole', { scene: WATER, transition: 'flash', props: [WHIRL(5), { type: 'barco', pos: [3.2, 0, -1.5], path: [{ at: 0.9, pos: [0.4, -0.6, -2], ease: 'in' }], spin: 260 }],
    vfx: [{ type: 'splash', at: 0.85, anchor: [0, 0, -2], size: 2.2, frames: 26 }],
    cam: { from: { pos: [0, 7, 7], look: [0, 0, -2], fov: 50 }, to: { pos: [0.4, 6.2, 5.6], look: [0, 0, -2], fov: 48 }, ease: 'linear', impacts: [{ at: 0.9, amp: 0.05 }] } }),
  // 3 · árvores e um pedaço de ilha "de sobremesa"
  shot('ilha', { scene: WATER, props: [WHIRL(6), { type: 'ilha', opts: { s: 1 }, pos: [4.5, 0, -3], path: [{ at: 1.6, pos: [3.2, 0, -2.5], ease: 'inOut' }, { at: 2.9, pos: [0.5, -2.5, -2], ease: 'in' }], spin: 30 }, { type: 'tree', pos: [-3.5, 0, -1], path: [{ at: 1.0, pos: [-0.5, -1.5, -2], ease: 'in' }], rotZ: 20 }],
    vfx: [{ type: 'splash', at: 1.0, anchor: [0, 0, -2], size: 1.6 }, { type: 'splash', at: 2.8, anchor: [0, 0, -2], size: 2.4, frames: 28 }],
    cam: { from: { pos: [-1, 4.2, 9], look: [0.8, 0.2, -2], fov: 50 }, orbit: { deg: 25, around: [0, 0, -2] }, impacts: [{ at: 2.8, amp: 0.06 }] } }),
  // 4 · lago pacato (geral)
  shot('pacato', { scene: LAGO, transition: 'whip', whipDir: 'left', props: [{ type: 'ilha', opts: { s: 1.6 }, pos: [-9, 0, -22] }, { type: 'barcaca', pos: [6, 0, -14], move: [3, 0, -14], ease: 'linear' }],
    cam: { from: { pos: [0, 3.2, 17], look: [0, 1.2, -10], fov: 52 }, to: { pos: [0, 2.6, 14.5], look: [-1, 1.2, -10], fov: 50 }, ease: 'out' } }),
  // 5 · 3 metros de fundura (corte do terreno)
  shot('fundura', { scene: 'blueprint', transition: 'zoomIn', paint: pFundura, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // 6 · gente pescando
  shot('pesca', { scene: LAGO, transition: 'whip', whipDir: 'right', actors: [{ type: 'bean', opts: PESC, pos: [-0.3, 0.35, 5], anim: 'hold', p: { eyes: 'lids', mouth: 'smile', turn: 0.5 }, waterline: 0.3, shadow: false, seq: [{ at: 0.8, anim: 'hold', p: { eyes: 'happy', mouth: 'grin', turn: 0.5 } }] }],
    props: [{ type: 'barco', opts: { color: 0x3f8ae8, stripe: 0xffffff }, pos: [0, 0, 5], bob: 0.04, front: true }],
    vfx: [{ type: 'ripple', at: 0.2, anchor: [1.6, 0, 5.4], size: 0.8, repeat: 0.6 }],
    cam: { from: { pos: [0.4, 1.5, 9.8], look: [0.2, 0.9, 5], fov: 42 }, slowPush: true, handheld: true } }),
  // 7 · garça numa perna só
  shot('garca', { scene: LAGO, bgBlur: 3, props: [{ type: 'garca', pos: [0, 0, 6], scale: 1.2, deform: [{ at: 0.6, type: 'jelly', amp: 0.15 }] }],
    vfx: [{ type: 'ripple', at: 0, anchor: [0, 0, 6], size: 0.9 }],
    cam: { from: { pos: [1.5, 1.6, 10], look: [0.3, 1.4, 6], fov: 40 }, to: { pos: [1.0, 1.7, 8.9], look: [0.4, 1.6, 6], fov: 40 }, zoom: [{ at: 1.2, to: 1.25, frames: 8 }] } }),
  // 8 · "embaixo dele": câmera mergulha
  shot('embaixo', { scene: LAGO, transition: 'whip', whipDir: 'down', out: 'zoomIn', props: [{ type: 'ilha', opts: { s: 1.4 }, pos: [-5, 0, -8] }, { type: 'seta', pos: [0, 0.4, -3], rotZ: -90, scale: 2.2, enter: 'pop', enterAt: 0.1, bob: 0.15 }],
    cam: { keys: [{ at: 0, pos: [0, 6, 12], look: [0, 0, -4], fov: 50 }, { at: 1.2, pos: [0, 2.4, 2], look: [0, -3, -8], fov: 56, ease: 'in' }], smooth: true } }),
  // 9 · salão da mina de sal (escala: prédio)
  shot('salao', { scene: 'minaSal', transition: 'zoomIn', key: 0.4, actors: [{ type: 'bean', opts: MINER(0), pos: [-1.6, 0, 2], anim: 'walk', p: { eyes: 'dot', mouth: 'smile' }, move: [0.6, 0, 2], ease: 'linear' }, { type: 'bean', opts: MINER(1), pos: [1.8, 0, 0], anim: 'hammer', p: { eyes: 'squint', mouth: 'flat' }, rotY: -60 }],
    props: [{ type: 'vagonete', pos: [3, 0, -2], rotY: 20 }],
    cam: { from: { pos: [0, 1.2, 9], look: [0, 6, -12], fov: 58 }, to: { pos: [0.5, 1.0, 7.5], look: [0, 9, -14], fov: 60 }, ease: 'inOut' } }),
  // 10 · plataforma no lago
  shot('quinta', { scene: LAGO, transition: 'whip', whipDir: 'up', props: [{ type: 'plataforma', pos: [0, 0, -4], enter: 'drop', enterAt: 0.05 }],
    vfx: [{ type: 'splash', at: 0.35, anchor: [0, 0, -2.6], size: 2.4, frames: 24 }],
    cam: { from: { pos: [5, 3.0, 11], look: [0, 3, -4], fov: 46 }, to: { pos: [4, 2.6, 9.5], look: [0, 3.2, -4], fov: 46 }, impacts: [{ at: 0.4, amp: 0.06 }] } }),
  // 11 · começa a furar (atrás de petróleo)
  shot('fura', { scene: WATER, actors: [{ type: 'bean', opts: PEAO(0), pos: [-0.9, 0.7, -2.6], anim: 'point', p: { eyes: 'happy', mouth: 'grin', turn: 0.6 } }, { type: 'bean', opts: PEAO(1), pos: [1.0, 0.7, -2.6], anim: 'cheer', p: { eyes: 'happy', mouth: 'open' } }],
    props: [{ type: 'plataforma', pos: [0, 0, -4], p: { drill: true } }],
    vfx: [{ type: 'sparks', at: 0.3, repeat: 0.5, anchor: { prop: 0, name: 'pipe' }, size: 0.8 }, { type: 'ripple', at: 0.2, repeat: 0.7, anchor: [0, 0, -4] }],
    cam: { from: { pos: [0, 1.5, 3.4], look: [0, 1.6, -4], fov: 46 }, orbit: { deg: -18, around: [0, 1, -4] } } }),
  // 12 · a broca (pizza) vai descendo — corte com a broca embaixo d'água
  shot('broca', { scene: 'blueprint', transition: 'zoomIn', paint: (g, api) => section(g, api, { lakeTop: 0.4, lakeBot: 0.46, drill: api.u * 0.6 }), cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // 13 · a broca trava
  shot('trava', { scene: WATER, transition: 'flash', hitstop: [{ at: 0.1, frames: 3 }], actors: [{ type: 'bean', opts: PEAO(0), pos: [0.8, 0.7, -2.4], anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: -0.5 }, deform: [{ at: 0.08, type: 'stretch' }] }],
    props: [{ type: 'plataforma', pos: [0, 0, -4], p: { drill: true, stuck: 0.1, wobble: 1.2, tiltAt: 0.1, tilt: 1, tiltDur: 0.2 } }],
    vfx: [{ type: 'impact', at: 0.1, anchor: { prop: 0, name: 'pipe' }, size: 1.2 }, { type: 'emote', at: 0.2, text: '!', anchor: { actor: 0, name: 'head' }, dur: 1.0 }],
    cam: { from: { pos: [0.6, 1.4, 1.6], look: [0.2, 1.2, -4], fov: 42 }, impacts: [{ at: 0.1, amp: 0.08 }], punch: { at: 0.1, scale: 1.3, hold: 0.5, release: 10 } } }),
  // 14 · sete homens puxam
  shot('puxam', { scene: WATER, actors: [0, 1, 2].map((i) => ({ type: 'bean', opts: PEAO(i), pos: [-1.6 + i * 0.75, 0.7, -2.2 + i * 0.05], anim: 'hold', p: { eyes: 'squint', mouth: 'grin', brow: 0.9, sweat: true, anger: i === 1, turn: 0.7 }, deform: [{ at: 0.3 + i * 0.05, type: 'stretch', amp: 0.15 }] })),
    props: [{ type: 'plataforma', pos: [0.4, 0, -4], p: { tilt0: 2 } }, { type: 'cylinder', opts: { r: 0.03, h: 2.6, color: 0xd8c8a0 }, pos: [-0.6, 1.35, -2.15], rotZ: 90 }],
    vfx: [{ type: 'emote', at: 1.1, text: '...', color: '#ffffff', anchor: { actor: 1, name: 'head' }, dur: 0.6 }],
    cam: { from: { pos: [-0.4, 1.4, 2.6], look: [-0.4, 1.3, -2.2], fov: 44 }, slowPush: true, shake: 0.008 } }),
  // 15 · puxam de novo: a plataforma tomba
  shot('puxa2', { scene: WATER, transition: 'land', actors: [0, 1, 2].map((i) => ({ type: 'bean', opts: PEAO(i), pos: [-2.4 + i * 0.75, 0.7, -2.0], anim: 'hold', p: { eyes: 'squint', mouth: 'grin', brow: 0.9, sweat: true, turn: 0.7 }, seq: [{ at: at('puxa2', 'tombar') - 0.3, anim: 'panic', p: { eyes: 'shock', mouth: 'scream', brow: -0.6 } }] })),
    props: [{ type: 'plataforma', pos: [0.4, 0, -4], p: { tiltAt: at('puxa2', 'plataforma'), tilt: 16, tiltDur: 1.3, wobble: 0.6 } }],
    vfx: [{ type: 'splash', at: at('puxa2', 'tombar') + 0.3, anchor: [2.4, 0, -4], size: 2.0 }, { type: 'shock', at: at('puxa2', 'tombar') - 0.2, anchor: { actor: 1, name: 'face' }, dur: 0.8 }],
    cam: { from: { pos: [-1, 2.2, 6], look: [-0.2, 2.0, -3], fov: 48 }, to: { pos: [-0.6, 2.4, 5.2], look: [0.3, 2.0, -3], fov: 50 }, roll: 0, rollTo: 5, impacts: [{ at: at('puxa2', 'tombar') + 0.3, amp: 0.06 }] } }),
  // 16 · a broca furou o teto da mina (diagrama)
  shot('furou', { scene: 'blueprint', transition: 'zoomIn', paint: pFurou, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true, impacts: [{ at: 1.4, amp: 0.04 }] } }),
  // 17 · o lago achou o ralo (cartão sobre o ralo girando)
  shot('ralo', { scene: 'blueprint', paint: pRalo, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // 18 · por sorte: fogem de barco
  shot('sorte', { scene: WATER, transition: 'whip', whipDir: 'right', speed: { dir: 'left', alpha: 0.35 },
    actors: [0, 1, 2].map((i) => ({ type: 'bean', opts: PEAO(i), pos: [-2.4 + i * 0.6, 0.25, 2], move: [1.6 + i * 0.6, 0.25, 2], ease: 'linear', anim: 'panic', p: { eyes: 'shock', mouth: 'scream', sweat: true, turn: 0.75 }, waterline: 0.2, shadow: false })),
    props: [{ type: 'barco', opts: { motor: true, color: 0xf0c030 }, pos: [-1.8, 0, 2], move: [2.2, 0, 2], ease: 'linear', front: true, bob: 0.05 }],
    vfx: [{ type: 'splash', at: 0.05, repeat: 0.25, anchor: { prop: 0 }, size: 0.8, frames: 14 }],
    cam: { follow: { actor: 1, y: 0.9, truck: 1 }, from: { pos: [-1.2, 1.3, 7], look: [-1.2, 0.8, 2], fov: 44 }, shake: 0.012 } }),
  // 19 · por azar, o lago foi atrás
  shot('azar', { scene: WATER, transition: 'flash', actors: [{ type: 'bean', opts: PEAO(1), pos: [1.4, 0.25, 3], anim: 'panic', p: { eyes: 'shock', mouth: 'scream', sweat: true, turn: -0.4 }, waterline: 0.2, shadow: false, move: [2.4, 0.25, 3.2], ease: 'linear' }],
    props: [{ type: 'barco', opts: { motor: true, color: 0xf0c030 }, pos: [1.6, 0, 3], move: [2.6, 0, 3.2], ease: 'linear', front: true }, WHIRL(4, { pos: [-2.5, 0.01, -1], move: [-0.8, 0.01, 0.4], ease: 'inOut', p: { spinRate: 4 } })],
    vfx: [{ type: 'emote', at: 0.6, text: '!!', anchor: { actor: 0, name: 'head' }, dur: 0.8 }],
    cam: { from: { pos: [3.4, 3.4, 8.5], look: [0, 0, 0.5], fov: 50 }, to: { pos: [3.2, 3.0, 7.8], look: [0.4, 0, 1], fov: 50 } } }),
  // 20 · sal derrete, furo cresce (diagrama)
  shot('sal', { scene: 'blueprint', transition: 'whip', whipDir: 'down', paint: pSal, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // 21 · vira redemoinho (vista de cima, crescendo)
  shot('cresce', { scene: WATER, transition: 'zoomOut', props: [WHIRL(3, { pos: [0, 0.01, 0], p: { spinRate: 3, growTo: 2.4, growDur: 2.2 } })], vfx: [{ type: 'ripple', at: 0.2, repeat: 0.5, anchor: [0, 0, 0], size: 3 }],
    cam: { from: { pos: [0, 12, 2.5], look: [0, 0, 0], fov: 50 }, to: { pos: [0, 16, 3], look: [0, 0, 0], fov: 54 }, roll: 0, rollTo: 20 } }),
  // 22 · engole a plataforma
  shot('engPlat', { scene: WATER, transition: 'land', props: [WHIRL(7, { pos: [0, 0.01, -3] }), { type: 'plataforma', pos: [0.5, 0, -3], p: { tilt0: 16, sinkAt: 0.1, sinkDur: 1.3 } }],
    vfx: [{ type: 'splash', at: 0.9, anchor: [0, 0, -3], size: 3, frames: 30 }],
    cam: { from: { pos: [3, 4, 9], look: [0, 1.5, -3], fov: 50 }, to: { pos: [2.4, 3.2, 8], look: [0, 0.5, -3], fov: 50 }, impacts: [{ at: 0.9, amp: 0.07 }] } }),
  // 23 · depois um rebocador
  shot('reboc', { scene: WATER, props: [WHIRL(7, { pos: [0, 0.01, -3] }), { type: 'rebocador', pos: [5, 0, -1], path: [{ at: 0.7, pos: [2, 0, -2], ease: 'linear' }, { at: 1.2, pos: [0, -2.5, -3], ease: 'in' }], spin: 200 }],
    vfx: [{ type: 'splash', at: 1.1, anchor: [0, 0, -3], size: 2.4 }],
    cam: { from: { pos: [-2.6, 3.2, 8], look: [0.6, 0.6, -2.4], fov: 48 }, to: { pos: [-2.0, 3.0, 7.2], look: [0.4, 0.4, -2.6], fov: 48 }, impacts: [{ at: 1.1, amp: 0.05 }] } }),
  // 24 · depois onze barcaças (fila entrando)
  shot('barcacas', { scene: WATER, transition: 'whip', whipDir: 'left', props: [WHIRL(8, { pos: [0, 0.01, -6] }), ...[0, 1, 2, 3].map((i) => ({ type: 'barcaca', pos: [7 + i * 5.5, 0, -2 - i * 0.4], path: [{ at: 0.6 + i * 0.4, pos: [1.5 + i * 0.5, 0, -4], ease: 'linear' }, { at: 1.1 + i * 0.4, pos: [0, -3, -6], ease: 'in' }], rotY: -10, spin: 90, p: { ph: i } }))],
    vfx: [0, 1, 2, 3].map((i) => ({ type: 'splash', at: 1.05 + i * 0.4, anchor: [0, 0, -6], size: 2 })),
    cam: { from: { pos: [2, 5.4, 9], look: [1.5, 0, -4], fov: 52 }, slowPush: true } }),
  // 25 · árvores, estacionamento e boa parte da ilha
  shot('arvores', { scene: WATER, props: [WHIRL(8, { pos: [0, 0.01, -5] }), { type: 'ilha', opts: { s: 1.3 }, pos: [-6, 0, -6], path: [{ at: 1.4, pos: [-1.5, -3, -5], ease: 'in' }], spin: -40 }, { type: 'carro', pos: [5, 0, -3], path: [{ at: 0.9, pos: [0.5, -2, -5], ease: 'in' }], spin: 300, opts: { color: 0x3f8ae8 } }, { type: 'pine', pos: [-3, 0, -1], path: [{ at: 0.6, pos: [-0.4, -2, -5], ease: 'in' }], rotZ: -30 }],
    vfx: [{ type: 'splash', at: 0.6, anchor: [0, 0, -5], size: 1.8 }, { type: 'splash', at: 0.9, anchor: [0, 0, -5], size: 2 }, { type: 'splash', at: 1.4, anchor: [0, 0, -5], size: 3, frames: 30 }],
    cam: { from: { pos: [0, 7, 7], look: [0, 0, -4.5], fov: 54 }, orbit: { deg: 30, around: [0, 0, -5] }, impacts: [{ at: 1.4, amp: 0.06 }] } }),
  // 26 · lá embaixo: 55 mineiros no túnel
  shot('mineiros', { scene: { type: 'tunel', dust: true }, transition: 'zoomIn', actors: [0, 1, 2].map((i) => ({ type: 'bean', opts: MINER(i), pos: [-0.7 + i * 0.7, 0, -1.6 - i * 0.8], anim: i === 1 ? 'hammer' : 'stand', p: { eyes: 'dot', mouth: 'flat', turn: i ? 0 : 0.6 }, seq: [{ at: 1.6, anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: -0.5, turn: 0, look: [0, 0] } }] })),
    vfx: [{ type: 'emote', at: 1.7, text: '?', anchor: { actor: 1, name: 'head' }, dur: 0.6 }],
    cam: { from: { pos: [0, 1.4, 3.6], look: [0, 1.1, -2], fov: 46 }, to: { pos: [0, 1.3, 2.8], look: [0, 1.1, -2], fov: 46 }, punch: { at: 1.7, scale: 1.2, hold: 0.3, release: 8 } } }),
  // 27 · o rio descendo o corredor: eles correm
  shot('corredor', { scene: { type: 'tunel', dust: true }, transition: 'flash', actors: [0, 1, 2].map((i) => ({ type: 'bean', opts: MINER(i), pos: [-0.6 + i * 0.6, 0, -4 - i * 0.6], move: [-0.6 + i * 0.6, 0, 1.2 - i * 0.6], ease: 'linear', anim: 'run', p: { eyes: 'shock', mouth: 'scream', sweat: true, speed: 1.6 } })),
    props: [{ type: 'box', opts: { size: [3.1, 1.0, 10], color: 0x3f8ae8 }, pos: [0, 0.5, -16], move: [0, 0.5, -6.5], ease: 'linear' }],
    vfx: [{ type: 'splash', at: 0.1, repeat: 0.3, anchor: [0, 0.6, -1.6], size: 1.2 }],
    cam: { from: { pos: [0, 1.2, 4.6], look: [0, 1.0, -3], fov: 48 }, to: { pos: [0, 1.2, 6.4], look: [0, 1.0, -1], fov: 48 }, ease: 'linear', shake: 0.02 } }),
  // 28 · todos saem vivos
  shot('vivos', { scene: { type: 'bocal', time: 'day' }, transition: 'whip', whipDir: 'up', actors: [0, 1, 2, 3].map((i) => ({ type: 'bean', opts: MINER(i), pos: [-1.5 + i * 1.0, 0, 0.4 - (i % 2) * 0.4], anim: 'cheer', p: { eyes: 'happy', mouth: 'open' }, enter: 'pop', enterAt: 0.05 + i * 0.12 })),
    vfx: [{ type: 'confetti', at: 0.4, anchor: [0, 2.6, 0], size: 1.2 }],
    cam: { from: { pos: [0, 1.7, 9.6], look: [0, 1.1, 0], fov: 50 }, to: { pos: [0.3, 1.6, 8.6], look: [0, 1.1, 0], fov: 50 } } }),
  // 29 · e nenhum fica para perguntar
  shot('pergunta', { scene: { type: 'bocal', time: 'day' }, actors: [{ type: 'bean', opts: MINER(1), pos: [0, 0, 0.6], anim: 'stand', p: { eyes: 'lids', mouth: 'flat', turn: 0.6 }, seq: [{ at: 0.7, anim: 'stand', p: { eyes: 'shock', mouth: 'o', brow: -0.5, turn: 0.6 } }, { at: 1.5, anim: 'run', p: { eyes: 'shock', mouth: 'scream', speed: 1.7 } }], deform: [{ at: 0.7, type: 'stretch' }], path: [{ at: 1.55, pos: [0, 0, 0.6] }, { at: 2.4, pos: [6, 0, 0.6], ease: 'in' }] }],
    vfx: [{ type: 'emote', at: 0.7, text: '!', anchor: { actor: 0, name: 'head' }, dur: 0.7 }, { type: 'dust', at: 1.6, repeat: 0.2, anchor: { actor: 0, name: 'feet' }, size: 0.8 }],
    cam: { from: { pos: [0.6, 1.3, 4.4], look: [0, 1.15, 0.6], fov: 42 }, zoom: [{ at: 0.7, to: 1.25, frames: 6 }] } }),
  // 30 · o canal corre ao contrário
  shot('canal', { scene: LAGO, transition: 'whip', whipDir: 'right', props: [{ type: 'seta', pos: [3, 1.2, -6], move: [-3, 1.2, -6], ease: 'inOut', scale: 2, rotY: 180, enter: 'pop', enterAt: 1.2 }, { type: 'barcaca', pos: [4, 0, -9], move: [-6, 0, -9], ease: 'in' }],
    vfx: [{ type: 'ripple', at: 0.2, repeat: 0.4, anchor: [0, 0, -7], size: 2 }],
    cam: { from: { pos: [0, 5.5, 8], look: [0, 0, -8], fov: 52 }, orbit: { deg: -25, around: [0, 0, -8] } } }),
  // 31 · e virou uma cachoeira de uns 50 m
  shot('cachoeira', { scene: { type: 'lago', shore: false }, transition: 'zoomOut', props: [{ type: 'cachoeira', opts: { h: 14, w: 9 }, pos: [0, -12, -18] }],
    actors: [ze([0, 2.2, -16.4], 'stand', { eyes: 'shock', mouth: 'open', brow: -0.5 }, { scale: 0.8, seq: [{ at: 1.4, anim: 'facepalm', p: { eyes: 'closed', mouth: 'flat' } }], shadow: false })],
    vfx: [{ type: 'splash', at: 0.1, repeat: 0.5, anchor: [0, -12, -17.4], size: 3 }],
    cam: { keys: [{ at: 0, pos: [0, 3.5, -10], look: [0, 1.5, -18], fov: 50, ease: 'linear' }, { at: 2.0, pos: [0, -2, -2], look: [0, -4, -18], fov: 56, ease: 'out' }], smooth: true } }),
  // 32 · a banheira sem tampa
  shot('banheira', { scene: 'warm', transition: 'whip', whipDir: 'left', actors: [ze([0.1, 0.15, 0.1], 'shrug', { eyes: 'lids', mouth: 'smirk', brow: 0.4 }, { waterline: 0.95, shadow: false })],
    props: [{ type: 'banheira', pos: [0, 0, 0], p: { drain: true }, front: false }],
    vfx: [{ type: 'bubbles', at: 0.1, anchor: [0.6, 1.0, 0.3], size: 0.6 }],
    cam: { from: { pos: [0, 2.6, 4.6], look: [0, 0.9, 0], fov: 44 }, slowPush: true } }),
  // 33 · troca a banheira por um lago e o ralo por uma mina
  shot('troca', { scene: 'blueprint', transition: 'push', whipDir: 'left', paint: pTroca, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  // 34 · "e nada disso é desenho": Zé olha para a câmera
  shot('desenho', { scene: 'leito', transition: 'flash', bgBlur: 2, actors: [ze([0, 0, 10.5], 'stand', { eyes: 'line', mouth: 'flat', brow: 0, look: [0, 0] }, { seq: [{ at: 0.35, anim: 'cross', p: { eyes: 'lids', mouth: 'flat', brow: 0.4 } }], deform: [{ at: 0.3, type: 'squash' }] })],
    cam: { from: { pos: [0, 1.4, 13.6], look: [0, 1.25, 10.5], fov: 44 }, punch: { at: 0.3, scale: 1.3 }, impacts: [{ at: 0.3, amp: 0.05 }] } }),
  // 35 · Lago Peigneur, Louisiana (leito seco, aéreo)
  shot('local', { scene: 'leito', transition: 'zoomOut', props: [{ type: 'barcaca', pos: [-3, 0.1, -14], rotY: 30, rotZ: 12 }, { type: 'barcaca', pos: [4, 0.1, -20], rotY: -40, rotZ: -8 }],
    cam: { from: { pos: [0, 9, 4], look: [0, 0, -16], fov: 52 }, to: { pos: [0, 14, 8], look: [0, 0, -18], fov: 54 } } }),
  // 36 · 20 de novembro de 1980 (cartão)
  shot('data', { scene: 'card', transition: 'flash', cam: { from: { pos: [0, 0, 5], look: [0, 0, 0], fov: 40 }, static: true },
    paint: (g, api) => { const { W, H, u } = api; txt(g, api, 'QUINTA-FEIRA', W * 0.5, H * 0.4, 70, '#ffffff'); if (u > 0.4) txt(g, api, 'HISTÓRIA REAL', W * 0.5, H * 0.5, 80, Y); } }),
  // 37 · dias depois, as barcaças voltam como rolha
  shot('rolha', { scene: WATER, transition: 'dissolve', props: [WHIRL(6, { pos: [0, 0.01, -4], p: { spinRate: 0.6 } })],
    vfx: [{ type: 'ripple', at: 0.2, anchor: [0, 0, -4], size: 2 }],
    cam: { from: { pos: [0, 3, 6], look: [0, 0, -4], fov: 50 }, to: { pos: [0, 2.6, 5], look: [0, 0.2, -4], fov: 50 } } }),
  shot('nove', { scene: WATER, props: [0, 1, 2].map((i) => ({ type: 'barcaca', pos: [-4 + i * 4, -3, -4 - i], path: [{ at: 0.3 + i * 0.35, pos: [-4 + i * 4, -3, -4 - i] }, { at: 0.6 + i * 0.35, pos: [-4 + i * 4, 1.2, -4 - i], ease: 'out' }, { at: 0.9 + i * 0.35, pos: [-4 + i * 4, 0, -4 - i], ease: 'in', land: true }], stretch: true, rotY: 20 - i * 20, p: { ph: i } })),
    vfx: [0, 1, 2].map((i) => ({ type: 'splash', at: 0.55 + i * 0.35, anchor: [-4 + i * 4, 0, -4 - i], size: 1.8 })),
    cam: { from: { pos: [0, 2.4, 7], look: [0, 0.6, -5], fov: 52 }, impacts: [{ at: 0.6, amp: 0.03 }, { at: 0.95, amp: 0.03 }, { at: 1.3, amp: 0.03 }] } }),
  // 38 · 3 m → 400 m de fundura
  shot('fundo', { scene: 'blueprint', transition: 'zoomIn', paint: pFundo, cam: { from: { pos: [0, 1.2, 5.2], look: [0, 1.0, 0], fov: 40 }, static: true } }),
  shot('salgado', { scene: LAGO, transition: 'flash', bgBlur: 3, actors: [ze([0, 0, 10.5], 'hold', { eyes: 'dot', mouth: 'smile', brow: 0.3, hold: { R: 'cup' } }, { seq: [{ at: 0.25, anim: 'shiver', p: { eyes: 'x', mouth: 'wobble', brow: -0.6, tears: true, hold: { R: 'cup' } } }], deform: [{ at: 0.25, type: 'jelly' }] })],
    vfx: [{ type: 'shock', at: 0.25, anchor: { actor: 0, name: 'face' }, dur: 0.8, color: '#3f8ae8' }],
    cam: { from: { pos: [0.3, 1.45, 13.8], look: [0, 1.25, 10.5], fov: 44 }, punch: { at: 0.25, scale: 1.2 }, impacts: [{ at: 0.27, amp: 0.04 }] } }),
  // 39 · a turma do petróleo pagou 32 milhões
  shot('dinheiro', { scene: 'cool', transition: 'whip', whipDir: 'right', actors: [{ type: 'bean', opts: TERNO('#3a2a20'), pos: [0, 0, 0], anim: 'hold', p: { eyes: 'lids', mouth: 'frown', brow: -0.3, sweat: true, hold: { R: 'paper' } } }],
    props: [0, 1, 2, 3, 4].map((i) => ({ type: 'cifrao', pos: [-1.4 + i * 0.7, 3.6, 0.6], path: [{ at: 0.6 + i * 0.25, pos: [-1.4 + i * 0.7, 3.6, 0.6] }, { at: 1.6 + i * 0.25, pos: [-1.2 + i * 0.6, 0.3, 0.6], ease: 'in' }], p: { ph: i } })),
    cam: { from: { pos: [0, 1.4, 5.4], look: [0, 1.3, 0], fov: 46 }, to: { pos: [0, 1.3, 4.6], look: [0, 1.2, 0], fov: 46 } } }),
  // 40 · ninguém provou de quem foi o erro: dois engravatados apontando um para o outro
  shot('culpa', { scene: 'cool', bgBlur: 2, actors: [{ type: 'bean', opts: TERNO('#3a2a20'), pos: [-0.85, 0, 0], anim: 'point', p: { eyes: 'squint', mouth: 'open', brow: 0.8, anger: true, turn: 0.6 }, talk: true }, { type: 'bean', opts: { ...TERNO('#c8a050'), outfit: 'grey' }, pos: [0.85, 0, 0], anim: 'point', p: { eyes: 'squint', mouth: 'open', brow: 0.8, anger: true, turn: -0.6 }, face: 'left', talk: true }],
    vfx: [{ type: 'emote', at: 0.5, text: '?!', anchor: [0, 2.2, 0], dur: 1.2 }],
    cam: { from: { pos: [0, 1.3, 5.4], look: [0, 1.15, 0], fov: 44 }, zoom: [{ at: 1.2, to: 1.2, frames: 10 }], shake: 0.006 } }),
  // 41 · fecho: Zé de volta ao lago (sem ele, o lago...)
  shot('fecho', { scene: LAGO, transition: 'whip', whipDir: 'left', bgBlur: 2, actors: [ze([0, 0, 10.5], 'think', { eyes: 'lids', mouth: 'smirk', brow: 0.4 }, { seq: [{ at: at('fecho', 'furinho') - 0.1, anim: 'raise', p: { eyes: 'big', mouth: 'smirk', brow: 0.5, hold: { R: 'magnifier' } } }] })],
    cam: { from: { pos: [1.6, 1.7, 15.4], look: [0, 1.3, 10.5], fov: 44 }, to: { pos: [1.0, 1.6, 14.6], look: [0, 1.3, 10.5], fov: 44 } } }),
  // 42 · loop: mesma câmera e pose do gancho
  shot('loop', { scene: LAGO, bgBlur: 3, captionY: 0.8, actors: [ze([0, 0, 10.5], 'shrug', { eyes: 'shock', mouth: 'open', brow: -0.5, sweat: true, look: [0.6, 0.1] }, { seq: [{ at: 0.1, anim: 'shrug', p: { eyes: 'big', mouth: 'o', brow: 0.3 } }, { at: 1.6, anim: 'shrug', p: { eyes: 'shock', mouth: 'open', brow: -0.5, sweat: true, look: [0.6, 0.1] } }] })],
    props: [{ type: 'pizza', pos: [0.48, 1.92, 11.3], scale: 0.42, rotX: 70, bob: 0.06, spin: 40, enter: 'pop', enterAt: 1.5 }, WHIRL(6, { pos: [2, 0.01, -6] })],
    cam: { from: { pos: [0.5, 1.5, 13.6], look: [0.1, 1.3, 10.5], fov: 44 }, to: C0, ease: 'inOut' } }),
];
