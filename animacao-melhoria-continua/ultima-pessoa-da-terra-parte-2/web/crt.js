// CÓPIA (2026-11-25) do filtro CRT da skill retro-crt-short, a pedido do usuário ("filtro de crt igual na skill de crt"). Isolado: não importa nada da retro.
// CRT + transitions pass. The 3D scene is rendered at low resolution (LW x LH, nearest) and this pass
// upscales it to the final canvas: HUD overlay -> transition -> palette dither -> barrel / scanlines / RGB mask / chroma / bloom / noise.
import * as THREE from './lib/three.module.js';

export const TRANSITIONS = { none: 0, dither: 1, wipe: 2, diag: 3, blocks: 4, mosaic: 5, iris: 6, glitch: 7, tvoff: 8, tvon: 8, blinds: 9, static: 10, scan: 11, rain: 12, soft: 13 };

export const CRT_DEFAULTS = {
  curve: 0.008, scan: 0.1, scanPx: 4, mask: 0.05, chroma: 0.3, bloom: 0.15, noise: 0.015, vig: 0.1,
  flicker: 0.01, roll: 0, glitch: 0.0, levels: 32, dither: 0.3, tint: 0.6,
};

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform sampler2D tScene, tHud, tCap;
uniform float capOn;
uniform vec2 lowRes, res;
uniform float time, curve, scan, scanPx, mask, chroma, bloom, noiseAmt, vig, flicker, roll, glitch, levels, dither, seed, tt, tint;
uniform int tk;
uniform vec3 tcol;
varying vec2 vUv;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bayer4(vec2 p){
  ivec2 i = ivec2(mod(p, 4.)); int idx = i.x + i.y * 4;
  float m[16] = float[16](0.,8.,2.,10., 12.,4.,14.,6., 3.,11.,1.,9., 15.,7.,13.,5.);
  return (m[idx] + .5) / 16.;
}
// geometry part of a transition (mosaic / tv collapse / glitch tear)
vec2 tuv(vec2 uv){
  if (tk == 5) { float px = mix(1., 28., smoothstep(0., .8, tt)); vec2 g = lowRes / px; return (floor(uv * g) + .5) / g; }
  if (tk == 8) {
    float sy = mix(1., .004, smoothstep(0., .62, tt)); float sx = max(1. - smoothstep(.62, 1., tt), .001);
    return (uv - .5) / vec2(sx, sy) + .5;
  }
  if (tk == 7) {
    float row = floor(uv.y * lowRes.y / 5.); float k = hash(vec2(row, floor(time * 18.) + seed));
    float on = step(.72, k) * smoothstep(0., .5, tt);
    return vec2(uv.x + on * (hash(vec2(row, 3. + seed)) - .5) * .35, uv.y);
  }
  return uv;
}
float tmask(vec2 uv){
  vec2 q = floor(uv * lowRes);
  if (tk == 1) return step(bayer4(q), tt);
  if (tk == 2) { float j = (hash(vec2(floor(uv.y * lowRes.y / 3.), seed)) - .5) * .10 * sin(3.14159 * tt); return step(uv.x, mix(-.12, 1.12, tt) + j); }
  if (tk == 3) { vec2 b = floor(uv * lowRes / 4.) * 4. / lowRes; return step(b.x * .7 + b.y * .3, mix(-.1, 1.1, tt)); }
  if (tk == 4) { return step(hash(floor(uv * lowRes / 12.) + seed), tt * 1.06); }
  if (tk == 5) { return tt > .8 ? step(bayer4(q), (tt - .8) / .2) : 0.; }
  if (tk == 6) { vec2 b = (floor(uv * lowRes / 3.) * 3. / lowRes - .5) * vec2(lowRes.x / lowRes.y, 1.); return step(mix(1.1, 0., tt), length(b)); }
  if (tk == 7) { return tt > .75 ? step(hash(vec2(floor(uv.y * lowRes.y / 6.), floor(time * 20.) + seed)), (tt - .75) * 4.) : 0.; }
  if (tk == 8) { return (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) ? 1. : 0.; }
  if (tk == 9) { float l = fract(uv.y * lowRes.y / 16.); return step(l, tt * 1.02); }
  if (tk == 10) { return step(hash(q + floor(time * 30.)), smoothstep(.1, .9, tt) * 1.05); }
  if (tk == 11) { return step(uv.x, mix(-.03, 1.03, tt)); }
  if (tk == 12) { float c = floor(uv.x * lowRes.x / 6.); float d = hash(vec2(c, seed)) * .5; return step(1. - clamp((tt - d) / .5, 0., 1.), uv.y); }
  if (tk == 13) { return smoothstep(0., 1., tt); }   // soft: dip suave (mesmo ambiente)
  return 0.;
}

vec3 scene(vec2 uv){
  vec2 g = uv;
  if (glitch > 0.) { float row = floor(uv.y * lowRes.y / 3.); float k = hash(vec2(row, floor(time * 24.))); g.x += (k > .93 ? (hash(vec2(row, 7.)) - .5) * glitch * .2 : 0.); }
  vec2 u = tk > 0 ? tuv(g) : g;
  vec3 c = texture2D(tScene, u).rgb;
  vec4 h = texture2D(tHud, u);
  c = mix(c, h.rgb, h.a);
  if (tk == 8) c = mix(c, vec3(1.), smoothstep(.25, .62, tt) * .85 * (1. - smoothstep(.62, 1., tt)));
  if (tk > 0) {
    float m = tmask(u);
    vec3 cc = tk == 10 ? vec3(hash(floor(uv * lowRes) + floor(time * 30.) + .5)) : tcol;
    if (tk == 11) { float e = abs(uv.x - mix(-.03, 1.03, tt)); c = mix(c, vec3(1.), step(e, .012) * (1. - m)); }
    c = mix(c, cc, m);
  }
  float capAlpha = 0.;
  if (levels > 1.) {
    float b = bayer4(floor(uv * lowRes)) - .5;
    c = floor(c * levels + .5 + b * dither) / levels;
  }
  if (capOn > .5 && tk != 8) { vec4 cp = texture2D(tCap, uv); c = mix(c, cp.rgb, cp.a); }   // subtitles: after the transition mask and the palette dither, so they stay readable
  return c;
}

void main(){
  vec2 cc = vUv * 2. - 1.;
  cc += cc * (cc.yx * cc.yx) * curve;
  vec2 uv = cc * .5 + .5;
  float inside = 1.;
  vec2 d = max(abs(cc) - vec2(.985), 0.);
  inside = 1. - smoothstep(0., .02, length(d) * 6.);
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { gl_FragColor = vec4(0., 0., 0., 1.); return; }

  vec2 off = vec2(chroma / res.x * 1.6, 0.);
  vec3 col = vec3(scene(uv + off).r, scene(uv).g, scene(uv - off).b);

  // bloom: cheap taps on the raw scene
  if (bloom > 0.) {
    vec3 b = vec3(0.); float r = 2.2 / lowRes.x;
    b += texture2D(tScene, uv + vec2(r, 0.)).rgb; b += texture2D(tScene, uv - vec2(r, 0.)).rgb;
    b += texture2D(tScene, uv + vec2(0., r * lowRes.x / lowRes.y)).rgb; b += texture2D(tScene, uv - vec2(0., r * lowRes.x / lowRes.y)).rgb;
    b *= .25; col += max(b - .55, 0.) * bloom * 1.6;
  }
  // scanlines + phosphor mask
  float sl = 1. - scan * pow(abs(fract(uv.y * res.y / scanPx) * 2. - 1.), 2.);
  col *= sl * (1. + scan * .35);
  int ix = int(mod(gl_FragCoord.x, 3.));
  vec3 mm = vec3(.62); mm[ix] = 1.;
  col *= mix(vec3(1.), mm * 1.2, mask);
  // roll bar, flicker, noise, vignette
  float ry = fract(-time * .11);
  col += roll * .06 * exp(-pow((uv.y - ry) * 7., 2.));
  col *= 1. + flicker * sin(time * 97.) * .5 + flicker * (hash(vec2(floor(time * 60.), 1.)) - .5);
  col += (hash(gl_FragCoord.xy + fract(time) * 713.) - .5) * noiseAmt;
  col *= 1. - vig * dot(cc, cc) * .5;
  col *= inside;
  col *= mix(vec3(1.), vec3(.92, 1.03, .96), tint);
  gl_FragColor = vec4(col, 1.);
}`;

export function makeCrt(renderer, LW, LH, W, H) {
  const u = (v) => ({ value: v });
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tScene: u(null), tHud: u(null), tCap: u(null), capOn: u(0), lowRes: u(new THREE.Vector2(LW, LH)), res: u(new THREE.Vector2(W, H)), time: u(0),
      curve: u(0), scan: u(0), scanPx: u(4), mask: u(0), chroma: u(0), bloom: u(0), noiseAmt: u(0), vig: u(0), flicker: u(0), roll: u(0),
      glitch: u(0), levels: u(0), dither: u(0), seed: u(0), tt: u(0), tint: u(1), tk: u(0), tcol: u(new THREE.Color(0, 0, 0)),
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scn = new THREE.Scene(); scn.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    mat,
    render(sceneTex, hudTex, p, tr, time, capTex) {
      const U = mat.uniforms;
      U.tScene.value = sceneTex; U.tHud.value = hudTex; U.time.value = time; U.tCap.value = capTex || hudTex; U.capOn.value = capTex ? 1 : 0;
      U.curve.value = p.curve; U.scan.value = p.scan; U.scanPx.value = p.scanPx; U.mask.value = p.mask; U.chroma.value = p.chroma;
      U.bloom.value = p.bloom; U.noiseAmt.value = p.noise; U.vig.value = p.vig; U.flicker.value = p.flicker; U.roll.value = p.roll;
      U.glitch.value = p.glitch; U.levels.value = p.levels; U.dither.value = p.dither; U.tint.value = p.tint;
      U.tk.value = tr ? tr.kind : 0; U.tt.value = tr ? tr.t : 0; U.seed.value = tr ? tr.seed || 0 : 0;
      U.tcol.value.set(tr && tr.color ? tr.color : '#000000');
      renderer.setRenderTarget(null); renderer.render(scn, cam);
    },
  };
}
