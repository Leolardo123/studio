// Motor de quadros: decide quais cenas aparecem no tempo t, renderiza cada uma num render target e compõe (transição + look).
//   push-in : no fim de A, a janela (rect) de A mostra B parado no início; a câmera de A entra até a janela encher a tela → corta para B.
//   pull-out: no começo de B, a cena A (parada no fim) aparece numa foto/moldura de B; a câmera de B começa enchendo a tela com ela e recua.
//   demais  : A e B renderizam juntos numa janela de `dur` centrada na fronteira e o shader de pós faz a passagem.
import * as THREE from "three";
import { Timeline } from "./tl";
import { SceneObj, Ctx } from "./scene";
import { Post } from "./post";

const COMPOSITE = new Set(["smoke", "dark", "flash", "water", "whip", "spin", "shatter", "torn", "film"]);

export class Engine {
  r: THREE.WebGLRenderer; tl: Timeline; ctx: Ctx; post: Post;
  rt: THREE.WebGLRenderTarget[]; cache = new Map<number, SceneObj>(); loading = new Map<number, Promise<SceneObj>>();
  W: number; H: number;

  constructor(canvas: HTMLCanvasElement, tl: Timeline, W: number, H: number, url: (p: string) => string) {
    this.tl = tl; this.W = W; this.H = H;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping;
    const mk = () => new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rt = [mk(), mk(), mk()];
    this.ctx = { tl, W, H, aspect: W / H, url, seed: 7 };
    this.post = new Post(tl.accent, tl.look, tl.grain ?? 0.05, W, H, 7);
  }

  private async get(i: number) {
    if (i < 0 || i >= this.tl.scenes.length) return null;
    const c = this.cache.get(i); if (c) return c;
    let p = this.loading.get(i);
    if (!p) { p = SceneObj.create(this.tl.scenes[i], this.ctx); this.loading.set(i, p); }
    const s = await p; this.cache.set(i, s); this.loading.delete(i); return s;
  }
  private evict(i: number) { for (const [k, s] of this.cache) if (Math.abs(k - i) > 2) { s.dispose(); this.cache.delete(k); } }

  index(t: number) { const S = this.tl.scenes; let i = S.findIndex((s) => t >= s.t0 && t < s.t1); if (i < 0) i = t < S[0].t0 ? 0 : S.length - 1; return i; }

  private renderScene(s: SceneObj, t: number, target: THREE.WebGLRenderTarget, opts: Parameters<SceneObj["update"]>[1]) {
    s.update(t, opts); this.r.setRenderTarget(target); this.r.clear(); this.r.render(s.scene, s.cam);
  }

  async draw(t: number) {
    const S = this.tl.scenes, i = this.index(t), A = S[i];
    const sA = (await this.get(i))!; const prev = i > 0 ? S[i - 1] : null, next = i + 1 < S.length ? S[i + 1] : null;
    // pré-carrega a próxima cena (fica pronta antes da transição)
    if (next) this.get(i + 1);
    let pair: { a: SceneObj; ta: number; b: SceneObj; tb: number; type: string; u: number } | null = null;
    let portal: { tex: THREE.Texture; u: number } | null = null, holder: { tex: THREE.Texture; u: number } | null = null;

    if (next && COMPOSITE.has(A.out.type) && t > A.t1 - A.out.dur / 2) {
      const sB = (await this.get(i + 1))!; pair = { a: sA, ta: t, b: sB, tb: t, type: A.out.type, u: (t - (A.t1 - A.out.dur / 2)) / A.out.dur };
    } else if (prev && COMPOSITE.has(prev.out.type) && t < A.t0 + prev.out.dur / 2) {
      const sP = (await this.get(i - 1))!; pair = { a: sP, ta: t, b: sA, tb: t, type: prev.out.type, u: (t - (A.t0 - prev.out.dur / 2)) / prev.out.dur };
    }
    if (!pair && next && A.out.type === "push-in" && t > A.t1 - A.out.dur) {
      const sB = (await this.get(i + 1))!;
      this.renderScene(sB, next.t0, this.rt[2], { portal: null, holder: null });
      portal = { tex: this.rt[2].texture, u: (t - (A.t1 - A.out.dur)) / A.out.dur };
    }
    const inDur = prev?.out.type === "pull-out" ? prev.out.dur : A.in?.type === "pull-out" ? A.in.dur : 0;
    if (!pair && prev && inDur && t < A.t0 + inDur) {
      const sP = (await this.get(i - 1))!;
      this.renderScene(sP, prev.t1 - 1 / this.tl.fps, this.rt[2], { portal: null, holder: null });
      holder = { tex: this.rt[2].texture, u: (t - A.t0) / inDur };
    }
    if (pair) {
      this.renderScene(pair.a, pair.ta, this.rt[0], { portal: null, holder: null });
      this.renderScene(pair.b, pair.tb, this.rt[1], { portal: null, holder: null });
      this.post.set(this.rt[0].texture, this.rt[1].texture, pair.type, pair.u, t, i);
    } else {
      this.renderScene(sA, t, this.rt[0], { portal, holder });
      this.post.set(this.rt[0].texture, null, "cut", 0, t, i);
    }
    this.r.setRenderTarget(null); this.r.render(this.post.scene, this.post.cam);
    this.evict(i);
  }
}
