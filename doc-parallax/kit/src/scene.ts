// Uma cena do documentário = um THREE.Scene + câmera, montada a partir do timeline. Sem luz: tudo MeshBasic/shader "unlit".
// Espaço: câmera na origem olhando -Z; o plano de referência fica a D0; a altura visível nele é VH.
import * as THREE from "three";
import { Scene as Spec, TextItem, Rect, Timeline } from "./tl";
import { background, frameOverlay, textCanvas, markCanvas, tex, hashStr, rng } from "./gfx";

export const FOV = 35, D0 = 10, TAN = Math.tan((FOV / 2) * Math.PI / 180), VH = 2 * D0 * TAN, RANGE = 4.2, LRANGE = 2.6, OVER = 1.32, TD = 5;
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const easeIO = (x: number) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Ctx { tl: Timeline; W: number; H: number; aspect: number; url: (p: string) => string; seed: number }
export interface Pose { pos: THREE.Vector3; target: THREE.Vector3; roll: number }

const loader = new THREE.TextureLoader();
export const loadTex = async (url: string) => { const t = await loader.loadAsync(url); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
const loadImg = (url: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = bad; i.src = url; });

// camada com profundidade por pixel: cada vértice vai para a distância da sua profundidade (presa à faixa da camada)
const LAYER_VS = `
uniform float uLayerD, uRange, uD0;
varying vec2 vUv;
void main(){
  vUv = uv;
  // camada PLANA numa profundidade só (recorte 2,5D): nada de malha deformada pixel a pixel, que esticava a foto
  // como borracha nas bordas de profundidade ("objeto 3D bugado")
  float Dz = uD0 - uLayerD * uRange;
  vec3 p = vec3(position.xy * (Dz / uD0), -Dz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const LAYER_FS = `
uniform sampler2D uMap; uniform float uOpacity; uniform vec4 uCrop; varying vec2 vUv;
void main(){ vec4 c = texture2D(uMap, uCrop.xy + vUv * uCrop.zw); gl_FragColor = vec4(c.rgb, c.a * uOpacity); }`;

/** Recorte "cover" de uma imagem de aspecto ia para um plano de aspecto pa: offset/repeat da UV. */
const cover = (ia: number, pa: number): [number, number, number, number] => ia > pa ? [(1 - pa / ia) / 2, 0, pa / ia, 1] : [0, (1 - ia / pa) / 2, 1, ia / pa];

export class SceneObj {
  scene = new THREE.Scene();
  cam: THREE.PerspectiveCamera;
  camGroup = new THREE.Group();
  spec: Spec; ctx: Ctx;
  disposables: { dispose(): void }[] = [];
  near: { mat: THREE.ShaderMaterial; D: number }[] = [];     // camadas que a câmera pode atravessar (somem perto da lente)
  portal: THREE.Mesh | null = null; portalMat: THREE.MeshBasicMaterial | null = null; portalPose: Pose | null = null;
  holder: THREE.Mesh | null = null; holderMat: THREE.MeshBasicMaterial | null = null; holderPose: Pose | null = null; holderOwn: THREE.Texture | null = null;
  texts: { it: TextItem; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; base: THREE.Vector3; w: number; h: number; seed: number; lastVal?: string }[] = [];
  marks: { t: number; mesh: THREE.Mesh; w: number; x0: number }[] = [];
  photoTex: THREE.Texture | null = null; photoCrop: [number, number, number, number] = [0, 0, 1, 1]; photoMat: THREE.ShaderMaterial | null = null;
  docMesh: THREE.Mesh | null = null; docTravel: [number, number] = [0, 0];
  streaks: THREE.Mesh[] = [];
  planeW = VH * 16 / 9; planeH = VH;
  focusW = new THREE.Vector3(0, 0, -D0);

  constructor(spec: Spec, ctx: Ctx) {
    this.spec = spec; this.ctx = ctx;
    this.cam = new THREE.PerspectiveCamera(FOV, ctx.aspect, 0.05, 200);
    this.scene.add(this.cam); this.cam.add(this.camGroup);
    this.scene.background = new THREE.Color(0x0b0b0b);
  }

  static async create(spec: Spec, ctx: Ctx) { const s = new SceneObj(spec, ctx); await s.build(); return s; }

  private track<T extends { dispose(): void }>(x: T) { this.disposables.push(x); return x; }
  private plane(w: number, h: number, mat: THREE.Material, segX = 1, segY = 1) { const g = this.track(new THREE.PlaneGeometry(w, h, segX, segY)); this.track(mat as any); return new THREE.Mesh(g, mat); }
  private basic(t: THREE.Texture, transparent = true) { return new THREE.MeshBasicMaterial({ map: t, transparent, depthWrite: !transparent, toneMapped: false }); }

  private async bgPlane(kind: string | undefined, D: number) {
    const { W, H, tl } = this.ctx; const k = kind || "paper";
    let c: HTMLCanvasElement;
    if (k.startsWith("img:")) {
      const im = await loadImg(this.ctx.url(`img/${k.slice(4)}.jpg`));
      c = document.createElement("canvas"); c.width = Math.round(W * 0.5); c.height = Math.round(H * 0.5);
      const g = c.getContext("2d")!; const [ox, oy, rw, rh] = cover(im.width / im.height, c.width / c.height);
      g.filter = "blur(14px) brightness(0.55) contrast(1.1)"; g.drawImage(im, ox * im.width, oy * im.height, rw * im.width, rh * im.height, -20, -20, c.width + 40, c.height + 40);
    } else c = background(k, this.spec.pattern, tl.accent, Math.round(W * 0.75), Math.round(H * 0.75), hashStr(this.spec.id));
    const t = this.track(tex(c)); const s = (D / D0) * OVER * 1.1;
    const m = this.plane(this.planeW * s, this.planeH * s, this.basic(t, false)); m.position.z = -D; m.renderOrder = -10;
    this.scene.add(m); return m;
  }

  async build() {
    const { spec, ctx } = this; const a = ctx.aspect;
    this.planeW = VH * a; this.planeH = VH;
    if (spec.kind === "parallax" && spec.img) await this.buildParallax();
    else if (spec.kind === "framed") await this.buildFramed();
    else if (spec.kind === "document" && spec.img) await this.buildDocument();
    else if (spec.kind === "chapter") await this.buildChapter();
    else await this.bgPlane(spec.bg || "paper", D0 + 2);
    if (spec.in?.type === "pull-out" && !this.holder) this.buildHolder(spec.in.rect);
    if (spec.out.type === "push-in" && !this.portal) this.buildPortal(spec.out.rect);
    await this.buildTexts();
  }

  // ---------- parallax: camadas da imagem com profundidade ----------
  private async buildParallax() {
    const { spec, ctx } = this; const L = spec.layers;
    const base = `layers/${spec.img}/`;
    const files = L?.files?.length ? L.files.map((f) => base + f) : [`img/${spec.img}.jpg`];
    const depths = L?.depths?.length ? L.depths : [0];
    const iw = L?.w || 16, ih = L?.h || 9, ia = iw / ih, pa = ctx.aspect;
    // plano "cover" do quadro, com folga para o movimento
    const pw = this.planeW * OVER, ph = this.planeH * OVER, crop = cover(ia, pa);
    const useDepth = !!(L && L.files.length > 1);
    const thr = (L as any)?.thresholds as number[] | undefined;
    const cuts = [0, ...(thr || []), 1];
    for (let k = 0; k < files.length; k++) {
      const t = this.track(await loadTex(ctx.url(files[k])));
      const ld = useDepth ? (k === 0 ? 0 : (depths[k] ?? cuts[k])) : 0;
      const mat = new THREE.ShaderMaterial({
        uniforms: { uMap: { value: t }, uLayerD: { value: ld }, uRange: { value: LRANGE }, uD0: { value: D0 },
          uOpacity: { value: 1 }, uCrop: { value: new THREE.Vector4(...crop) } },
        vertexShader: LAYER_VS, fragmentShader: LAYER_FS, transparent: k > 0, depthWrite: k === 0, depthTest: true,
      });
      // geometria no plano de referência: o shader leva cada vértice para a sua profundidade
      const m = this.plane(pw, ph, mat, 1, 1); m.renderOrder = k; m.frustumCulled = false;
      this.scene.add(m);
      if (k > 0) this.near.push({ mat, D: D0 - ld * LRANGE });
      this.layerBands.push({ lo: useDepth ? cuts[k] : 0, ld });
    }
    const f = spec.cam.focus || L?.focus || [0.5, 0.45];
    this.focusW.set((f[0] - 0.5) * this.planeW * 0.9, (0.5 - f[1]) * this.planeH * 0.9, -D0);
    if (useDepth) { this.depthImg = await loadImg(ctx.url(base + "depth.png")).catch(() => null); this.crop = crop; }
  }
  private layerBands: { lo: number; ld: number }[] = [];
  private depthImg: HTMLImageElement | null = null; private crop: [number, number, number, number] = [0, 0, 1, 1];
  /** profundidade (0..1) num ponto do quadro (coordenadas normalizadas do quadro, y de cima). */
  private depthAt(x: number, y: number) {
    if (!this.depthImg) return 0;
    const c = document.createElement("canvas"); c.width = 64; c.height = 64; const g = c.getContext("2d")!; g.drawImage(this.depthImg, 0, 0, 64, 64);
    // quadro → plano OVER → uv da imagem (crop)
    const u = 0.5 + (x - 0.5) / OVER, v = 0.5 + (y - 0.5) / OVER;
    const iu = this.crop[0] + u * this.crop[2], iv = this.crop[1] + v * this.crop[3];
    const p = g.getImageData(Math.min(63, Math.max(0, Math.round(iu * 63))), Math.min(63, Math.max(0, Math.round(iv * 63))), 1, 1).data;
    return p[0] / 255;
  }

  // ---------- quadro: foto dentro de moldura (filme, TV, polaroid) sobre papel ----------
  private async buildFramed() {
    const { spec, ctx } = this;
    await this.bgPlane(spec.bg || "paper", D0 + 3);
    const fr = frameOverlay(spec.frame || "tv", ctx.aspect, Math.round(ctx.H * 0.62));
    const winH = this.planeH * 0.6, frameH = winH / fr.win[3], frameW = frameH * fr.aspect;
    const group = new THREE.Group(); group.position.z = -D0; group.rotation.z = (rng(hashStr(spec.id))() - 0.5) * 0.03; this.scene.add(group);
    // foto (janela = aspecto do quadro)
    const winW = winH * ctx.aspect;
    const cx = (fr.win[0] + fr.win[2] / 2 - 0.5) * frameW, cy = (0.5 - (fr.win[1] + fr.win[3] / 2)) * frameH;
    if (spec.img) { this.photoTex = this.track(await loadTex(ctx.url(`img/${spec.img}.jpg`))); const im = this.photoTex.image as HTMLImageElement; this.photoCrop = cover(im.width / im.height, ctx.aspect); }
    const pm = new THREE.ShaderMaterial({ uniforms: { uMap: { value: this.photoTex }, uOpacity: { value: 1 }, uCrop: { value: new THREE.Vector4(...this.photoCrop) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `, fragmentShader: LAYER_FS });
    this.photoMat = pm;
    const photo = this.plane(winW * 1.01, winH * 1.01, pm); photo.position.set(cx, cy, -0.01); group.add(photo);
    const ft = this.track(tex(fr.canvas)); const frame = this.plane(frameW, frameH, this.basic(ft)); group.add(frame);
    // sombra suave atrás da moldura
    const sc = document.createElement("canvas"); sc.width = 256; sc.height = 160; const g = sc.getContext("2d")!; g.filter = "blur(14px)"; g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(34, 34, 188, 92);
    const sh = this.plane(frameW * 1.35, frameH * 1.35, this.basic(this.track(tex(sc)))); sh.position.set(frameW * 0.02, -frameH * 0.03, -0.05); group.add(sh);
    // janela = portal (push-in) e/ou suporte da cena anterior (pull-out)
    const wp = new THREE.Vector3(cx, cy, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(group.rotation.z)); wp.z = -D0 + 0.005;
    const pose = this.fillPose(wp, winH, group.rotation.z);
    if (!spec.img || spec.in?.type === "pull-out") { this.holderPose = pose; this.holder = photo; this.holderOwn = this.photoTex; }
    if (spec.out.type === "push-in") this.portalPose = pose;
    this.focusW.set(wp.x, wp.y, -D0);
  }

  // ---------- documento/jornal inclinado sobre a mesa ----------
  private async buildDocument() {
    const { spec, ctx } = this;
    await this.bgPlane(spec.bg || "dark", D0 + 3);
    const t = this.track(await loadTex(ctx.url(`img/${spec.img}.jpg`))); const im = t.image as HTMLImageElement; const ia = im.width / im.height;
    // retrato (jornal, carta): largura de ~62% do quadro e altura maior que a tela, para a câmera correr pelo texto; paisagem: cabe inteiro
    let w: number, h: number;
    if (ia < ctx.aspect * 0.8) { w = this.planeW * 0.62; h = w / ia; } else { h = this.planeH * 0.84; w = h * ia; if (w > this.planeW * 0.92) { w = this.planeW * 0.92; h = w / ia; } }
    this.docTravel = [Math.max(0, (w - this.planeW * 0.8) / 2), Math.max(0, (h - this.planeH * 0.8) / 2)];
    const m = this.plane(w, h, new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.z = -D0;
    m.rotation.set(-0.16, 0.08, 0.025); this.scene.add(m); this.docMesh = m;
    const sc = document.createElement("canvas"); sc.width = 256; sc.height = 256; const g = sc.getContext("2d")!; g.filter = "blur(16px)"; g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(40, 40, 176, 176);
    const sh = this.plane(w * 1.3, h * 1.3, this.basic(this.track(tex(sc)))); sh.position.set(w * 0.03, -h * 0.03, -0.06); m.add(sh);
    for (const mk of spec.marks || []) {
      const [x, y, mw, mh] = mk.rect; const c = markCanvas(mk.kind || "highlight", ctx.tl.accent, 512, Math.max(32, Math.round(512 * (mh * h) / (mw * w))));
      const mm = this.plane(mw * w, mh * h, new THREE.MeshBasicMaterial({ map: this.track(tex(c)), transparent: true, depthWrite: false, toneMapped: false, blending: mk.kind === "highlight" || !mk.kind ? THREE.MultiplyBlending : THREE.NormalBlending, premultipliedAlpha: false }));
      const x0 = (x - 0.5) * w; mm.position.set(x0 + mw * w / 2, (0.5 - y - mh / 2) * h, 0.01); m.add(mm);
      this.marks.push({ t: mk.t, mesh: mm, w: mw * w, x0 });
    }
    const f = spec.cam.focus || [0.5, 0.4];
    this.focusW.set((f[0] - 0.5) * w * 0.8, (0.5 - f[1]) * h * 0.8, -D0);
  }

  // ---------- capítulo: fundo escuro, feixes de luz na cor de destaque ----------
  private async buildChapter() {
    await this.bgPlane(this.spec.bg || "dark", D0 + 2);
    const c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, this.ctx.tl.accent); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.filter = "blur(6px)"; g.fillRect(0, 22, 512, 20);
    const t = this.track(tex(c));
    for (let i = 0; i < 4; i++) {
      const m = this.plane(this.planeW * 1.6, this.planeH * 0.06, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.6 }));
      m.position.set(0, (i - 1.5) * this.planeH * 0.22, -D0 - 1 - i * 0.5); m.rotation.z = [0.5, -0.5, 0.35, -0.35][i]; this.scene.add(m); this.streaks.push(m);
    }
  }

  // ---------- portal (push-in) e suporte (pull-out) ----------
  /** Pose da câmera em que um retângulo de altura h (aspecto do quadro) centrado em p enche a tela. */
  private fillPose(p: THREE.Vector3, h: number, roll = 0): Pose {
    const dist = h / (2 * TAN);
    return { pos: new THREE.Vector3(p.x, p.y, p.z + dist), target: p.clone(), roll };
  }
  private rectToWorld(r: Rect | undefined, defH = 0.42) {
    // retângulo no quadro (na pose inicial da câmera) → centro e altura em mundo, no plano de profundidade do ponto
    const a = this.ctx.aspect; let [x, y, w, h] = r || [0.5 - (defH * 1) / 2 * 1 / 1, 0.5 - defH / 2, defH, defH];
    if (!r) { h = defH; w = defH; x = 0.5 - w / 2; y = 0.5 - h / 2; }
    const hh = Math.max(h, w / 1) ; // altura em fração do quadro; build.py já ajusta o aspecto
    const cxN = x + w / 2, cyN = y + h / 2;
    const d = this.depthAt(cxN, cyN); let ld = 0; for (const b of this.layerBands) if (d >= b.lo) ld = b.ld; const Dz = D0 - ld * LRANGE;   // a janela fica na camada (plana) onde o ponto está
    const k = Dz / D0;
    return { p: new THREE.Vector3((cxN - 0.5) * this.planeW * k, (0.5 - cyN) * this.planeH * k, -Dz + 0.03), h: hh * this.planeH * k, aspect: a };
  }
  private buildPortal(r?: Rect) {
    const { p, h } = this.rectToWorld(r, 0.3); const w = h * this.ctx.aspect;
    this.portalMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0, depthTest: false, depthWrite: false });   // janela por cima de tudo
    this.portal = this.plane(w, h, this.portalMat); this.portal.position.copy(p); this.portal.renderOrder = 50; this.scene.add(this.portal);
    this.portalPose = this.fillPose(p, h);
  }
  private buildHolder(r?: Rect) {
    // foto (com borda branca e sombra) "largada" na cena, mostrando a cena anterior
    const { p, h } = this.rectToWorld(r, 0.46); const w = h * this.ctx.aspect; const roll = (rng(hashStr(this.spec.id + "h"))() - 0.5) * 0.12;
    // na frente da camada mais próxima (nada da cena cobre a foto); ela some no fim do recuo
    const Dn = D0 - RANGE - 0.4, kk = Dn / -p.z; p.set(p.x * kk, p.y * kk, -Dn); const hh = h * kk;
    const g = new THREE.Group(); g.position.copy(p); g.rotation.z = roll; this.scene.add(g);
    const bc = document.createElement("canvas"); bc.width = 320; bc.height = 200; const bg = bc.getContext("2d")!;
    bg.filter = "blur(10px)"; bg.fillStyle = "rgba(0,0,0,0.6)"; bg.fillRect(24, 26, 272, 156); bg.filter = "none"; bg.fillStyle = "#f1eee6"; bg.fillRect(18, 16, 284, 168);
    const bmat = this.basic(this.track(tex(bc)));
    const border = this.plane(w * kk * 320 / 270, hh * 200 / 154, bmat); border.position.z = -0.01; border.renderOrder = 39; g.add(border);
    this.holderMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, depthTest: false });
    bmat.depthTest = false;
    this.holder = this.plane(w * kk, hh, this.holderMat); this.holder.renderOrder = 40; g.add(this.holder);
    this.holderBorder = bmat;
    this.holderPose = this.fillPose(p, hh, roll);
  }

  // ---------- textos ----------
  private async buildTexts() {
    const { ctx } = this; const vh = 2 * TD * TAN, vw = vh * ctx.aspect;
    const H = Math.round(ctx.H);
    for (const it of this.spec.text) {
      const c = textCanvas(it, ctx.tl.accent, H, ctx.aspect);
      const h = (c.height / H) * vh, w = h * (c.width / c.height);
      const mat = new THREE.MeshBasicMaterial({ map: this.track(tex(c)), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
      const m = this.plane(w, h, mat); m.renderOrder = 100;
      const pos = it.pos || (it.kind === "label" || it.kind === "name" || it.kind === "caption" ? "bottom" : "center");
      const px = pos.includes("left") ? -vw * 0.27 : pos === "right" ? vw * 0.27 : 0;
      const py = pos.startsWith("top") ? vh * 0.3 : pos.startsWith("bottom") ? -vh * 0.33 : 0;
      const base = new THREE.Vector3(px, py, -TD);
      m.position.copy(base); m.visible = false; this.camGroup.add(m);
      this.texts.push({ it, mesh: m, mat, base, w, h, seed: hashStr(it.text) });
    }
  }

  // ---------- pose da câmera no tempo ----------
  pose(t: number): Pose {
    const { spec } = this; const dur = Math.max(0.1, spec.t1 - spec.t0);
    const p = easeIO((t - spec.t0) / dur), pl = (t - spec.t0) / dur;           // pl: linear sem limite (para transições que passam do fim)
    const a = spec.cam.amount ?? 1, F = this.focusW, kind = spec.kind;
    const k = kind === "parallax" ? 1 : kind === "document" ? 0.8 : 0.45;
    const pos = new THREE.Vector3(), tgt = new THREE.Vector3(0, 0, -D0);
    const mv = spec.cam.move;
    const drift = (x: number) => lerp(0, 1, x);
    switch (mv) {
      case "push": pos.set(F.x * 0.22 * p * a * k, F.y * 0.22 * p * a * k, -2.4 * a * k * p); tgt.set(F.x * 0.6 * p, F.y * 0.6 * p, -D0); break;
      case "pull": pos.set(F.x * 0.22 * (1 - p) * a * k, F.y * 0.22 * (1 - p) * a * k, -2.4 * a * k * (1 - p)); tgt.set(F.x * 0.6 * (1 - p), F.y * 0.6 * (1 - p), -D0); break;
      case "pan-left": case "pan-right": { const s = mv === "pan-left" ? 1 : -1; const x = s * lerp(1, -1, pl) * a * (kind === "document" && this.docTravel[0] ? this.docTravel[0] : 0.75 * k); pos.set(x, 0, -0.5 * a * k * drift(p)); tgt.set(x, 0, -D0); break; }
      case "tilt-up": case "tilt-down": { const s = mv === "tilt-up" ? -1 : 1; const y = s * lerp(1, -1, pl) * a * (kind === "document" && this.docTravel[1] ? this.docTravel[1] : 0.6 * k); pos.set(0, y, -0.4 * a * k * p); tgt.set(0, y, -D0); break; }
      case "orbit-left": case "orbit-right": { const s = mv === "orbit-left" ? 1 : -1; const x = s * lerp(0.8, -0.8, pl) * a * k; pos.set(x, 0.05, -0.6 * a * k * p); tgt.set(F.x * 0.4 + x * 0.35, F.y * 0.4, -D0 * 0.75); break; }
      case "still": pos.set(0, 0, -0.25 * pl); break;
      default: pos.set(0.35 * a * k * (pl - 0.5), 0.12 * a * k * (pl - 0.5), -0.9 * a * k * pl); tgt.set(0.2 * a * k * (pl - 0.5), 0, -D0);
    }
    // câmera na mão discreta
    const r = this.ctx.seed + hashStr(spec.id) % 100;
    pos.x += Math.sin(t * 0.9 + r) * 0.012 + Math.sin(t * 2.3 + r * 2) * 0.005; pos.y += Math.sin(t * 1.1 + r * 3) * 0.01;
    return { pos, target: tgt, roll: (spec.cam.roll ?? 0) * (pl - 0.5) + Math.sin(t * 0.7 + r) * 0.0025 };
  }

  // roll positivo = mesmo sentido de rotation.z dos objetos (a moldura/foto girada enche a tela certinho)
  apply(ps: Pose) { this.cam.position.copy(ps.pos); this.cam.up.set(-Math.sin(ps.roll), Math.cos(ps.roll), 0); this.cam.lookAt(ps.target); this.cam.updateMatrixWorld(true); }

  /** Monta o quadro do tempo t (segundos). `portalTex`/`holderTex` = render da próxima/anterior cena (ou null). */
  update(t: number, opts: { portal?: { tex: THREE.Texture; u: number } | null; holder?: { tex: THREE.Texture; u: number } | null }) {
    const { spec } = this; let ps = this.pose(t);
    const blend = (a: Pose, b: Pose, u: number): Pose => ({ pos: a.pos.clone().lerp(b.pos, u), target: a.target.clone().lerp(b.target, u), roll: lerp(a.roll, b.roll, u) });
    if (opts.portal && this.portalPose && this.portal !== undefined) {
      const u = easeIO(opts.portal.u); ps = blend(ps, this.portalPose, u);
      if (this.portalMat) { this.portalMat.map = opts.portal.tex; this.portalMat.opacity = Math.min(1, opts.portal.u * 6); this.portalMat.needsUpdate = true; }
      else if (this.photoMat && !this.holder) { /* janela da moldura sem foto própria */ }
      if (this.photoMat && spec.kind === "framed") { this.photoMat.uniforms.uMap.value = opts.portal.u > 0.02 ? opts.portal.tex : this.photoTex; this.photoMat.uniforms.uCrop.value.set(...(opts.portal.u > 0.02 ? [0, 0, 1, 1] : this.photoCrop)); }
    } else if (this.portalMat) this.portalMat.opacity = 0;
    if (this.holderPose && (opts.holder || !this.holderOwn)) {
      const u = opts.holder ? easeIO(opts.holder.u) : 1;
      ps = blend(this.holderPose, ps, u);
      const htex = opts.holder?.tex;
      if (this.holderMat) {
        if (htex) { this.holderMat.map = htex; this.holderMat.needsUpdate = true; }
        const f = opts.holder ? 1 - ease((opts.holder.u - 0.55) / 0.4) : 0;
        this.holderMat.opacity = f; if (this.holderBorder) this.holderBorder.opacity = f; this.holder!.parent!.visible = f > 0.001;
      }
      else if (this.photoMat) {
        // moldura: segura a cena anterior; se a cena tem foto própria, troca para ela depois da transição
        const own = this.holderOwn && (!opts.holder || opts.holder.u >= 1);
        if (htex && !own) { this.photoMat.uniforms.uMap.value = htex; this.photoMat.uniforms.uCrop.value.set(0, 0, 1, 1); this.lastHeld = htex; }
        else if (own) { this.photoMat.uniforms.uMap.value = this.photoTex; this.photoMat.uniforms.uCrop.value.set(...this.photoCrop); }
      }
    }
    if (spec.kind === "framed" && this.photoMat && this.photoTex && this.photoMat.uniforms.uMap.value === this.photoTex) {
      // ken burns lento dentro da moldura
      const z = 1 - 0.07 * Math.min(1, Math.max(0, (t - spec.t0) / Math.max(1, spec.t1 - spec.t0)));
      const [ox, oy, rw, rh] = this.photoCrop; this.photoMat.uniforms.uCrop.value.set(ox + rw * (1 - z) / 2, oy + rh * (1 - z) / 2, rw * z, rh * z);
    }
    this.apply(ps);
    // camadas da frente somem quando a câmera chega perto (atravessar a cena)
    for (const n of this.near) { const dz = this.cam.position.z - -n.D; n.mat.uniforms.uOpacity.value = Math.min(1, Math.max(0, (dz - 0.6) / 1.6)); }
    for (const s of this.streaks) s.position.x = Math.sin(t * 0.5 + s.rotation.z * 9) * this.planeW * 0.15;
    for (const m of this.marks) { const u = ease((t - m.t) / 0.4); m.mesh.visible = u > 0; m.mesh.scale.x = Math.max(0.001, u); m.mesh.position.x = m.x0 + m.w * u / 2; }
    this.animTexts(t);
  }
  private lastHeld: THREE.Texture | null = null; private holderBorder: THREE.MeshBasicMaterial | null = null;

  private animTexts(t: number) {
    const fps = this.ctx.tl.fps;
    for (const x of this.texts) {
      const { it, mesh, mat, base } = x; const a = t - it.t, b = it.until - t;
      const vis = a >= 0 && b > -0.001; mesh.visible = vis; if (!vis) continue;
      const fin = ease(b / (6 / fps)); mat.opacity = fin; mesh.position.copy(base); mesh.rotation.z = 0; mesh.scale.set(1, 1, 1);
      const r = rng(x.seed)();
      switch (it.kind) {
        case "keyword": { const u = Math.min(1, a / (9 / fps)); const s = u < 1 ? 0.55 + 0.6 * Math.sin(u * Math.PI * 0.62) : 1; mesh.scale.setScalar(Math.max(0.01, s) * (1 + 0.025 * a)); mesh.rotation.z = (r - 0.5) * 0.08; mat.opacity = Math.min(fin, u * 3); break; }
        case "date": case "number": { const u = ease(a / (10 / fps)); mesh.position.y = base.y - (1 - u) * 0.12; mat.opacity = Math.min(fin, u); mesh.scale.setScalar(0.92 + 0.08 * u + 0.015 * a); break; }
        case "label": case "name": { const u = ease(a / (8 / fps)); mesh.scale.x = Math.max(0.01, u); mesh.position.x = base.x - x.w * (1 - u) / 2; mat.opacity = fin; break; }
        case "quote": { const u = ease(a / 0.5); mat.opacity = Math.min(fin, u); mesh.scale.setScalar(1 + 0.012 * a); break; }
        case "chapter": { const u = ease(a / 1.0); mat.opacity = Math.min(fin, u); mesh.scale.setScalar(1.18 - 0.18 * u + 0.01 * a); break; }
        case "stamp": { const u = Math.min(1, a / (5 / fps)); mesh.scale.setScalar(1.9 - 0.9 * u); mat.opacity = Math.min(fin, u * 2); mesh.position.x = base.x + (u < 1 ? 0 : Math.sin(a * 60) * 0.004 * Math.max(0, 1 - (a - 0.17) * 6)); break; }
        default: { const u = ease(a / 0.35); mat.opacity = Math.min(fin, u); }
      }
      if (it.kind === "number") this.countUp(x, a);
    }
  }
  /** Contador: "1,102,890 views" sobe de 0 até o valor em ~0,9 s. */
  private countUp(x: SceneObj["texts"][number], a: number) {
    const m = x.it.text.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m) return;
    const raw = m[2]; const grouped = /^\d{1,3}([.,]\d{3})+$/.test(raw); const sep = grouped ? raw.replace(/\d/g, "")[0] : null;
    if (!grouped && /[.,]/.test(raw)) return;                    // decimal: mostra o valor final, sem contar
    const digits = Number(raw.replace(/[.,]/g, "")); if (!isFinite(digits)) return;
    const u = ease(a / 0.9); const v = Math.round(digits * u);
    const fmt = sep ? v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(v);
    const s = m[1] + (u >= 1 ? raw : fmt) + m[3]; if (s === x.lastVal) return; x.lastVal = s;
    const c = textCanvas({ ...x.it, text: s }, this.ctx.tl.accent, Math.round(this.ctx.H), this.ctx.aspect);
    const old = x.mat.map; x.mat.map = tex(c); x.mat.needsUpdate = true; old?.dispose();
  }

  dispose() { for (const d of this.disposables) { try { d.dispose(); } catch {} } for (const x of this.texts) x.mat.map?.dispose(); }
}
