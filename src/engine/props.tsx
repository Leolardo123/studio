import React, { useContext, useMemo } from "react";
import { buildFlora, FLORA_KINDS, mergeParts } from "./flora";
import { Mat, Part } from "./geo";
import { PaletteCtx, StyleCtx } from "./context";
import { resolveColor, deg, ease } from "./util";
import { Weather, WEATHER_KINDS } from "./weather";

export type PropSpec = {
  kind: string; pos?: number[]; scale?: number | number[]; rotY?: number;
  colors?: string[]; snowcap?: boolean; sway?: number;
  orbit?: number; count?: number; from?: number[]; to?: number[];
  [extra: string]: any;
};

/** Gerador procedural de props low-poly. Cada kind monta peças simples (caixas, cones, icosaedros de detalhe 0). */
/** Movimento de prop: `keys: [{f, pos?, rotY?, scale?, ease?}]` (trajeto por keyframes) e
 *  Nos keys, `crumple` (camisa) também interpola: a roupa vai ficando lisa.
 *  `osc: {amp:[x,y,z], period, phase?, rotY?, from?, to?}` (vaivém periódico, ex.: o ferro deslizando no compasso do clip "iron"). */
const animate = (spec: PropSpec, frame: number): PropSpec => {
  if (!spec.keys?.length && !spec.osc) return spec;
  let pos = (spec.pos ?? [0, 0, 0]) as number[], rotY = spec.rotY ?? 0, scale: any = spec.scale ?? 1, crumple = spec.crumple;
  const K = spec.keys as any[] | undefined;
  if (K?.length) {
    const ks = [...K].sort((a, b) => a.f - b.f);
    const at = (k: any) => ({ pos: k.pos ?? pos, rotY: k.rotY ?? rotY, scale: k.scale ?? scale, crumple: k.crumple ?? crumple });
    if (frame <= ks[0].f) ({ pos, rotY, scale, crumple } = at(ks[0]));
    else if (frame >= ks[ks.length - 1].f) ({ pos, rotY, scale, crumple } = at(ks[ks.length - 1]));
    else {
      const i = ks.findIndex((k, n) => n < ks.length - 1 && frame >= k.f && frame < ks[n + 1].f);
      const a = at(ks[i]), b = at(ks[i + 1]);
      const u = ease(ks[i + 1].ease ?? "inOut", (frame - ks[i].f) / Math.max(1, ks[i + 1].f - ks[i].f));
      pos = a.pos.map((x: number, j: number) => x + (b.pos[j] - x) * u);
      rotY = a.rotY + (b.rotY - a.rotY) * u;
      scale = typeof a.scale === "number" && typeof b.scale === "number" ? a.scale + (b.scale - a.scale) * u : b.scale;
      if (a.crumple != null && b.crumple != null) crumple = a.crumple + (b.crumple - a.crumple) * u;
    }
  }
  const o = spec.osc;
  if (o) {
    // Janela opcional [from, to] (frames) com entrada/saída suave de 8 frames.
    const env = Math.min(1, Math.max(0, (frame - (o.from ?? -1e9)) / 8), Math.max(0, ((o.to ?? 1e9) - frame) / 8));
    const w = env * Math.sin(((frame + (o.phase ?? 0)) / Math.max(1, o.period ?? 24)) * Math.PI * 2);
    const amp = o.amp ?? [0, 0, 0];
    pos = pos.map((x: number, j: number) => x + (amp[j] ?? 0) * w);
    rotY += (o.rotY ?? 0) * w;
  }
  return { ...spec, pos, rotY, scale, crumple };
};

export const Prop: React.FC<{ spec: PropSpec; frame: number; seed?: number }> = ({ spec: rawSpec, frame, seed = 0 }) => {
  const spec = animate(rawSpec, frame);
  const pal = useContext(PaletteCtx);
  const style = useContext(StyleCtx);
  const isFlora = FLORA_KINDS.has(spec.kind);
  // Props de flora/rocha: um único mesh com cor por vértice, gerado uma vez por (kind, seed, cores, grade).
  const merged = useMemo(() => {
    if (!isFlora) return null;
    const snow = spec.kind === "mountain" ? spec.snowcap !== false : !!spec.snowcap;
    const sm = !!style.render?.smoothShading;
    const parts = buildFlora(spec.kind, seed + 1, spec.colors ?? [], snow, (c) => resolveColor(c, pal), sm);
    return mergeParts(parts, style.grade, seed + 1, spec.kind === "mountain" ? 0.12 : 0.26, sm);
  }, [spec.kind, seed, JSON.stringify(spec.colors), spec.snowcap, JSON.stringify(style.grade), JSON.stringify(pal), !!style.render?.smoothShading]);
  const col = (i: number, def: string) => resolveColor(spec.colors?.[i] ?? def, pal);
  const sc = Array.isArray(spec.scale) ? spec.scale : [spec.scale ?? 1, spec.scale ?? 1, spec.scale ?? 1];
  const swayAmt = spec.sway ?? 0.012;
  const sway = Math.sin(frame / 38 + seed * 1.7) * swayAmt;
  const P = (p: any, c: string) => <Part spec={p} color={c} />;
  let body: React.ReactNode = null;
  if (WEATHER_KINDS.has(spec.kind)) return <Weather spec={spec} frame={frame} seed={seed} />;
  if (merged) {
    const k = ({ pine: 1, tree: 1, birch: 1, grass: 2, flower: 2, reed: 4, coral: 1.5 } as Record<string, number>)[spec.kind] ?? 0;
    return (
      <group position={(spec.pos as any) ?? [0, 0, 0]} rotation={[0, deg(spec.rotY ?? 0), 0]} scale={sc as any}>
        <group rotation={[0, 0, sway * k]}>
          <mesh geometry={merged} castShadow receiveShadow><Mat color="#ffffff" vertexColors /></mesh>
        </group>
      </group>
    );
  }

  switch (spec.kind) {
    case "cloud": {
      const d = style.render?.smoothShading ? 2 : 0; // nuvens redondas e fofas no estilo N64
      body = (<group position={[Math.sin(frame / 400 + seed) * 1.5, 0, 0]}>
        {P({ geo: "ico", size: [1, d], pos: [0, 0, 0], scale: [1.4, 0.75, 1], emissive: true }, "#ffffff")}
        {P({ geo: "ico", size: [0.75, d], pos: [1.1, -0.1, 0.2], scale: [1.2, 0.75, 1], emissive: true }, "#ffffff")}
        {P({ geo: "ico", size: [0.65, d], pos: [-1.05, -0.1, 0], scale: [1.2, 0.75, 1], emissive: true }, "#ffffff")}
        {P({ geo: "ico", size: [0.7, d], pos: [0.3, 0.45, 0], scale: [1.1, 0.8, 1], emissive: true }, "#ffffff")}
      </group>); break;
    }
    case "palm": {
      const s2 = Math.sin(frame / 22 + seed) * 0.05;
      const leaf = (a: number, tilt: number, i: number) => (
        <group key={i} position={[0.32, 3.15, 0]} rotation={[0, deg(a), deg(tilt) + s2]}>
          <mesh position={[0.65, 0, 0]} rotation={[0, 0, deg(-18)]} scale={[1, 0.06, 0.28]}><boxGeometry args={[1.4, 1, 1]} /><Mat color={col(0, "$foliage")} tex="leaf" /></mesh>
        </group>
      );
      body = (<group rotation={[0, 0, sway * 0.6]}>
        {P({ geo: "loft", sides: 6, tex: "rock", rings: [[0, 0.17, 0.17], [1.1, 0.12, 0.12, 0.03], [2.2, 0.1, 0.1, 0.14], [3.2, 0.08, 0.08, 0.32]] }, col(2, "$trunk"))}
        {[0, 60, 120, 180, 240, 300].map((a, i) => leaf(a, i % 2 ? -22 : -6, i))}
      </group>); break;
    }
    case "hut":
      body = (<group>
        {[[-.9, -.8], [.9, -.8], [-.9, .8], [.9, .8]].map(([x, z], i) => <React.Fragment key={i}>{P({ geo: "cyl", size: [0.06, 0.07, 0.9, 5], pos: [x, 0.45, z] }, col(2, "$trunk"))}</React.Fragment>)}
        {P({ geo: "box", size: [2.1, 0.08, 1.9], pos: [0, 0.92, 0], tex: "planks" }, col(2, "$trunk"))}
        {P({ geo: "box", size: [1.8, 0.85, 1.6], pos: [0, 1.38, 0], tex: "canvas" }, "#b89a63")}
        {P({ geo: "loft", sides: 4, tex: "leaf", rings: [[1.75, 1.75, 1.6], [2.8, 0.1, 0.1]] }, "#8a7a3e")}
      </group>); break;
    case "canoe":
      body = (<group>
        {P({ geo: "hull", tex: "planks", stations: [[-1.5, .03, .28, .34], [-1, .22, .08, .24], [0, .3, .02, .2], [1, .22, .08, .24], [1.5, .03, .28, .34]] }, col(2, "$trunk"))}
        {P({ geo: "cyl", size: [0.03, 0.03, 2.2, 4], pos: [0.9, 0.28, 0], rot: [90, 0, 0] }, "#9b7a50")}
      </group>); break;
    case "crate":
      body = (<group>{P({ geo: "box", size: [0.5, 0.5, 0.5], pos: [0, 0.25, 0], tex: "planks" }, "#9a7446")}</group>); break;
    case "barrel":
      body = (<group>{P({ geo: "loft", sides: 8, tex: "planks", rings: [[0, .19, .19], [.15, .24, .24], [.35, .24, .24], [.5, .19, .19]] }, "#8a6238")}
        {P({ geo: "cyl", size: [0.235, 0.235, 0.04, 8], pos: [0, 0.1, 0] }, "#3a3a3a")}{P({ geo: "cyl", size: [0.235, 0.235, 0.04, 8], pos: [0, 0.4, 0] }, "#3a3a3a")}</group>); break;
    case "sack":
      body = (<group>{P({ geo: "loft", sides: 7, tex: "cloth", rings: [[0, .2, .16], [.16, .26, .22], [.34, .2, .17], [.42, .06, .06], [.48, .09, .09]] }, "#a8894f")}</group>); break;
    case "gull": {
      const t = frame + seed * 13;
      const flap = Math.sin(t * 0.42) * 34;
      const R = spec.orbit ?? 4;
      const a = t * 0.018 + seed;
      const wing = (d: number) => (
        <group rotation={[0, 0, deg(d * flap)]}><mesh position={[d * 0.22, 0, 0]} scale={[0.44, 0.015, 0.14]}><boxGeometry /><Mat color="#f2f2f0" /></mesh>
          <mesh position={[d * 0.47, 0, -0.01]} scale={[0.1, 0.016, 0.09]}><boxGeometry /><Mat color="#3b3f46" /></mesh></group>
      );
      body = (<group position={[Math.cos(a) * R, Math.sin(t * 0.03) * 0.5, Math.sin(a) * R]} rotation={[0, -a, 0]}>
        <mesh scale={[0.1, 0.09, 0.34]}><boxGeometry /><Mat color="#f2f2f0" /></mesh>{wing(1)}{wing(-1)}
      </group>); break;
    }
    case "volley": {
      // Flechas em arco de "from" até "to", em ciclo: todas determinísticas.
      const n = spec.count ?? 8, from = spec.from ?? [-8, 1.5, -6], to = spec.to ?? [0, 0.8, 0];
      body = (<group>{Array.from({ length: n }, (_, i) => {
        const period = 34, u = ((frame + i * 11 + i * i * 3) % period) / period;
        const jx = Math.sin(i * 12.9) * 1.1, jz = Math.cos(i * 7.3) * 1.1;
        const x = from[0] + (to[0] + jx - from[0]) * u, z = from[2] + (to[2] + jz - from[2]) * u;
        const y = from[1] + (to[1] - from[1]) * u + 2.4 * 4 * u * (1 - u);
        const slope = Math.atan2((to[1] - from[1]) + 9.6 * (1 - 2 * u), Math.hypot(to[0] - from[0], to[2] - from[2]));
        const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
        return <group key={i} position={[x, y, z]} rotation={[0, yaw, 0]}><group rotation={[-slope, 0, 0]}><mesh scale={[0.03, 0.03, 0.75]}><boxGeometry /><Mat color="#2a1e12" /></mesh></group></group>;
      })}</group>); break;
    }
    case "wake": {
      // Rastro em V atrás do casco: tiras de espuma que pulsam com o frame.
      const strip = (i: number) => {
        const d = i / 6, wob = Math.sin(frame * 0.2 + i * 2.1) * 0.05, wid = 0.25 + d * 1.5;
        return [-1, 1].map((sg) => (
          <mesh key={`${i}${sg}`} position={[sg * (wid + wob), 0.015, -1.2 - d * 5.5]} rotation={[-Math.PI / 2, 0, sg * 0.28]} scale={[0.22 + d * 0.5, 0.7, 1]}>
            <planeGeometry /><Mat color="#eef8fa" opacity={0.75 - d * 0.6} tex="water" />
          </mesh>
        ));
      };
      body = <group>{[0, 1, 2, 3, 4, 5, 6].map(strip)}</group>; break;
    }
    case "flatiron": {
      // Sad iron: bloco de ferro fundido com cabo de madeira solta; origem na sola (y = 0).
      const metal = col(0, "#5c6168"), metalHi = col(1, "#878e96"), wood = col(2, "#6e4a2a");
      const back = spec.rotBack !== undefined ? spec.rotBack : -10; // degrau de trás, como os antigos
      body = (<group>
        {P({ geo: "box", size: [.16, .035, .3], pos: [0, .017, 0], rot: [back, 0, 0], color: metal }, metal)}
        {P({ geo: "loft", sides: 5, sq: .8, rings: [[.03, .06, .12], [.07, .085, .13], [.12, .08, .11], [.15, .04, .05]], color: metalHi }, metalHi)}
        {P({ geo: "box", size: [.018, .1, .03], pos: [0, .19, -.06], color: wood, tex: "planks" }, wood)}
        {P({ geo: "box", size: [.11, .024, .032], pos: [0, .245, -.045], rot: [12, 0, 0], color: wood, tex: "planks" }, wood)}
      </group>); break;
    }
    case "ironboard": {
      // Prancha de ferro: tábua estreita sobre pernas com travessas; origem no chão.
      const woodC = col(0, "#8a6b42"), padC = col(1, "#e8e0cc"), legC = col(2, "#4a5a70");
      const leg = (sx: number, sz: number, i: number) => P({ geo: "cyl", size: [.03, .034, .78, 5], pos: [sx * .17, .39, sz * .5], rot: [sz * 6, 0, sx * 4], color: legC }, legC);
      body = (<group>
        {P({ geo: "box", size: [.44, .05, 1.3], pos: [0, .76, 0], color: woodC, tex: "planks" }, woodC)}
        {P({ geo: "box", size: [.4, .03, 1.12], pos: [0, .79, 0], color: padC, tex: "cloth" }, padC)}
        {leg(-1, -1, 0)}{leg(1, -1, 1)}{leg(-1, 1, 2)}{leg(1, 1, 3)}
        {P({ geo: "box", size: [.3, .04, .06], pos: [0, .1, -.36], color: legC }, legC)}
        {P({ geo: "box", size: [.3, .04, .06], pos: [0, .1, .36], color: legC }, legC)}
      </group>); break;
    }
    case "steamiron": {
      // Ferro elétrico moderno: caixa de alumínio com cabo e mostrador; origem na sola. steam desenha jatos brancos.
      const baseC = col(0, "#c9ccd0"), accC = col(1, "#2266cc"), darkC = col(2, "#2a2f36");
      const jets = spec.steam ? [0, 1, 2].map((i) => {
        const rise = 0.35 + 0.2 * (((frame * 2 + i * 40) % 100) / 100);
        return (
          <mesh key={i} position={[-.05 + i * .05, .06 + rise * .45, 0]} scale={[.025, .001 + rise * .09, .025]}>
            <coneGeometry args={[1, 1, 5]} /><Mat color="#f2f8ff" />
          </mesh>
        );
      }) : null;
      body = (<group>
        {P({ geo: "box", size: [.16, .026, .27], pos: [0, .013, 0], color: baseC }, baseC)}
        {P({ geo: "box", size: [.13, .06, .2], pos: [0, .055, .01], color: accC }, accC)}
        {P({ geo: "box", size: [.035, .14, .03], pos: [0, .13, -.1], rot: [-16, 0, 0], color: darkC }, darkC)}
        {P({ geo: "box", size: [.09, .026, .05], pos: [0, .19, -.015], rot: [-16, 0, 0], color: darkC }, darkC)}
        {P({ geo: "cyl", size: [.025, .025, .03, 6], pos: [.05, .05, .09], rot: [90, 0, 0], color: "#e8b13a" }, "#e8b13a")}
        {jets}
      </group>); break;
    }
    case "eliron": {
      // Ferro elétrico antigo (1882-1920): corpo maciço de ferro, cabo de madeira; cord = cordão preto; base = base aquecida (sem cordão).
      const metal = col(0, "#4f555c"), hi = col(1, "#7b838c"), wood = col(2, "#6e4a2a");
      // Cordão: polilinha de segmentos que sai da traseira do ferro, corre rente à superfície e cai até o chão (drop/fall em unidades locais).
      const cd = spec.drop ?? 0.19, cf = spec.fall ?? 0.4;
      const pts: [number, number][] = [[.07, -.15], [.04, -.2], [.015, -.27], [.015, -cd], [-.02, -cd - .03], [-cf + .03, -cd - .04], [-cf + .012, -cd - .12], [-cf + .012, -cd - .4]];
      const cord = spec.cord ? pts.slice(0, -1).map(([y0, z0], i) => {
        const [y1, z1] = pts[i + 1], dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz);
        const ang = Math.atan2(-dy, dz) * 180 / Math.PI; // rotação em x que leva o eixo z até o segmento
        return <React.Fragment key={i}>{P({ geo: "box", size: [.022, .022, len + .012], pos: [0, (y0 + y1) / 2, (z0 + z1) / 2], rot: [ang, 0, 0], color: "#1c1c1c" }, "#1c1c1c")}</React.Fragment>;
      }) : null;
      const base = spec.base ? (<>
        {P({ geo: "box", size: [.26, .03, .42], pos: [0, -.0, 0], color: "#2b2b2f" }, "#2b2b2f")}
        <mesh position={[0, .018, .17]} scale={[.18, .01, .05]}><boxGeometry /><Mat color="#ff6a3a" emissive /></mesh>
      </>) : null;
      const y0 = spec.base ? .03 : 0;
      body = (<group>
        {base}
        <group position={[0, y0, 0]}>
          {P({ geo: "box", size: [.17, .03, .3], pos: [0, .015, 0], color: hi }, hi)}
          {P({ geo: "box", size: [.15, .08, .24], pos: [0, .07, -.02], color: metal }, metal)}
          {P({ geo: "box", size: [.1, .06, .1], pos: [0, .045, .16], rot: [0, 0, 0], color: metal }, metal)}
          {P({ geo: "box", size: [.13, .02, .2], pos: [0, .12, -.02], color: hi }, hi)}
          {P({ geo: "box", size: [.022, .12, .022], pos: [0, .18, -.11], color: wood, tex: "planks" }, wood)}
          {P({ geo: "box", size: [.022, .12, .022], pos: [0, .18, .07], color: wood, tex: "planks" }, wood)}
          {P({ geo: "box", size: [.04, .035, .24], pos: [0, .25, -.02], color: wood, tex: "planks" }, wood)}
          {cord}
        </group>
      </group>);
      break;
    }
    case "shirt": {
      // Camisa/pano sobre a prancha: crumple = quantidade de amassados (0 = lisa); origem na superfície.
      const cl = col(0, "#e9eef7"), sh = col(1, "#bcc7dc");
      const bumps = Array.from({ length: Math.round((spec.crumple ?? 0) * 9) }, (_, i) => {
        const a = Math.sin(i * 12.9) * .5, b = Math.cos(i * 7.7) * .5;
        return P({ geo: "box", size: [.07, .05 + (i % 3) * .015, .06], pos: [a * .32, .04, b * .8], rot: [i * 25, i * 40, i * 15], color: sh }, sh);
      });
      body = (<group>
        {P({ geo: "box", size: [.36, .012, .8], pos: [0, .008, 0], color: cl }, cl)}
        {P({ geo: "box", size: [.12, .014, .24], pos: [.0, .01, -.4], color: sh }, sh)}
        {bumps}
      </group>); break;
    }
    case "rack": {
      // Rack de servidores de IA: caixa escura com gavetas, LEDs piscando e cabos; origem no chão.
      const bodyC = col(0, "#23262e"), unitC = col(1, "#3a3f4a");
      const leds = [];
      for (let u = 0; u < 9; u++) for (let k = 0; k < 3; k++) {
        const c = ["#35ff6a", "#ffb02e", "#3fe0ff"][(Math.floor(frame / 7) + u * 2 + k) % 3];
        leds.push(<React.Fragment key={`${u}-${k}`}>{P({ geo: "box", size: [.05, .05, .03], pos: [-.2 + k * .1, .18 + u * .2, .315], color: c, emissive: true }, c)}</React.Fragment>);
      }
      body = (<group>
        {P({ geo: "box", size: [.7, 2.0, .62], pos: [0, 1.0, 0], color: bodyC }, bodyC)}
        {Array.from({ length: 9 }, (_, u) => <React.Fragment key={u}>{P({ geo: "box", size: [.62, .16, .04], pos: [0, .18 + u * .2, .31], color: unitC }, unitC)}</React.Fragment>)}
        {leds}
        {P({ geo: "cyl", size: [.03, .03, .8, 5], pos: [-.26, .45, .33], color: "#3a7ad8" }, "#3a7ad8")}{P({ geo: "cyl", size: [.03, .03, .7, 5], pos: [.0, .4, .33], color: "#d8a43a" }, "#d8a43a")}{P({ geo: "cyl", size: [.03, .03, .8, 5], pos: [.26, .45, .33], color: "#3ac86a" }, "#3ac86a")}
      </group>); break;
    }
    case "gpu": {
      // Placa de vídeo de IA: placa verde, carenagem escura, dois ventiladores e contatos dourados.
      const spin = (frame * 14) % 360;
      body = (<group>
        {P({ geo: "box", size: [1.3, .07, .6], pos: [0, .04, 0], color: "#1f6a3a" }, "#1f6a3a")}
        {P({ geo: "box", size: [1.2, .2, .56], pos: [0, .17, 0], color: "#23262e" }, "#23262e")}
        {[-.3, .3].map((x, i) => <React.Fragment key={i}>{P({ geo: "cyl", size: [.23, .23, .05, 12], pos: [x, .29, 0], color: "#4a4f5a" }, "#4a4f5a")}{[0, 60, 120].map((a, j) => <React.Fragment key={j}>{P({ geo: "box", size: [.4, .03, .06], pos: [x, .32, 0], rot: [0, a + spin * (i ? -1 : 1), 0], color: "#9aa2ac" }, "#9aa2ac")}</React.Fragment>)}</React.Fragment>)}
        {P({ geo: "box", size: [.55, .04, .1], pos: [-.2, -.0, .36], color: "#e8b53a", emissive: true }, "#e8b53a")}
        {P({ geo: "box", size: [.26, .05, .02], pos: [.45, .2, .29], color: "#76ff3a", emissive: true }, "#76ff3a")}
      </group>); break;
    }
    case "turbine": {
      // Turbina a gás (geradora): corpo cilíndrico, entrada, chaminé alta e fumaça subindo.
      const puffs = [0, 1, 2, 3, 4].map((i) => { const ph = ((frame * 0.012 + i * 0.2) % 1); return (
        <mesh key={i} position={[.6, 2.3 + ph * 3.2, 0]} scale={[.4 + ph * .9, .35 + ph * .8, .4 + ph * .9]}><icosahedronGeometry args={[1, 0]} /><Mat color={ph < .5 ? "#6a6a72" : "#b0b0b8"} opacity={1 - ph * .6} /></mesh>); });
      body = (<group>
        {P({ geo: "cyl", size: [.55, .55, 2.2, 10], pos: [0, .75, 0], rot: [0, 0, 90], color: "#7a8288" }, "#7a8288")}
        {P({ geo: "cone", size: [.5, .6, 10], pos: [-1.35, .75, 0], rot: [0, 0, 90], color: "#4a525a" }, "#4a525a")}
        {P({ geo: "cyl", size: [.28, .34, 2.2, 8], pos: [.6, 1.9, 0], color: "#5a6268" }, "#5a6268")}
        {P({ geo: "box", size: [2.4, .2, 1.1], pos: [0, .1, 0], color: "#3a3f46" }, "#3a3f46")}
        {P({ geo: "box", size: [.8, .3, .04], pos: [-.2, .85, .56], color: "#ffd93b" }, "#ffd93b")}
        {puffs}
      </group>); break;
    }
    case "meter": {
      // Medidor de energia de parede: mostrador com ponteiro (val 0..1), zona vermelha.
      const v = Math.max(0, Math.min(1, spec.val ?? 0.4)), a = -135 + v * 270;
      body = (<group>
        {P({ geo: "box", size: [1.1, 1.1, .16], pos: [0, .55, 0], color: "#ece8e0" }, "#ece8e0")}
        {P({ geo: "cyl", size: [.42, .42, .04, 16], pos: [0, .6, .1], rot: [90, 0, 0], color: "#fffbe8" }, "#fffbe8")}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const r = ((-135 + i * 33.75) * Math.PI) / 180, c = i > 5 ? "#c9302c" : "#222222"; return <React.Fragment key={i}>{P({ geo: "box", size: [.04, .1, .02], pos: [Math.sin(r) * .34, .6 + Math.cos(r) * .34, .13], rot: [0, 0, -(-135 + i * 33.75)], color: c }, c)}</React.Fragment>; })}
        <group position={[0, .6, .14]} rotation={[0, 0, (-a * Math.PI) / 180 + (v > .9 ? Math.sin(frame * 1.7) * .06 : 0)]}>{P({ geo: "box", size: [.04, .4, .02], pos: [0, .2, 0], color: "#c9302c" }, "#c9302c")}</group>
        {P({ geo: "box", size: [.9, .16, .02], pos: [0, .12, .1], color: "#222222" }, "#222222")}
      </group>); break;
    }
    case "torch": {
      // Tocha de desenho animado: cabo de madeira e chama laranja piscando.
      const k = 1 + Math.sin(frame * 0.6 + (seed || 0)) * 0.18;
      body = (<group>
        {P({ geo: "cyl", size: [.04, .05, 1.1, 5], pos: [0, .55, 0], color: "#7a5a32" }, "#7a5a32")}
        <group position={[0, 1.2, 0]} scale={[1, k, 1]}>{P({ geo: "cone", size: [.14, .42, 5], pos: [0, .2, 0], color: "#ff7a2a", emissive: true }, "#ff7a2a")}{P({ geo: "cone", size: [.08, .26, 5], pos: [0, .15, 0], color: "#ffd93b", emissive: true }, "#ffd93b")}</group>
      </group>); break;
    }
    case "pitchfork": {
      body = (<group>
        {P({ geo: "cyl", size: [.035, .04, 1.3, 5], pos: [0, .65, 0], color: "#7a5a32" }, "#7a5a32")}
        {P({ geo: "box", size: [.36, .04, .04], pos: [0, 1.32, 0], color: "#8a939c" }, "#8a939c")}
        {[-.16, 0, .16].map((x, i) => <React.Fragment key={i}>{P({ geo: "box", size: [.035, .3, .035], pos: [x, 1.48, 0], color: "#8a939c" }, "#8a939c")}</React.Fragment>)}
      </group>); break;
    }
    case "placard": {
      body = (<group>
        {P({ geo: "cyl", size: [.03, .03, 1.2, 5], pos: [0, .6, 0], color: "#7a5a32" }, "#7a5a32")}
        {P({ geo: "box", size: [.9, .6, .05], pos: [0, 1.3, 0], color: col(0, "#f4f0e0") }, col(0, "#f4f0e0"))}
        {P({ geo: "box", size: [.7, .12, .06], pos: [0, 1.4, .01], color: "#c9302c" }, "#c9302c")}{P({ geo: "box", size: [.5, .1, .06], pos: [0, 1.2, .01], color: "#222222" }, "#222222")}
      </group>); break;
    }
    case "stove": {
      // Fogão a lenha do séc. XIX: caixa escura com porta, pé e chaminé; origem no chão.
      const ironC = col(0, "#3a3f46"), pipeC = col(1, "#4a4f56"), emberC = col(2, "#ff8a3d");
      body = (<group>
        {P({ geo: "box", size: [.7, .5, .5], pos: [0, .32, 0], color: ironC }, ironC)}
        {P({ geo: "box", size: [.78, .06, .58], pos: [0, .585, 0], color: pipeC }, pipeC)}
        {P({ geo: "box", size: [.34, .24, .02], pos: [0, .3, .26], color: "#24282e" }, "#24282e")}
        {P({ geo: "cyl", size: [.09, .09, .5, 6], pos: [.16, .85, -.05], color: pipeC }, pipeC)}
        <mesh position={[0, .3, .272]} scale={[.2, .12, 1]}><icosahedronGeometry args={[1, 0]} /><Mat color={emberC} emissive /></mesh>
        {P({ geo: "box", size: [.6, .04, .4], pos: [0, .1, 0], color: "#2a2530" }, "#2a2530")}
      </group>); break;
    }
    case "bonds": {
      // Cadeias de celulose (duas fileiras de nós) com pontes de hidrogênio cruzadas.
      // heat: 0 = pontes intactas; 1 = pontes abertas (vermelhas e separadas). len: nós de cada cadeia.
      const beadC = col(0, "#5f9be0"), barC = col(1, "#ffa040"), hotC = col(2, "#ff5d4d");
      const n = spec.len ?? 6; const pitch = .34, half = ((n - 1) * pitch) / 2;
      const jig = (i: number) => Math.sin(frame * 0.24 + i * 1.9) * (spec.heat ? 0.04 : 0.014);
      const nodes = [];
      for (let i = 0; i < n; i++) {
        nodes.push(P({ geo: "box", size: [.17, .17, .17], pos: [i * pitch - half, 0, -.13], color: beadC }, beadC));
        nodes.push(P({ geo: "box", size: [.17, .17, .17], pos: [i * pitch - half, 0, .13], color: beadC }, beadC));
      }
      for (let i = 0; i < n - 1; i++) {
        const broken = !!spec.heat && (i + (spec.brokenOffset ?? 0)) % 3 === 1;
        if (broken) {
          nodes.push(P({ geo: "box", size: [.07, .07, .1], pos: [i * pitch + pitch / 2 - half, .02 + jig(i), -.08], rot: [18, 0, 12], color: hotC, emissive: true }, hotC));
          nodes.push(P({ geo: "box", size: [.07, .07, .1], pos: [i * pitch + pitch / 2 - half, -.02 - jig(i), .08], rot: [-18, 0, -12], color: hotC, emissive: true }, hotC));
        } else {
          nodes.push(P({ geo: "box", size: [.06, .06, .26], pos: [i * pitch + pitch / 2 - half, jig(i), 0], color: barC, emissive: !!spec.heat }, barC));
        }
      }
      body = <group>{nodes}</group>; break;
    }
    default:
      body = P({ geo: "box", size: [0.4, 0.4, 0.4], pos: [0, 0.2, 0] }, "#ff00ff");
  }
  return (
    <group position={(spec.pos as any) ?? [0, 0, 0]} rotation={[0, deg(spec.rotY ?? 0), 0]} scale={sc as any}>
      {body}
    </group>
  );
};
