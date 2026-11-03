import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import data from "../generated/data.json";
import { Shot } from "./shot";
import { ExplainerEpisode, FontGate } from "../explainer/episode";
import { Defs, Scene } from "../explainer/scene";

const Captions: React.FC<{ words: any[]; style: any; chunk: number }> = ({ words, style, chunk }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  const idx = words.findIndex((w) => t >= w.start && t < w.end + 0.15);
  if (idx < 0) return null;
  const c0 = Math.floor(idx / chunk) * chunk;
  const group = words.slice(c0, c0 + chunk);
  const cs = style.caption ?? {};
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: height * 0.70, display: "flex", justifyContent: "center", gap: 30, flexWrap: "wrap", padding: "0 60px" }}>
      {group.map((w, i) => (
        <span key={i} style={{
          fontFamily: cs.font ?? "sans-serif", fontSize: height * 0.045, textTransform: "uppercase",
          color: c0 + i === idx ? cs.active ?? "#ffd23f" : cs.color ?? "#fff",
          WebkitTextStroke: `${height * 0.004}px ${cs.stroke ?? "#000"}`, paintOrder: "stroke fill",
          transform: c0 + i === idx ? "scale(1.12)" : "none",
        }}>{w.w}</span>
      ))}
    </div>
  );
};

const Post: React.FC<{ style: any; progress: boolean; total: number }> = ({ style, progress, total }) => {
  const frame = useCurrentFrame();
  const p = style.post ?? {};
  return (
    <>
      {p.vignette > 0 && <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${p.vignette}) 100%)`, pointerEvents: "none" }} />}
      {progress && <div style={{ position: "absolute", left: 0, top: 0, height: 8, width: `${(frame / total) * 100}%`, background: style.overlay?.accent ?? "#ffd23f" }} />}
    </>
  );
};

const ShotWrap: React.FC<{ shot: any; bible: any; ep: any; dur: number; slug: string; look: any }> = ({ shot, bible, ep, dur, slug, look }) => {
  const frame = useCurrentFrame(); // dentro da Sequence: começa em 0 a cada shot
  return <Shot shot={shot} bible={bible} defaultStyle={ep.episode.style} defaultScenario={ep.episode.scenario} dur={dur} frame={frame} slug={slug} look={look} assets={ep.assets ?? {}} />;
};

const OV = 8; // frames de sobreposição das transições de cenas explicativas (mesmo valor do ExplainerEpisode)

/** Um shot é explicativo (cena 2D com camadas) quando `shot.engine === "explainer"`; por padrão é 3D. */
const isExplainerShot = (s: any) => s?.engine === "explainer";

/** Episódio: shots (timeline.json) + legendas por palavra + vinheta + barra de progresso + áudio (voz/sfx/música). */
export const Episode: React.FC<{ slug: string }> = ({ slug }) => {
  const ep: any = (data as any).episodes[slug];
  if (ep.episode.engine === "explainer") return <ExplainerEpisode slug={slug} />;
  const bible: any = (data as any).bible;
  const cfg: any = (data as any).config ?? {};
  const style = bible.styles[ep.episode.style] ?? { material: "flat" };
  const shotsById: Record<string, any> = {};
  (ep.episode.shots ?? []).forEach((s: any) => (shotsById[s.id] = s));
  const au = ep.timeline.audio ?? {};
  // Modo misto: cenas explicativas (fotos reais, mapas, números) entre cenas 3D. Usam `episode.look` (opcional).
  const look = bible.looks?.[ep.episode.look] ?? {};
  const mixed = (ep.episode.shots ?? []).some((s: any) => isExplainerShot(s) || (s.overlays ?? []).some((o: any) => o.type === "photo"));
  const Gate = mixed ? FontGate : React.Fragment;
  return (
    <Gate>
    <AbsoluteFill style={{ background: "#000" }}>
      {mixed && <Defs look={look} />}
      {ep.timeline.shots.map((t: any, n: number) => {
        const sh = shotsById[t.id];
        if (isExplainerShot(sh)) {
          const kind = n === 0 ? "cut" : sh.transition ?? look.transition ?? "push";
          const ov = n === 0 || kind === "cut" ? 0 : Math.min(OV, t.from);
          return (
            <Sequence key={t.id} from={t.from - ov} durationInFrames={t.dur + ov} layout="none">
              <Scene slug={slug} shot={sh} look={look} assets={ep.assets ?? {}} dur={t.dur} ov={ov} first={n === 0} />
            </Sequence>
          );
        }
        return (
          <Sequence key={t.id} from={t.from} durationInFrames={t.dur} layout="none">
            <ShotWrap shot={sh} bible={bible} ep={ep} dur={t.dur} slug={slug} look={look} />
          </Sequence>
        );
      })}
      <Post style={style} progress={cfg.progressBar !== false} total={ep.timeline.durationInFrames} />
      {cfg.captions?.enabled !== false && <Captions words={ep.words.words} style={style} chunk={cfg.captions?.wordsPerChunk ?? 3} />}
      {au.voice && <Audio src={staticFile(`${slug}/${au.voice}`)} />}
      {au.music && <Audio src={staticFile(`${slug}/${au.music}`)} volume={au.musicVolume ?? 0.15} />}
      {au.sfx && <Audio src={staticFile(`${slug}/${au.sfx}`)} volume={au.sfxVolume ?? 0.6} />}
    </AbsoluteFill>
    </Gate>
  );
};
