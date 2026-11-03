import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import data from "../generated/data.json";
import { Shot } from "./shot";

/** "ELA NÃO VÊ" ou "MAS *ACERTA*": trechos entre asteriscos recebem a cor de destaque do estilo. */
const Line: React.FC<{ text: string; accent: string }> = ({ text, accent }) => (
  <div style={{ whiteSpace: "pre" }}>
    {text.split("*").map((seg, i) => (
      <span key={i} style={{ color: i % 2 === 1 ? accent : "#ffffff" }}>{seg}</span>
    ))}
  </div>
);

/**
 * Thumbnail: cena 3D (mesmo estilo do episódio) + título curto + selo opcional com número.
 * Lê episode.json -> thumbnail: { text, fromShot | shot, camera?, cameraLandscape?, frame?, badge?, style? }
 */
export const Thumb: React.FC<{ slug: string; landscape?: boolean }> = ({ slug, landscape }) => {
  const { width, height } = useVideoConfig();
  const ep: any = (data as any).episodes[slug];
  const bible: any = (data as any).bible;
  const th = ep.episode.thumbnail;
  const styleId = th.style ?? ep.episode.style;
  const style = bible.styles[styleId] ?? {};
  const base = th.shot ?? (ep.episode.shots ?? []).find((s: any) => s.id === th.fromShot);
  if (!base) throw new Error(`thumbnail: informe "shot" ou "fromShot" válido em ${slug}`);
  const cam = landscape && th.cameraLandscape ? th.cameraLandscape : th.camera ?? base.camera;
  const shot = { ...base, camera: cam, overlays: [], style: styleId };
  const frame = th.frame ?? base.key ?? 30;

  const accent = style.overlay?.accent ?? "#ffd23f";
  const stroke = style.caption?.stroke ?? "#000000";
  const font = style.caption?.font ?? "Arial Black, Impact, sans-serif";
  const lines = String(th.text ?? ep.episode.title).split("|");
  const maxChars = Math.max(...lines.map((l) => l.replace(/\*/g, "").length), 1);
  const boxW = landscape ? width * 0.56 : width * 0.9;
  const fs = Math.min(height * (landscape ? 0.2 : 0.095), boxW / (maxChars * 0.68));

  const scrim = landscape
    ? "linear-gradient(to right, rgba(0,0,0,.72) 0%, rgba(0,0,0,.35) 45%, rgba(0,0,0,0) 72%)"
    : "linear-gradient(to bottom, rgba(0,0,0,.66) 0%, rgba(0,0,0,0) 38%, rgba(0,0,0,0) 72%, rgba(0,0,0,.45) 100%)";
  const bs = Math.min(width, height) * (landscape ? 0.36 : 0.26);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Shot shot={shot} bible={bible} defaultStyle={styleId} defaultScenario={ep.episode.scenario} dur={60} frame={frame} />
      <AbsoluteFill style={{ background: scrim }} />
      <div style={{
        position: "absolute", fontFamily: font, fontWeight: 900, textTransform: "uppercase", lineHeight: 1.0,
        fontSize: fs, width: boxW, transform: "rotate(-3deg)",
        WebkitTextStroke: `${fs * 0.07}px ${stroke}`, paintOrder: "stroke fill",
        textShadow: `0 ${fs * 0.07}px 0 rgba(0,0,0,.55)`,
        ...(landscape ? { left: width * 0.04, top: "50%", marginTop: -fs * lines.length * 0.5, textAlign: "left" } : { left: width * 0.05, top: height * 0.07, textAlign: "center" }),
      }}>
        {lines.map((l, i) => <Line key={i} text={l.trim()} accent={accent} />)}
      </div>
      {th.badge && (
        <div style={{
          position: "absolute", width: bs, height: bs, borderRadius: "50%", background: accent, color: stroke,
          border: `${bs * 0.04}px solid #fff`, boxShadow: "0 12px 30px rgba(0,0,0,.5)", transform: "rotate(8deg)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: font, textAlign: "center",
          ...(landscape ? { right: width * 0.05, bottom: height * 0.1 } : { right: width * 0.06, top: height * 0.58 }),
        }}>
          <div style={{ fontSize: bs * 0.36, lineHeight: 1, fontWeight: 900 }}>{th.badge.value}</div>
          {th.badge.label && <div style={{ fontSize: bs * 0.1, textTransform: "uppercase", marginTop: bs * 0.04, padding: "0 12%" }}>{th.badge.label}</div>}
        </div>
      )}
    </AbsoluteFill>
  );
};
