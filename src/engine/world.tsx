import React, { useContext, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Prop } from "./props";
import { Mat } from "./geo";
import { PaletteCtx, StyleCtx } from "./context";
import { clamp, deg, gradeColor, makeFbm, resolveColor, rng, smoothstep } from "./util";

/** Altura do terreno: soma de senos com fase por seed; plano perto da origem (palco dos personagens). */
const makeHeightFbm = (g: any) => {
  const seed = g.seed ?? 1, amp = g.amp ?? 1.5, flat = g.flatRadius ?? 6, size = g.size ?? 100;
  const f1 = makeFbm(seed * 13 + 1, 4), f2 = makeFbm(seed * 13 + 7, 3);
  const rim = g.rim ?? 0, rimStart = g.rimStart ?? size * 0.24;
  return (x: number, z: number) => {
    const d = Math.hypot(x, z);
    const s = smoothstep(flat, flat + (g.blend ?? 14), d);
    const hills = f1(x * 0.045, z * 0.045) * amp;
    const ridged = Math.pow(1 - Math.abs(f2(x * 0.022, z * 0.022)), 2) * amp * 0.9;
    const bump = f1(x * 0.18 + 30, z * 0.18) * amp * 0.12;
    const edge = rim ? smoothstep(rimStart, size * 0.5, d) * rim * (0.65 + 0.35 * f2(x * 0.06, z * 0.06 + 11)) : 0;
    return (hills + ridged + bump) * s + edge * smoothstep(flat, flat + 30, d);
  };
};

/** Altura do terreno. `terrain: "fbm"` usa ruído fractal (colinas, borda elevada); sem isso, mantém o antigo (soma de senos). */
export const makeHeight = (g: any) => {
  if (g?.terrain === "fbm") return makeHeightFbm(g);
  const r = rng(g?.seed ?? 1);
  const ph = Array.from({ length: 6 }, () => r() * 6.28);
  const amp = g?.amp ?? 1.5, flat = g?.flatRadius ?? 6;
  return (x: number, z: number) => {
    const d = Math.hypot(x, z);
    const k = clamp((d - flat) / 14);
    const s = k * k * (3 - 2 * k);
    const h = Math.sin(x * 0.11 + ph[0]) * Math.cos(z * 0.09 + ph[1]) + 0.5 * Math.sin(x * 0.23 + ph[2] + z * 0.17) + 0.25 * Math.cos(z * 0.41 + ph[3] - x * 0.3);
    return h * amp * s;
  };
};

const Sky: React.FC<{ sky: any }> = ({ sky }) => {
  const style = useContext(StyleCtx);
  const geom = useMemo(() => {
    const g = new THREE.SphereGeometry(400, 12, 8);
    const top = gradeColor(sky.top, style.grade), hor = gradeColor(sky.horizon, style.grade);
    const colors: number[] = [];
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = clamp(pos.getY(i) / 400);
      const c = hor.clone().lerp(top, Math.pow(k, 0.7));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, [sky.top, sky.horizon]);
  const stars = useMemo(() => {
    const n = sky.stars ?? 0; if (!n) return null;
    const r = rng(99), arr: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, e = 0.15 + r() * 1.2;
      arr.push(Math.cos(a) * Math.cos(e) * 350, Math.sin(e) * 350, Math.sin(a) * Math.cos(e) * 350);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    return g;
  }, [sky.stars]);
  return (
    <group>
      <mesh geometry={geom}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      {stars && <points geometry={stars}><pointsMaterial color="#ffffff" size={2} sizeAttenuation={false} fog={false} /></points>}
      {sky.sun && (
        <mesh position={sky.sun.pos} scale={sky.sun.size ?? 6}>
          <icosahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color={gradeColor(sky.sun.color, style.grade)} fog={false} />
        </mesh>
      )}
    </group>
  );
};

const Ground: React.FC<{ g: any; height: (x: number, z: number) => number }> = ({ g, height }) => {
  const pal = useContext(PaletteCtx);
  const style = useContext(StyleCtx);
  const fbm = g.terrain === "fbm";
  const geom = useMemo(() => {
    const geo = new THREE.PlaneGeometry(g.size, g.size, g.seg, g.seg);
    geo.rotateX(-Math.PI / 2);
    const a = gradeColor(resolveColor(g.color ?? "$ground", pal), style.grade);
    const b = gradeColor(resolveColor(g.colorAlt ?? "$groundAlt", pal), style.grade);
    const acc = fbm && g.colorAccent ? gradeColor(resolveColor(g.colorAccent, pal), style.grade) : null;
    const cliff = fbm && g.cliff !== false && (g.cliff || pal.rock) ? gradeColor(resolveColor(g.cliff ?? "$rock", pal), style.grade) : null;
    const patches = makeFbm((g.seed ?? 1) * 5 + 2, 3);
    const pos = geo.attributes.position, cols: number[] = [];
    const r = rng((g.seed ?? 1) + 7);
    const step = g.size / g.seg, half = g.size / 2;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), z = pos.getZ(i);
      if (fbm && Math.abs(x) < half - 0.01 && Math.abs(z) < half - 0.01) { x += (r() - 0.5) * step * 0.55; z += (r() - 0.5) * step * 0.55; pos.setX(i, x); pos.setZ(i, z); }
      const y = height(x, z);
      pos.setY(i, y);
      let c = a.clone().lerp(b, clamp(0.5 + y * 0.15 + (r() - 0.5) * (fbm ? 0.25 : 0.5)));
      if (fbm) {
        const e = 0.9, sl = Math.hypot(height(x + e, z) - y, height(x, z + e) - y) / e;
        if (acc) c.lerp(acc, smoothstep(0.25, 0.6, patches(x * 0.07, z * 0.07)) * 0.85);
        if (cliff) c.lerp(cliff, smoothstep(g.cliffSlope ?? 0.5, (g.cliffSlope ?? 0.5) + 0.35, sl));
      }
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }, [g.size, g.seg, g.amp, g.seed, g.flatRadius, g.terrain, g.rim, style.grade]);
  return <mesh geometry={geom} receiveShadow><Mat color="#ffffff" vertexColors tex={fbm ? g.tex : (g.tex ?? "sand")} texRep={g.texRep ?? 30} /></mesh>;
};

/** Cordilheira em arco: silhueta de picos por ruído, degradê base→topo (neve acima de snowLine). Com a névoa do cenário vira perspectiva atmosférica. */
const Ridge: React.FC<{ r: any }> = ({ r }) => {
  const style = useContext(StyleCtx);
  const geo = useMemo(() => {
    const n = r.segments ?? 80, R = r.radius ?? 70, H = r.height ?? 12, a0 = deg(r.arc?.[0] ?? 0), a1 = deg(r.arc?.[1] ?? 360);
    const fb = makeFbm((r.seed ?? 1) * 31 + 3, 4);
    const base = gradeColor(r.color ?? "#6b7f8f", style.grade);
    const top = gradeColor(r.top ?? r.color ?? "#8a9db0", style.grade);
    const snow = r.snow ? gradeColor(r.snow === true ? "#f4f8fc" : r.snow, style.grade) : null;
    const snowLine = r.snowLine ?? 0.62;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const rr = rng((r.seed ?? 1) + 3);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, x = Math.cos(a) * R, z = Math.sin(a) * R;
      const big = Math.pow(1 - Math.abs(fb(i * 0.12, 3.1)), 1.6);
      const peak = i % 2 ? 1 : 0.5 + rr() * 0.15; // zigue-zague: picos e vales
      const k = clamp((0.25 + 0.75 * big) * peak * (0.85 + 0.3 * rr()));
      const h = H * k;
      pos.push(x, (r.y ?? 0) - 3, z, x, (r.y ?? 0) + h, z);
      col.push(base.r, base.g, base.b);
      const c = snow && k > snowLine ? snow : top;
      col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < n; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [JSON.stringify(r), style.grade]);
  return <mesh geometry={geo}><Mat color="#ffffff" vertexColors doubleSide /></mesh>;
};

/** Mar de verdade: malha com ondas por soma de senos, cristas claras e correnteza (o barco parece andar). */
const Sea: React.FC<{ w: any; frame: number }> = ({ w, frame }) => {
  const style = useContext(StyleCtx);
  const pal = useContext(PaletteCtx);
  const ref = useRef<THREE.BufferGeometry>(null);
  const size = w.gridSize ?? 110, seg = w.seg ?? 72, amp = w.waves ?? 0.07, flow = w.flow ?? 0.9;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, [size, seg]);
  const deep = useMemo(() => gradeColor(resolveColor(w.color ?? "#2b7ea6", pal), style.grade), [w.color, style.grade]);
  const crest = useMemo(() => deep.clone().lerp(new THREE.Color("#e8f6f8"), 0.75), [deep]);
  useLayoutEffect(() => {
    const g = ref.current; if (!g) return;
    const t = frame / 30, p = g.attributes.position, c = g.attributes.color as THREE.BufferAttribute;
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - t * flow;
      const h = Math.sin(x * 0.55 + z * 0.8 + t * 1.5) + 0.6 * Math.sin(x * -1.1 + z * 1.4 + t * 2.2) + 0.32 * Math.sin(x * 2.3 + z * 1.9 - t * 3.1);
      p.setY(i, h * amp);
      tmp.copy(deep).lerp(crest, clamp((h - 0.75) / 1.1) * 0.9);
      c.setXYZ(i, tmp.r, tmp.g, tmp.b);
    }
    p.needsUpdate = true; c.needsUpdate = true;
    g.computeVertexNormals();
  });
  return (
    <group position={[0, w.y ?? 0, 0]}>
      <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w.size ?? 200, w.size ?? 200, 1, 1]} />
        <Mat color={w.color ?? "#2b7ea6"} />
      </mesh>
      <mesh><primitive ref={ref} object={geo} attach="geometry" /><Mat color="#ffffff" vertexColors tex="water" texRep={18} /></mesh>
    </group>
  );
};

const LOW = new Set(["grass", "flower", "mushroom", "fern", "reed", "coral", "stump"]);
/** Raio aproximado (em escala 1) que cada prop ocupa no chão: usado no espaçamento. */
const FOOT: Record<string, number> = { pine: 0.9, tree: 1.0, birch: 0.55, bush: 0.6, rock: 0.8, log: 0.9, stump: 0.3, mountain: 5, fern: 0.4, mushroom: 0.2, grass: 0.12, flower: 0.1, reed: 0.15 };

const Particles: React.FC<{ p: any; frame: number }> = ({ p, frame }) => {
  const [ax, ay, az] = p.area ?? [20, 8, 20];
  const seedArr = useMemo(() => {
    const r = rng(77), arr: number[] = [];
    for (let i = 0; i < p.count; i++) arr.push(r(), r(), r());
    return arr;
  }, [p.count]);
  const positions = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = seedArr[i * 3], v = seedArr[i * 3 + 1], w = seedArr[i * 3 + 2];
    let x = (u - 0.5) * ax, y = v * ay, z = (w - 0.5) * az;
    const t = frame / 30;
    switch (p.kind) {
      case "snow": y = ((v * ay) - t * 0.9 * (0.6 + u)) % ay; if (y < 0) y += ay; x += Math.sin(t * 0.8 + w * 9) * 0.4; break;
      case "spray": y = (v * ay + t * 2.2 * (0.5 + u)) % ay; x += Math.sin(t * 2 + w * 9) * 0.5; break;
      case "embers": y = (v * ay + t * 1.1 * (0.4 + u)) % ay; x += Math.sin(t * 1.5 + w * 7) * 0.35; z += Math.cos(t * 1.1 + u * 9) * 0.3; break;
      case "rain": y = ((v * ay) - t * 9) % ay; if (y < 0) y += ay; break;
      case "bubbles": y = ((v * ay) + t * 0.8 * (0.5 + u)) % ay; x += Math.sin(t * 1.2 + w * 9) * 0.25; break;
      case "fireflies": x += Math.sin(t * 0.7 + u * 20) * 0.8; y = 0.5 + v * ay * 0.5 + Math.sin(t * 1.3 + w * 9) * 0.3; z += Math.cos(t * 0.6 + v * 20) * 0.8; break;
      default: x += Math.sin(t * 0.3 + u * 20) * 0.6; y = v * ay + Math.sin(t * 0.4 + w * 9) * 0.3;
    }
    positions.set([x, y, z], i * 3);
  }
  const color = p.color ?? (p.kind === "embers") ? (p.color ?? "#ffa040") : p.kind === "fireflies" ? "#ffe97a" : p.kind === "bubbles" ? "#d8fbff" : p.kind === "rain" ? "#b9d3ff" : "#ffffff";
  const size = p.kind === "snow" ? 5 : p.kind === "fireflies" ? 6 : 4;
  return (
    <points frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={positions} count={p.count} itemSize={3} /></bufferGeometry>
      <pointsMaterial color={color} size={size} sizeAttenuation={false} fog={false} transparent opacity={0.9} />
    </points>
  );
};

/** Cenário completo: céu, névoa, terreno, água, scatter procedural, props fixos e partículas. */
export const Scenario: React.FC<{ scenario: any; style: any; frame: number; extraProps?: any[]; particles?: any }> = ({ scenario, style, frame, extraProps, particles }) => {
  const sky = scenario.sky ?? style.sky;
  const fog = scenario.fog ?? style.fog;
  const g = scenario.ground ?? { size: 100, seg: 30, amp: 1, flatRadius: 6, seed: 1 };
  const height = useMemo(() => makeHeight(g), [g.seed, g.amp, g.flatRadius]);
  const items = useMemo(() => {
    const out: any[] = [];
    const placed: { x: number; z: number; r: number; tall: boolean }[] = [];
    const wy = scenario.water?.y;
    (scenario.scatter ?? []).forEach((rule: any, ri: number) => {
      const r = rng((rule.seed ?? 1) * 100 + ri);
      const smart = rule.cluster || rule.spacing !== undefined || rule.slopeMax !== undefined;
      if (!smart) { // caminho clássico: preserva cenários e episódios existentes
        for (let i = 0; i < rule.count; i++) {
          const ang = r() * Math.PI * 2;
          const rad = rule.ring[0] + r() * (rule.ring[1] - rule.ring[0]);
          const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
          const s = rule.scale[0] + r() * (rule.scale[1] - rule.scale[0]);
          out.push({ kind: rule.kind, pos: [x, rule.y ?? height(x, z), z], scale: s, rotY: r() * 360, colors: rule.colors, snowcap: rule.snowcap, seed: i + ri * 100 });
        }
        return;
      }
      const tall = !LOW.has(rule.kind), rad0 = FOOT[rule.kind] ?? 0.5, gap = rule.spacing ?? 1;
      const centers = rule.cluster ? Array.from({ length: rule.cluster.n ?? 4 }, () => {
        const a = r() * Math.PI * 2, d = rule.ring[0] + r() * (rule.ring[1] - rule.ring[0]);
        return [Math.cos(a) * d, Math.sin(a) * d];
      }) : null;
      const spread = rule.cluster?.spread ?? 5;
      let n = 0;
      for (let tries = 0; n < rule.count && tries < rule.count * 40; tries++) {
        let x: number, z: number;
        if (centers) {
          const c = centers[Math.floor(r() * centers.length)];
          x = c[0] + (r() + r() + r() - 1.5) * spread * 1.3; z = c[1] + (r() + r() + r() - 1.5) * spread * 1.3;
        } else {
          const ang = r() * Math.PI * 2, d = rule.ring[0] + r() * (rule.ring[1] - rule.ring[0]);
          x = Math.cos(ang) * d; z = Math.sin(ang) * d;
        }
        const d = Math.hypot(x, z);
        if (d < rule.ring[0] || d > rule.ring[1]) continue;
        const y = rule.y ?? height(x, z);
        if (rule.slopeMax !== undefined && rule.y === undefined) {
          const sl = Math.hypot(height(x + 0.8, z) - y, height(x, z + 0.8) - y) / 0.8;
          if (sl > rule.slopeMax) continue;
        }
        if (wy !== undefined && rule.avoidWater !== false && y < wy + 0.15) continue;
        const s = rule.scale[0] + r() * (rule.scale[1] - rule.scale[0]);
        const fr = rad0 * s * gap;
        if (placed.some((p) => p.tall === tall && Math.hypot(p.x - x, p.z - z) < fr + p.r)) continue;
        placed.push({ x, z, r: fr, tall });
        out.push({ kind: rule.kind, pos: [x, y, z], scale: [s, s * (0.9 + r() * 0.25), s], rotY: r() * 360, colors: rule.colors, snowcap: rule.snowcap, seed: n + ri * 100 });
        n++;
      }
    });
    return out;
  }, [scenario.id]);
  const pt = particles ?? scenario.particles;
  return (
    <>
      {sky && <Sky sky={sky} />}
      {fog && <fog attach="fog" args={[gradeColor(fog.color, style.grade).getHex(), fog.near, fog.far]} />}
      {(scenario.ridges ?? []).map((rg: any, i: number) => <Ridge key={"r" + i} r={rg} />)}
      <Ground g={g} height={height} />
      {scenario.water && scenario.water.waves ? <Sea w={scenario.water} frame={frame} /> : scenario.water && (
        <mesh position={[0, scenario.water.y ?? 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[scenario.water.size ?? 200, scenario.water.size ?? 200, 1, 1]} />
          <Mat color={scenario.water.color ?? "#3b8fb5"} opacity={scenario.water.opacity ?? 0.8} />
        </mesh>
      )}
      {items.map((it, i) => <Prop key={i} spec={it} frame={frame} seed={it.seed} />)}
      {(scenario.props ?? []).map((p: any, i: number) => <Prop key={"p" + i} spec={p} frame={frame} seed={i} />)}
      {(extraProps ?? []).map((p: any, i: number) => <Prop key={"x" + i} spec={p} frame={frame} seed={i + 50} />)}
      {pt && <Particles p={pt} frame={frame} />}
    </>
  );
};
