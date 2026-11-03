import React, { useContext, useMemo } from "react";
import { buildFlora, FLORA_KINDS, mergeParts } from "./flora";
import { Mat, Part } from "./geo";
import { PaletteCtx, StyleCtx } from "./context";
import { resolveColor, deg } from "./util";
import { Weather, WEATHER_KINDS } from "./weather";

export type PropSpec = {
  kind: string; pos?: number[]; scale?: number | number[]; rotY?: number;
  colors?: string[]; snowcap?: boolean; sway?: number;
  orbit?: number; count?: number; from?: number[]; to?: number[];
  [extra: string]: any;
};

/** Gerador procedural de props low-poly. Cada kind monta peças simples (caixas, cones, icosaedros de detalhe 0). */
export const Prop: React.FC<{ spec: PropSpec; frame: number; seed?: number }> = ({ spec, frame, seed = 0 }) => {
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
    default:
      body = P({ geo: "box", size: [0.4, 0.4, 0.4], pos: [0, 0.2, 0] }, "#ff00ff");
  }
  return (
    <group position={(spec.pos as any) ?? [0, 0, 0]} rotation={[0, deg(spec.rotY ?? 0), 0]} scale={sc as any}>
      {body}
    </group>
  );
};
