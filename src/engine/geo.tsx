import React, { useContext, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FrameCtx, StyleCtx } from "./context";
import { getTexture, hullGeometry, loftGeometry } from "./mesh";
import { deg, gradeColor, resolveColor } from "./util";

export type PartSpec = {
  joint?: string; geo: string; size: number[]; seg?: number;
  pos?: number[]; rot?: number[]; scale?: number[]; color: string;
  blink?: boolean; talk?: boolean; emissive?: boolean;
  /** loft: anéis [y, rx, rz, ox, oz]; hull: balizas [z, meia-boca, yQuilha, yBorda]; sq<1 = seção mais quadrada. */
  rings?: number[][]; sides?: number; sq?: number; stations?: number[][];
  /** Textura procedural (planks, canvas, cloth, skin, sand, rock, leaf, water) e repetição. */
  tex?: string; texRep?: number;
  /** cloth: size [l, a], seg [nx, ny]; pin "top" (vela) ou "left" (bandeira); bulge = barriga; wave = ondulação. */
  pin?: string; bulge?: number; wave?: number; doubleSide?: boolean;
  /** mesh: malha própria (importada de um modelo). v = xyz achatado, t = índices de triângulos, cols = cores ("$token" ou hex), ci = índice de cor por triângulo. Facetada, uma cor por face. */
  mesh?: { v: number[]; t: number[]; cols: string[]; ci: number[] };
};

/** Pano animado: a posição de cada vértice é função só do frame, então o render é determinístico. */
const Cloth: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const frame = useContext(FrameCtx);
  const ref = useRef<THREE.BufferGeometry>(null);
  const [w, h] = spec.size;
  const nx = spec.size[2] ?? 6, ny = spec.size[3] ?? 5;
  const bulge = spec.bulge ?? 0, wave = spec.wave ?? 0.03, flag = spec.pin === "left";
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, nx, ny), [w, h, nx, ny]);
  useLayoutEffect(() => {
    const g = ref.current; if (!g) return;
    const p = g.attributes.position, t = frame / 30;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h; // v=0 no topo
      const free = flag ? u : v; // 0 = preso ao mastro/verga
      const belly = bulge * Math.sin(Math.PI * Math.min(1, u)) * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08));
      const ripple = wave * free * (Math.sin(u * 7 - t * (flag ? 13 : 4.5)) + 0.6 * Math.sin(v * 9 + u * 4 - t * (flag ? 9 : 3.1)));
      p.setZ(i, belly * (1 + 0.1 * Math.sin(t * 1.7)) + ripple);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  });
  return <primitive ref={ref} object={geo} attach="geometry" />;
};

const Built: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const g = useMemo(
    () => (spec.geo === "hull" ? hullGeometry(spec.stations!) : loftGeometry(spec.rings!, spec.sides ?? 6, spec.sq ?? 1)),
    [spec]
  );
  return <primitive object={g} attach="geometry" />;
};

/** Malha importada: sem índice (cada triângulo com seus vértices) para que a cor seja por face e o sombreamento, facetado. */
const MeshGeo: React.FC<{ spec: PartSpec; palette?: Record<string, string> }> = ({ spec, palette }) => {
  const style = useContext(StyleCtx);
  const g = useMemo(() => {
    const { v, t, cols, ci } = spec.mesh!;
    const pos = new Float32Array(t.length * 3), col = new Float32Array(t.length * 3);
    const c = new THREE.Color();
    const cache = cols.map((k) => { c.set(gradeColor(resolveColor(k, palette ?? {}), style.grade)); return [c.r, c.g, c.b]; });
    for (let f = 0; f < t.length / 3; f++) {
      const rgb = cache[ci[f] ?? 0] ?? [1, 1, 1];
      for (let k = 0; k < 3; k++) {
        const vi = t[f * 3 + k] * 3, o = (f * 3 + k) * 3;
        pos[o] = v[vi]; pos[o + 1] = v[vi + 1]; pos[o + 2] = v[vi + 2];
        col[o] = rgb[0]; col[o + 1] = rgb[1]; col[o + 2] = rgb[2];
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  }, [spec, palette, style.grade]);
  return <primitive object={g} attach="geometry" />;
};

const Geometry: React.FC<{ geo: string; size: number[]; seg?: number; spec: PartSpec; palette?: Record<string, string> }> = ({ geo, size, seg, spec, palette }) => {
  const s = size;
  switch (geo) {
    case "loft": case "hull": return <Built spec={spec} />;
    case "cloth": return <Cloth spec={spec} />;
    case "mesh": return <MeshGeo spec={spec} palette={palette} />;
    case "box": return <boxGeometry args={[s[0], s[1], s[2]]} />;
    case "cone": return <coneGeometry args={[s[0], s[1], s[2] ?? seg ?? 6]} />;
    case "cyl": return <cylinderGeometry args={[s[0], s[1], s[2], s[3] ?? seg ?? 6]} />;
    case "ico": return <icosahedronGeometry args={[s[0], s[1] ?? seg ?? 0]} />;
    case "octa": return <octahedronGeometry args={[s[0], s[1] ?? 0]} />;
    case "tetra": return <tetrahedronGeometry args={[s[0], s[1] ?? 0]} />;
    case "sphere": { const n = seg ?? 7; return <sphereGeometry args={[s[0], n, Math.max(4, n - 2)]} />; }
    case "plane": return <planeGeometry args={[s[0], s[1]]} />;
    default: return <boxGeometry args={[0.2, 0.2, 0.2]} />;
  }
};

/** Material low-poly: flat shading (padrão) ou toon, com o grade do estilo aplicado. */
export const Mat: React.FC<{ color: string; emissive?: boolean; opacity?: number; vertexColors?: boolean; tex?: string; texRep?: number; doubleSide?: boolean }> = ({ color, emissive, opacity, vertexColors, tex, texRep, doubleSide }) => {
  const style = useContext(StyleCtx);
  const c = vertexColors ? undefined : gradeColor(color, style.grade);
  const common: any = { color: c, transparent: opacity !== undefined && opacity < 1, opacity: opacity ?? 1, vertexColors: !!vertexColors };
  if (tex) common.map = getTexture(tex, texRep ?? 1, style.render?.texFilter === "linear");
  if (doubleSide) common.side = THREE.DoubleSide;
  if (emissive && c) { common.emissive = c; common.emissiveIntensity = 0.8; }
  // Vertex snapping (PS1): cada vértice é arredondado para a grade de pixels da resolução interna.
  const res: number[] | undefined = style._res;
  const snap = !!(style.render?.vertexSnap && res);
  const extra: any = snap
    ? {
        onBeforeCompile: (shader: any) => {
          shader.vertexShader = shader.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
             { vec2 g = vec2(${res![0].toFixed(1)}, ${res![1].toFixed(1)}) * 0.5;
               gl_Position.xy = floor(gl_Position.xy / gl_Position.w * g + 0.5) / g * gl_Position.w; }`
          );
        },
        customProgramCacheKey: () => `snap${res![0]}x${res![1]}`,
      }
    : {};
  if (style.material === "toon") return <meshToonMaterial {...common} />;
  if (style.material === "ps1") return <meshLambertMaterial {...common} {...extra} />;
  if (style.material === "n64") return <meshLambertMaterial {...common} {...extra} />;
  return <meshStandardMaterial {...common} {...extra} flatShading roughness={1} metalness={0} />;
};

/** Uma peça (mesh) de rig ou de prop. */
export const Part: React.FC<{ spec: PartSpec; color: string; scaleMul?: number[]; palette?: Record<string, string> }> = ({ spec, color, scaleMul, palette }) => {
  const r = spec.rot ?? [0, 0, 0];
  const sc = spec.scale ?? [1, 1, 1];
  const m = scaleMul ?? [1, 1, 1];
  return (
    <mesh
      position={(spec.pos as any) ?? [0, 0, 0]}
      rotation={[deg(r[0]), deg(r[1]), deg(r[2])]}
      scale={[sc[0] * m[0], sc[1] * m[1], sc[2] * m[2]]}
      castShadow receiveShadow
    >
      <Geometry geo={spec.geo} size={spec.size ?? []} seg={spec.seg} spec={spec} palette={palette} />
      <Mat color={color} vertexColors={spec.geo === "mesh"} emissive={spec.emissive} tex={spec.tex} texRep={spec.texRep} doubleSide={spec.doubleSide || spec.geo === "cloth" || spec.geo === "hull"} />
    </mesh>
  );
};
