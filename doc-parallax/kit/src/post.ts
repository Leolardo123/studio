// Passo final: transição entre duas cenas (A → B) + "look" de arquivo (P&B mantendo o vermelho, grão, poeira, cintilação, vinheta).
import * as THREE from "three";

export const TRANS: Record<string, number> = { cut: 0, smoke: 1, dark: 2, flash: 3, water: 4, whip: 5, spin: 6, shatter: 7, torn: 8, film: 9 };
export const LOOKS: Record<string, number> = { color: 0, "mono-red": 1, sepia: 2, mono: 3 };

const FS = `
precision highp float;
uniform sampler2D tA, tB; uniform float uU, uType, uLook, uGrain, uTime, uSeed, uAspect; uniform vec3 uAccent; uniform vec2 uRes;
varying vec2 vUv;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p+n)); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }
vec2 rot(vec2 p, float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c)*p; }
vec3 sA(vec2 uv){ return texture2D(tA, clamp(uv, 0.001, 0.999)).rgb; }
vec3 sB(vec2 uv){ return texture2D(tB, clamp(uv, 0.001, 0.999)).rgb; }
// borrão de rotação em torno do centro (whip-spin da referência)
vec3 spinBlur(sampler2D t, vec2 uv, float ang, float zoom){
  vec2 c = vec2(.5); vec3 acc = vec3(0.); vec2 p = (uv - c) * vec2(uAspect, 1.);
  for(int i=0;i<12;i++){ float k = float(i)/11. - .5; vec2 q = rot(p, ang*k) / (1. + zoom*(k+.5)); acc += texture2D(t, clamp(q/vec2(uAspect,1.)+c, .001, .999)).rgb; }
  return acc/12.;
}
vec3 dirBlur(sampler2D t, vec2 uv, vec2 d){ vec3 acc=vec3(0.); for(int i=0;i<12;i++){ float k=float(i)/11.-.5; acc+=texture2D(t, clamp(uv+d*k,.001,.999)).rgb; } return acc/12.; }

vec3 transition(vec2 uv){
  float u = clamp(uU, 0., 1.); int ty = int(uType + .5);
  if (ty == 0) return u < .5 ? sA(uv) : sB(uv);
  if (ty == 1) { // fumaça: B surge por trás de uma frente de fumaça com ruído
    float n = fbm(uv*vec2(uAspect,1.)*3. + vec2(0., -u*1.5) + uSeed);
    float th = 1.25 - u*1.5, m = smoothstep(th-.08, th+.08, 1.-n);
    float edge = 1. - abs(m*2.-1.); vec3 smoke = vec3(.18) + .25*fbm(uv*8.+u);
    vec3 c = mix(sA(uv + (n-.5)*.02*u), sB(uv), m); return mix(c, smoke, edge*.8*sin(u*3.14159));
  }
  if (ty == 2) { float k = u < .5 ? 1. - u*2. : u*2. - 1.; return (u < .5 ? sA(uv) : sB(uv)) * k*k; }
  if (ty == 3) { float f = exp(-pow((u-.5)*5.5, 2.)); vec3 c = u < .5 ? sA(uv) : sB(uv); return c + vec3(f*1.4) + c*f*1.5; }
  if (ty == 4) { // água: ondas a partir do centro, B aparece atrás da frente
    vec2 p = (uv-.5)*vec2(uAspect,1.); float r = length(p), front = u*1.3;
    float w = sin(r*55. - u*30.) * .012 * (1.-u) * smoothstep(front+.3, front-.1, r);
    vec2 d = normalize(p+1e-5)*w; float m = smoothstep(front, front-.12, r);
    return mix(sA(uv+d), sB(uv-d), m);
  }
  if (ty == 5) { // whip: chicote horizontal com borrão
    float s = smoothstep(0.,1.,u), sp = sin(u*3.14159);
    vec3 a = dirBlur(tA, uv + vec2(s, 0.), vec2(.25*sp, 0.)), b = dirBlur(tB, uv + vec2(s-1., 0.), vec2(.25*sp, 0.));
    return uv.x + s < 1. ? a : b;
  }
  if (ty == 6) { // spin: gira e borra, troca no meio
    float sp = sin(u*3.14159); float ang = (u < .5 ? u : u-1.) * 2.2;
    vec2 p = rot((uv-.5)*vec2(uAspect,1.), ang)/vec2(uAspect,1.) / (1.+ sp*.25) + .5;
    vec3 c = u < .5 ? spinBlur(tA, p, sp*.3, sp*.12) : spinBlur(tB, p, sp*.3, sp*.12); return c + vec3(sp*sp*.08);
  }
  if (ty == 7) { // estilhaço: rachaduras, depois os cacos encolhem/caem e revelam B (fendas escuras)
    vec2 p = uv*vec2(uAspect,1.)*5.; vec2 ip = floor(p); float md = 9., md2 = 9.; vec2 cell = vec2(0.);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x,y), o = h22(ip+g+uSeed); vec2 r = g + o - fract(p); float d = dot(r,r); if(d<md){ md2=md; md=d; cell=ip+g; } else if(d<md2) md2=d; }
    float edge = sqrt(md2) - sqrt(md); float tc = .25 + .55*h21(cell+3.1); float k = clamp((u - tc)/.25, 0., 1.);
    float crack = smoothstep(.0, .05, edge) ; float gap = smoothstep(k*.6, k*.6+.02, edge);
    vec3 a = sA(uv + (h22(cell)-.5)*.03*k) * mix(.35, 1., crack*(1.-k*.5));
    return k >= 1. ? sB(uv) : mix(sB(uv)*.6, a, gap);
  }
  if (ty == 8) { // papel rasgado: B entra por uma borda irregular com rebarba branca
    float n = fbm(vec2(uv.y*9., uSeed))*.12 + noise(vec2(uv.y*60., 1.))*.015;
    float x = mix(-.2, 1.2, smoothstep(0.,1.,u)) + n; float d = uv.x - x;
    vec3 c = d < 0. ? sB(uv) : sA(uv); float rim = smoothstep(.012, .0, abs(d+.006));
    float sh = smoothstep(.05, .0, d) * step(0., d) * .45;
    return mix(c * (1.-sh), vec3(.93,.92,.88), rim);
  }
  if (ty == 9) { // filme: rola na vertical com barra de fotograma
    float s = smoothstep(0.,1.,u); float y = uv.y - s; float sp = sin(u*3.14159);
    vec2 q = vec2(uv.x, fract(y)); vec3 c = (y < 0.) ? dirBlur(tB, q, vec2(0., .2*sp)) : dirBlur(tA, q, vec2(0., .2*sp));
    float bar = smoothstep(.0, .004, abs(fract(y + .5) - .5) - .035);
    float hole = step(.5, fract(uv.x*14.)) * step(abs(fract(y+.5)-.5), .02) * (step(uv.x,.06)+step(.94,uv.x));
    return mix(vec3(.05), c, bar) + vec3(hole*.6);
  }
  return sA(uv);
}

vec3 grade(vec3 c){
  int lk = int(uLook + .5);
  float l = dot(c, vec3(.299,.587,.114));
  if (lk == 0) { c = mix(vec3(l), c, 1.05); return (c - .5)*1.06 + .5; }
  // contraste em S e preto levantado (cara de cópia de filme)
  float m = smoothstep(-.05, 1.05, l); m = mix(l, m, .6); m = m*.94 + .035;
  vec3 mono = vec3(m);
  if (lk == 2) mono *= vec3(1.08, .98, .82);
  if (lk == 3) return mono;
  // mantém o que é "destaque": perto da cor de acento (vermelho) e saturado
  float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
  vec3 an = normalize(uAccent + 1e-3), cn = normalize(c + 1e-3);
  float near = smoothstep(.86, .97, dot(an, cn)) * smoothstep(.18, .4, sat);
  return mix(mono, c * 1.04, near);
}

void main(){
  vec2 uv = vUv;
  // trepidação de projetor (bem leve)
  float fl = (h21(vec2(uTime*.37, uSeed)) - .5);
  uv.y += fl * .0012;
  vec3 c = transition(uv);
  c = grade(c);
  // cintilação, vinheta, grão, poeira
  c *= 1. + fl * .035;
  vec2 p = (vUv - .5) * vec2(uAspect, 1.); c *= 1. - smoothstep(.45, 1.15, length(p)) * .55;
  float g = h21(vUv*uRes + fract(uTime*7.13)*100.) - .5; c += g * uGrain;
  vec2 dc = floor(vUv*uRes/3.); float dust = step(.99965, h21(dc + floor(uTime*24.)));
  c = mix(c, vec3(h21(dc) > .5 ? .92 : .05), dust * .7);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`;

export class Post {
  scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: THREE.ShaderMaterial;
  constructor(accent: string, look: string, grain: number, W: number, H: number, seed: number) {
    const col = new THREE.Color(accent);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { tA: { value: null }, tB: { value: null }, uU: { value: 0 }, uType: { value: 0 }, uLook: { value: LOOKS[look] ?? 1 }, uGrain: { value: grain },
        uTime: { value: 0 }, uSeed: { value: seed % 97 }, uAspect: { value: W / H }, uAccent: { value: new THREE.Vector3(col.r, col.g, col.b) }, uRes: { value: new THREE.Vector2(W, H) } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: FS, depthTest: false, depthWrite: false,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q);
  }
  set(a: THREE.Texture, b: THREE.Texture | null, type: string, u: number, time: number, seed: number) {
    const U = this.mat.uniforms; U.tA.value = a; U.tB.value = b || a; U.uType.value = TRANS[type] ?? 0; U.uU.value = u; U.uTime.value = time; U.uSeed.value = seed;
  }
}
