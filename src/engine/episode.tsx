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

/** Duração padrão (frames) de cada tipo de transição de entrada dos shots 3D. */
const T3D: Record<string, number> = { fade: 12, dissolve: 16, whip: 8, zoom: 10, flash: 10, dip: 16, push: 10, wipe: 12, iris: 14 };

/** Estilo da camada do shot que entra durante a sobreposição (p: 0 → 1). O shot anterior continua por baixo. */
const enter3D = (kind: string, p: number): { box: React.CSSProperties; cover?: string; coverOp?: number } => {
  const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  switch (kind) {
    case "fade": case "dissolve": return { box: { opacity: e } };
    case "zoom": return { box: { opacity: Math.min(1, p * 1.6), transform: `scale(${1.18 - 0.18 * e})` } };
    case "whip": return { box: { transform: `translateX(${(1 - e) * 100}%)`, filter: `blur(${(1 - e) * 26}px)` } };
    case "push": return { box: { transform: `translateX(${(1 - e) * 100}%)` } };
    case "wipe": return { box: { clipPath: `inset(0 0 0 ${(1 - e) * 100}%)` } };
    case "iris": return { box: { clipPath: `circle(${e * 75}% at 50% 42%)` } };
    case "flash": return { box: { opacity: p < 0.45 ? 0 : 1 }, cover: "#fff8ec", coverOp: 1 - Math.abs(p - 0.45) / 0.55 };
    case "dip": return { box: { opacity: p < 0.5 ? 0 : 1 }, cover: "#000", coverOp: 1 - Math.abs(2 * p - 1) };
    default: return { box: {} };
  }
};

const ShotWrap: React.FC<{ shot: any; bible: any; ep: any; dur: number; slug: string; look: any; ov?: number; kind?: string }> = ({ shot, bible, ep, dur, slug, look, ov = 0, kind = "cut" }) => {
  // Dentro da Sequence: começa em 0 a cada shot. Com transição a Sequence começa `ov` frames antes;
  // o tempo do shot (câmera, atores, overlays) segue começando em 0 na entrada da palavra.
  const raw = useCurrentFrame();
  const frame = Math.max(0, raw - ov);
  const body = <Shot shot={shot} bible={bible} defaultStyle={ep.episode.style} defaultScenario={ep.episode.scenario} dur={dur} frame={frame} slug={slug} look={look} assets={ep.assets ?? {}} ov={ov} />;
  if (ov <= 0 || raw >= ov) return body;
  const t = enter3D(kind, raw / ov);
  return (
    <>
      <AbsoluteFill style={{ ...t.box, overflow: "hidden" }}>{body}</AbsoluteFill>
      {/* flash/dip: a cor cobre o shot que sai (entrada ainda invisível) e depois revela o que entra */}
      {t.cover && <AbsoluteFill style={{ background: t.cover, opacity: Math.max(0, t.coverOp ?? 0) }} />}
    </>
  );
};

const OV = 8; // frames de sobreposição das transições de cenas explicativas (mesmo valor do ExplainerEpisode)

/** Um shot é explicativo (cena 2D com camadas) quando `shot.engine === "explainer"`; por padrão é 3D. */
const isExplainerShot = (s: any) => s?.engine === "explainer";

/** Episódio: shots (timeline.json) + legendas por palavra + vinheta + barra de progresso + áudio (voz/sfx/música). */
export const Episode: React.FC<{ slug: string; noCaptions?: boolean }> = ({ slug, noCaptions }) => {
  const ep: any = (data as any).episodes[slug];
  if (ep.episode.engine === "explainer") return <ExplainerEpisode slug={slug} noCaptions={noCaptions} />;
  const bible: any = (data as any).bible;
  const cfg: any = (data as any).config ?? {};
  const style = bible.styles[ep.episode.style] ?? { material: "flat" };
  const shotsById: Record<string, any> = {};
  (ep.episode.shots ?? []).forEach((s: any) => (shotsById[s.id] = s));
  const au = ep.timeline.audio ?? {};
  // Modo misto: cenas explicativas (fotos reais, mapas, números) entre cenas 3D. Usam `episode.look` (opcional).
  const look = bible.looks?.[ep.episode.look] ?? {};
  const mixed = (ep.episode.shots ?? []).some((s: any) => isExplainerShot(s) || (s.overlays ?? []).some((o: any) => o.type === "photo" || o.type === "clip"));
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
        // Transição de entrada do shot 3D: `shot.transition` ("fade", "dissolve", "whip", "zoom", "flash", "dip", "push", "wipe", "iris")
        // ou `episode.transition` como padrão; "cut" (padrão) = corte seco. `transitionFrames` ajusta a duração.
        const kind = n === 0 ? "cut" : sh.transition ?? ep.episode.transition ?? "cut";
        const ov = kind === "cut" || !T3D[kind] ? 0 : Math.min(sh.transitionFrames ?? T3D[kind], t.from, Math.floor(ep.timeline.shots[n - 1].dur / 2));
        return (
          <Sequence key={t.id} from={t.from - ov} durationInFrames={t.dur + ov} layout="none">
            <ShotWrap shot={sh} bible={bible} ep={ep} dur={t.dur} slug={slug} look={look} ov={ov} kind={kind} />
          </Sequence>
        );
      })}
      <Post style={style} progress={cfg.progressBar !== false} total={ep.timeline.durationInFrames} />
      {!noCaptions && cfg.captions?.enabled !== false && <Captions words={ep.words.words} style={style} chunk={cfg.captions?.wordsPerChunk ?? 3} />}
      {au.voice && <Audio src={staticFile(`${slug}/${au.voice}`)} />}
      {au.music && <Audio src={staticFile(`${slug}/${au.music}`)} volume={au.musicVolume ?? 0.15} />}
      {au.sfx && <Audio src={staticFile(`${slug}/${au.sfx}`)} volume={au.sfxVolume ?? 0.6} />}
    </AbsoluteFill>
    </Gate>
  );
};
