import React, { useContext } from "react";
import { Mat, Part } from "./geo";
import { StyleCtx } from "./context";
import { deg } from "./util";

/**
 * Props de clima (animados só pelo frame, logo determinísticos):
 *  stormcloud  nuvem de tempestade giratória (raio ~1; use scale 8-16)
 *  funnel      funil de tornado, base em y=0, topo em y=1 (scale [larg, alt, larg]); grow:[f0,f1] desce da nuvem
 *  roll        tubo de vento horizontal translúcido; tilt:[f0,f1] o levanta de 0 a 90 graus
 *  arrows      camadas de setas de vento (cisalhamento): rows:[[y, velocidade, cor?]]
 *  updraft     setas quentes subindo (corrente ascendente); h = altura
 *  hurricane   ciclone tropical visto de cima (espiral + olho), raio ~1
 *  globe       globo girando com faixa do equador
 */
export const WEATHER_KINDS = new Set(["stormcloud", "funnel", "roll", "arrows", "updraft", "hurricane", "globe"]);

const ease = (u: number) => { const c = Math.min(1, Math.max(0, u)); return c * c * (3 - 2 * c); };
const prog = (w: number[] | undefined, f: number, def = 1) => (w ? ease((f - w[0]) / Math.max(1, w[1] - w[0])) : def);

export const Weather: React.FC<{ spec: any; frame: number; seed: number }> = ({ spec, frame, seed }) => {
  const style = useContext(StyleCtx);
  const d = style.render?.smoothShading ? 2 : 0;
  const P = (p: any, c: string) => <Part spec={p} color={c} />;
  const col = (i: number, def: string) => spec.colors?.[i] ?? def;
  let body: React.ReactNode = null;

  switch (spec.kind) {
    case "stormcloud": {
      const spin = frame * 0.18 + seed * 40;
      const dark = col(0, "#4b505d"), mid = col(1, "#6e7482"), top = col(2, "#b4bac6");
      const ring = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2, r = 0.62 + 0.12 * Math.sin(i * 2.3);
        return <React.Fragment key={i}>
          {P({ geo: "ico", size: [0.5, d], pos: [Math.cos(a) * r, 0.18 + 0.1 * Math.sin(i * 1.7), Math.sin(a) * r], scale: [1.25, 0.55, 1.25], emissive: true }, i % 2 ? dark : mid)}
          {P({ geo: "ico", size: [0.38, d], pos: [Math.cos(a + 0.4) * r * 0.7, 0.5 + 0.08 * Math.cos(i), Math.sin(a + 0.4) * r * 0.7], scale: [1.2, 0.6, 1.2], emissive: true }, mid)}
        </React.Fragment>;
      });
      body = (<group rotation={[0, deg(spin), 0]}>
        {P({ geo: "ico", size: [1, d], pos: [0, 0, 0], scale: [1.15, 0.28, 1.15], emissive: true }, dark)}
        {ring}
        {P({ geo: "ico", size: [0.8, d], pos: [0, 0.8, 0], scale: [1.35, 0.3, 1.35], emissive: true }, top)}
        {spec.wall !== false && P({ geo: "cyl", size: [0.28, 0.34, 0.12, 8], pos: [0, -0.2, 0] }, dark)}
      </group>);
      break;
    }
    case "funnel": {
      const g = prog(spec.grow, frame);
      const N = 16, t = frame / 30;
      const rad = (u: number) => 0.04 + 0.5 * Math.pow(u, 2.3); // u=0 base, u=1 topo
      const segs = Array.from({ length: N }, (_, i) => {
        const u0 = i / N, u1 = (i + 1) / N;
        if (u0 < 1 - g - 1e-6) return null; // ainda não desceu até aqui
        const swayX = Math.sin(t * 2.1 + u0 * 4 + seed) * 0.07 * (1 - u0) * g;
        const swayZ = Math.cos(t * 1.7 + u0 * 3.4 + seed) * 0.06 * (1 - u0) * g;
        return <group key={i} position={[swayX, u0, swayZ]} rotation={[0, deg(-frame * 16 + u0 * 55), 0]}>
          <mesh scale={[1, 1 / N * 1.04, 1]} position={[0, 0.5 / N, 0]}>
            <cylinderGeometry args={[rad(u1), rad(u0), 1, 7]} />
            <Mat color={i % 2 ? col(0, "#7d828d") : col(1, "#5c616c")} opacity={0.94} />
          </mesh>
        </group>;
      });
      const debris = g > 0.97 && spec.debris !== false ? Array.from({ length: 12 }, (_, i) => {
        const a = frame * 0.16 * (1 + (i % 3) * 0.25) + i * 0.52, r = 0.22 + (i % 4) * 0.09 + Math.sin(frame * 0.07 + i) * 0.03;
        const y = 0.015 + ((i * 0.037 + frame * 0.012 * (1 + (i % 3))) % 0.28);
        return <group key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[frame * 0.2 + i, frame * 0.13, i]}>
          {P({ geo: "box", size: [0.05, 0.025, 0.04] }, i % 3 ? "#6b4a2e" : "#a58a5c")}
        </group>;
      }) : null;
      const dust = g > 0.97 ? P({ geo: "cyl", size: [0.2, 0.3, 0.012, 8], pos: [0, 0.006, 0] }, "#9c8660") : null;
      body = <group>{segs}{debris}{dust}</group>;
      break;
    }
    case "roll": {
      const tilt = spec.tilt ? prog(spec.tilt, frame) * 90 : 0;
      const L = spec.length ?? 4, R = 0.5;
      const spin = frame * 7;
      const stripes = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return <group key={i} position={[0, Math.sin(a) * R * 1.01, Math.cos(a) * R * 1.01]} rotation={[-a, 0, 0]}>
          {P({ geo: "box", size: [L * 0.96, 0.06, 0.14], emissive: true }, i % 2 ? "#ffffff" : "#9fe2ff")}
        </group>;
      });
      body = (<group rotation={[0, 0, deg(tilt)]}>
        <group rotation={[deg(spin), 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R, R, L, 12, 1, true]} /><Mat color={col(0, "#c4ecff")} opacity={0.5} doubleSide /></mesh>
          {stripes}
        </group>
        {/* pontas: setas indicando o sentido da rotação */}
        {P({ geo: "cone", size: [0.16, 0.34, 6], pos: [L / 2 + 0.2, 0, 0], rot: [0, 0, -90], emissive: true }, "#ffd23f")}
      </group>);
      break;
    }
    case "arrows": {
      const rows: any[] = spec.rows ?? [[0.45, 0.25, "#9fe2ff"], [1.5, 0.8, "#7fd0ff"], [2.7, 1.7, "#3fa8ff"]];
      const Lw = spec.span ?? 10, perRow = 4;
      body = (<group>{rows.flatMap((row, ri) => {
        const [y, sp, c] = row;
        return Array.from({ length: perRow }, (_, i) => {
          const x = (((frame * sp * 0.06 + (i / perRow) * Lw + ri * 1.3) % Lw) + Lw) % Lw - Lw / 2;
          const len = 0.6 + sp * 0.5;
          return <group key={`${ri}-${i}`} position={[x, y, (ri % 2 ? 0.3 : -0.3)]}>
            {P({ geo: "box", size: [len, 0.07, 0.07], pos: [-len / 2, 0, 0], emissive: true }, c ?? "#7fd0ff")}
            {P({ geo: "cone", size: [0.15, 0.3, 5], pos: [0.1, 0, 0], rot: [0, 0, -90], emissive: true }, c ?? "#7fd0ff")}
          </group>;
        });
      })}</group>);
      break;
    }
    case "updraft": {
      const h = spec.h ?? 3, n = 9, rr = spec.radius ?? 1.2;
      body = (<group>{Array.from({ length: n }, (_, i) => {
        const a = i * 2.4 + seed, r = rr * (0.25 + ((i * 0.37) % 0.75));
        const y = (((frame * 0.035 * (0.8 + (i % 3) * 0.25) + i / n) % 1) * h);
        const hot = y / h;
        return <group key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]}>
          {P({ geo: "cone", size: [0.16, 0.42, 5], emissive: true }, hot < 0.5 ? "#ff7a2e" : "#ffb347")}
          {P({ geo: "box", size: [0.06, 0.4, 0.06], pos: [0, -0.35, 0], emissive: true }, "#ff7a2e")}
        </group>;
      })}</group>);
      break;
    }
    case "hurricane": {
      const spin = frame * 0.5 * (spec.dir ?? 1);
      const arms = 4, per = 20;
      const white = col(0, "#f6f9fd"), grey = col(1, "#c9d3e0");
      const blobs: React.ReactNode[] = [];
      for (let k = 0; k < arms; k++) for (let j = 0; j < per; j++) {
        const u = j / (per - 1), th = u * 3.6 + (k / arms) * Math.PI * 2, r = 0.22 + 0.85 * u;
        const s = 0.045 + 0.07 * (1 - Math.abs(u - 0.5) * 1.4);
        blobs.push(<group key={`${k}-${j}`} position={[Math.cos(th) * r, 0.02 + 0.04 * Math.sin(j + k), Math.sin(th) * r]}>
          {P({ geo: "ico", size: [s, d], scale: [1.9, 0.5, 1.1], rot: [0, -th * 57.3, 0], emissive: true }, (j + k) % 3 ? white : grey)}
        </group>);
      }
      const wall = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <group key={`w${i}`} position={[Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19]}>
          {P({ geo: "ico", size: [0.1, d], pos: [0, 0.04, 0], scale: [1, 0.9, 1], emissive: true }, white)}
          {P({ geo: "ico", size: [0.09, d], pos: [0, 0.16, 0], scale: [1, 0.9, 1], emissive: true }, grey)}
          {P({ geo: "ico", size: [0.08, d], pos: [0, 0.27, 0], scale: [1.1, 0.7, 1.1], emissive: true }, white)}
        </group>;
      });
      body = (<group rotation={[0, deg(spin), 0]}>
        {blobs}{wall}
        {P({ geo: "cyl", size: [1.35, 1.35, 0.02, 24], pos: [0, -0.06, 0] }, "#0f5f7a")}
      </group>);
      break;
    }
    case "globe": {
      const spin = frame * 0.6;
      const band = spec.band ?? 12; // meia-largura da faixa onde ciclones não nascem (graus)
      const dots = Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return <group key={i} position={[Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02]} rotation={[0, -a, 0]}>
          {P({ geo: "box", size: [0.08, 0.05, 0.2], emissive: true }, "#ff4b3e")}
        </group>;
      });
      const lat = (ld: number, c: string, key: string) => {
        const y = Math.sin(deg(ld)), r = Math.cos(deg(ld)) * 1.01;
        return <group key={key} position={[0, y, 0]}>{Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2;
          return <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]} rotation={[0, -a, 0]}>{P({ geo: "box", size: [0.05, 0.035, 0.16], emissive: true }, c)}</group>;
        })}</group>;
      };
      body = (<group rotation={[deg(18), 0, deg(-12)]}>
        <group rotation={[0, deg(spin), 0]}>
          {P({ geo: "ico", size: [1, 2] }, "#2a79c8")}
          {P({ geo: "ico", size: [0.16, 1], pos: [0.55, 0.45, 0.7], scale: [1.6, 0.4, 1.1] }, "#5cb85c")}
          {P({ geo: "ico", size: [0.2, 1], pos: [-0.7, 0.2, 0.62], scale: [1.4, 0.5, 1.2] }, "#5cb85c")}
          {P({ geo: "ico", size: [0.22, 1], pos: [0.2, -0.45, -0.85], scale: [1.4, 0.5, 1] }, "#5cb85c")}
          {P({ geo: "ico", size: [0.18, 1], pos: [-0.35, 0.65, -0.7], scale: [1.4, 0.45, 1] }, "#5cb85c")}
          {dots}
          {lat(band, "#ffd23f", "n")}{lat(-band, "#ffd23f", "s")}
        </group>
      </group>);
      break;
    }
  }
  return <group position={spec.pos ?? [0, 0, 0]} rotation={[0, deg(spec.rotY ?? 0), 0]} scale={(Array.isArray(spec.scale) ? spec.scale : [spec.scale ?? 1, spec.scale ?? 1, spec.scale ?? 1]) as any}>{body}</group>;
};
