import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { SceneCtx, col, hexToRgb } from "./ctx";
import { AnnotLayer, ChartLayer, Layer, PhotoLayer, StatLayer, TextLayer, VideoLayer } from "./layers";
import { MapLayer } from "./map";
import { prog } from "./anim";

const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

/** filtros SVG reutilizados pelas camadas: papel rasgado e duotone nas cores do look */
export const Defs: React.FC<{ look: any }> = ({ look }) => {
  const [r1, g1, b1] = hexToRgb(col(look, "ink", "#111111"));
  const [r2, g2, b2] = hexToRgb(col(look, "accent", "#ffcc00"));
  return (
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <filter id="torn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="3" result="t" /><feDisplacementMap in="SourceGraphic" in2="t" scale="14" /></filter>
        <filter id="duo" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".33 .33 .33 0 0  .33 .33 .33 0 0  .33 .33 .33 0 0  0 0 0 1 0" />
          <feComponentTransfer><feFuncR type="table" tableValues={`${r1} ${r2}`} /><feFuncG type="table" tableValues={`${g1} ${g2}`} /><feFuncB type="table" tableValues={`${b1} ${b2}`} /></feComponentTransfer>
        </filter>
      </defs>
    </svg>
  );
};

const Background: React.FC<{ bg: any; look: any }> = ({ bg, look }) => {
  const v = bg ?? look.bg ?? "paper";
  const base = col(look, "bg", "#f4efe4");
  if (v === "paper") return <AbsoluteFill style={{ background: base }}><AbsoluteFill style={{ backgroundImage: NOISE, opacity: look.grain ?? 0.18, mixBlendMode: "multiply" }} /></AbsoluteFill>;
  if (v === "grid") return <AbsoluteFill style={{ background: base, backgroundImage: `linear-gradient(${col(look, "muted")}22 2px, transparent 2px), linear-gradient(90deg, ${col(look, "muted")}22 2px, transparent 2px)`, backgroundSize: "64px 64px" }} />;
  if (v === "gradient") return <AbsoluteFill style={{ background: `linear-gradient(160deg, ${base}, ${col(look, "bg2", base)})` }} />;
  return <AbsoluteFill style={{ background: col(look, v, base) }} />;
};

const renderLayer = (L: any, i: number) => {
  const k = L.kind;
  const body =
    k === "photo" || k === "cutout" ? <PhotoLayer L={k === "cutout" ? { ...L, frame: "sticker" } : L} />
    : k === "text" ? <TextLayer L={L} />
    : k === "stat" ? <StatLayer L={L} />
    : k === "chart" ? <ChartLayer L={L} />
    : k === "map" ? <MapLayer L={L} />
    : k === "annot" ? <AnnotLayer L={L} />
    : k === "video" ? <VideoLayer L={L} />
    : null;
  if (!body) return null;
  const full = k === "map" && !(L.w && L.w < 100) || k === "annot";
  return <Layer key={i} L={{ ...L, w: k === "text" && L.w == null ? 86 : L.w, full, enter: L.enter ?? (k === "map" || k === "annot" ? "none" : "pop") }}>{body}</Layer>;
};

/** Transição de entrada do shot (o Sequence começa `ov` frames antes, por cima do shot anterior). */
const transitionStyle = (kind: string, frame: number, ov: number): React.CSSProperties => {
  if (ov <= 0 || frame >= ov) return {};
  const p = prog(frame, 0, ov);
  if (kind === "push") return { transform: `translateX(${(1 - p) * 100}%)` };
  if (kind === "fade") return { opacity: p };
  if (kind === "wipe") return { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  if (kind === "zoom") return { opacity: p, transform: `scale(${1.25 - 0.25 * p})` };
  return {};
};

export const Scene: React.FC<{ slug: string; shot: any; look: any; assets: any; dur: number; ov: number; first: boolean }> = ({ slug, shot, look, assets, dur, ov, first }) => {
  const frame = useCurrentFrame();
  const kind = first ? "cut" : shot.transition ?? look.transition ?? "push";
  const layers = [...(shot.layers ?? [])].map((L, i) => ({ L, i })).sort((a, b) => (a.L.z ?? 0) - (b.L.z ?? 0) || a.i - b.i);
  return (
    <SceneCtx.Provider value={{ slug, look, assets, ov: first || kind === "cut" ? 0 : ov, dur }}>
      <AbsoluteFill style={transitionStyle(kind, frame, first || kind === "cut" ? 0 : ov)}>
        <Background bg={shot.bg} look={look} />
        {layers.map(({ L, i }) => renderLayer(L, i))}
      </AbsoluteFill>
    </SceneCtx.Provider>
  );
};
