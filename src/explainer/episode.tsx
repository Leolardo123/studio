import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/archivo-black/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/800.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/700-italic.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import data from "../generated/data.json";
import { Defs, Scene } from "./scene";
import { col } from "./ctx";

export const FONT_FAMILIES = ["Archivo Black", "Inter", "Playfair Display", "Space Grotesk"];

export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender("fontes"));
  useEffect(() => {
    Promise.all(FONT_FAMILIES.flatMap((f) => [`400 40px "${f}"`, `700 40px "${f}"`, `800 40px "${f}"`].map((s) => document.fonts.load(s)))).catch(() => {}).then(() => continueRender(handle));
  }, [handle]);
  return <>{children}</>;
};

const Captions: React.FC<{ words: any[]; look: any }> = ({ words, look }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const cs = look.caption ?? {};
  if (cs.enabled === false) return null;
  const t = frame / fps;
  const idx = words.findIndex((w) => t >= w.start && t < w.end + 0.2);
  if (idx < 0) return null;
  const chunk = cs.chunk ?? 4;
  const c0 = Math.floor(idx / chunk) * chunk;
  const group = words.slice(c0, c0 + chunk);
  const size = Math.min(width, height) * (width > height ? 0.05 : 0.052);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: `${cs.y ?? 84}%`, display: "flex", justifyContent: "center", padding: `0 ${width * 0.06}px`, transform: "translateY(-50%)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.3}px`, background: cs.box === false ? "transparent" : col(look, cs.bg ?? "ink") + "e6", padding: `${size * 0.28}px ${size * 0.6}px`, borderRadius: size * 0.3 }}>
        {group.map((w, i) => (
          <span key={i} style={{ fontFamily: look.fonts?.body, fontWeight: 800, fontSize: size, color: c0 + i === idx ? col(look, cs.active ?? "accent") : col(look, cs.color ?? "#ffffff"), textTransform: cs.upper ? "uppercase" : "none" }}>{w.w}</span>
        ))}
      </div>
    </div>
  );
};

const Grain: React.FC<{ look: any }> = ({ look }) => {
  const frame = useCurrentFrame();
  const v = look.vignette ?? 0;
  return (
    <>
      {v > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(0,0,0,${v}) 100%)`, pointerEvents: "none" }} />}
      {look.progress !== false && <ProgressBar look={look} />}
    </>
  );
};
const ProgressBar: React.FC<{ look: any }> = ({ look }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, height } = useVideoConfig();
  return <div style={{ position: "absolute", left: 0, top: 0, height: height * 0.005, width: `${(frame / durationInFrames) * 100}%`, background: col(look, "accent") }} />;
};

/** Episódio no modo explicativo (engine: "explainer"): shots = cenas 2D com camadas, voz e legendas. */
export const ExplainerEpisode: React.FC<{ slug: string; noCaptions?: boolean }> = ({ slug, noCaptions }) => {
  const ep: any = (data as any).episodes[slug];
  const look = (data as any).bible.looks?.[ep.episode.look] ?? {};
  const assets = ep.assets ?? {};
  const shots: Record<string, any> = {};
  (ep.episode.shots ?? []).forEach((s: any) => (shots[s.id] = s));
  const au = ep.timeline.audio ?? {};
  const OV = 8;
  return (
    <FontGate>
      <AbsoluteFill style={{ background: col(look, "bg", "#000") }}>
        <Defs look={look} />
        {ep.timeline.shots.map((t: any, n: number) => {
          const sh = shots[t.id];
          const kind = n === 0 ? "cut" : sh.transition ?? look.transition ?? "push";
          const ov = n === 0 || kind === "cut" ? 0 : Math.min(OV, t.from);
          return (
            <Sequence key={t.id} from={t.from - ov} durationInFrames={t.dur + ov} layout="none">
              <Scene slug={slug} shot={sh} look={look} assets={assets} dur={t.dur} ov={ov} first={n === 0} />
            </Sequence>
          );
        })}
        <Grain look={look} />
        {!noCaptions && <Captions words={ep.words.words} look={look} />}
        {au.voice && <Audio src={staticFile(`${slug}/${au.voice}`)} />}
        {au.music && <Audio src={staticFile(`${slug}/${au.music}`)} volume={au.musicVolume ?? 0.12} />}
      </AbsoluteFill>
    </FontGate>
  );
};

/** Cena de demonstração de um look (usada pelo preview.mjs e pelo Remotion Studio). */
export const LookPreview: React.FC<{ look: string }> = ({ look: id }) => {
  const look = (data as any).bible.looks?.[id] ?? {};
  const shot = {
    id: "demo", bg: look.bg, layers: [
      { kind: "map", focus: { lon: -50, lat: -5, zoom: look.mapProjection === "globe" ? 1.25 : 2.4 }, highlight: [{ names: ["Brazil"], color: "accent" }], routes: [{ from: [-47, -15], to: [-9, 38], in: 0.1, dur: 0.8, color: "accent2" }], pins: [{ lon: -47, lat: -15, label: "Brasília", in: 0.1 }], labels: false },
      { kind: "text", style: "title", text: "O mapa *conta* a história", y: 14, w: 86, size: 5.6, in: 0, enter: "none", kinetic: false },
      { kind: "photo", src: "placeholder", label: "foto real", frame: "paper", x: 27, y: 63, w: 38, rot: -4, aspect: 1.25, in: 0, enter: "none", kb: { from: { s: 1 }, to: { s: 1 } } },
      { kind: "stat", value: 73, suffix: "%", label: "de exemplo", x: 74, y: 62, size: 11, in: 0, enter: "none", countDur: 0.01 },
    ],
  };
  return (
    <FontGate>
      <AbsoluteFill style={{ background: col(look, "bg", "#000") }}>
        <Defs look={look} />
        <Scene slug="" shot={shot} look={look} assets={{}} dur={90} ov={0} first />
        <Grain look={look} />
      </AbsoluteFill>
    </FontGate>
  );
};
