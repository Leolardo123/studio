import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import data from "../generated/data.json";
import { FontGate } from "./episode";
import { col, parseRich } from "./ctx";

/**
 * Thumbnail do documentário (engine "explainer"): foto real (opcional) + título curto no look do episódio + selo com número.
 * Lê episode.json -> thumbnail: { text, photo?: <id de assets>, badge?: {value,label}, focus?: "50% 40%" }
 */
export const ExplainerThumb: React.FC<{ slug: string; landscape?: boolean }> = ({ slug, landscape }) => {
  const { width, height } = useVideoConfig();
  const ep: any = (data as any).episodes[slug];
  const look: any = (data as any).bible.looks?.[ep.episode.look] ?? {};
  const th = ep.episode.thumbnail ?? {};
  const asset = th.photo ? ep.assets?.[th.photo] : null;
  const accent = col(look, "accent", "#ffd23f"), onAccent = col(look, "onAccent", "#111"), ink = col(look, "ink", "#111");
  const font = look.fonts?.display ?? "Archivo Black, Impact, sans-serif";
  const lines = parseRich(String(th.text ?? ep.episode.title));
  const maxChars = Math.max(...lines.map((l) => l.map((s) => s.text).join("").length), 1);
  const boxW = landscape ? width * 0.58 : width * 0.88;
  const fs = Math.min(height * (landscape ? 0.19 : 0.085), boxW / (maxChars * 0.64));
  const hasPhoto = !!(asset && asset.file);
  const bs = Math.min(width, height) * (landscape ? 0.34 : 0.25);
  const scrim = landscape
    ? "linear-gradient(to right, rgba(0,0,0,.82) 0%, rgba(0,0,0,.45) 50%, rgba(0,0,0,0) 78%)"
    : "linear-gradient(to top, rgba(0,0,0,.88) 0%, rgba(0,0,0,.35) 45%, rgba(0,0,0,0) 70%)";
  return (
    <FontGate>
      <AbsoluteFill style={{ background: col(look, "bg", "#f4efe4") }}>
        {hasPhoto && <Img src={staticFile(`${slug}/assets/${asset.file}`)} style={{ width, height, objectFit: "cover", objectPosition: th.focus ?? "50% 40%" }} />}
        {hasPhoto && <AbsoluteFill style={{ background: scrim }} />}
        <div style={{
          position: "absolute", fontFamily: font, textTransform: "uppercase", lineHeight: 1.12, fontSize: fs, width: boxW,
          color: hasPhoto ? "#fff" : ink, display: "flex", flexDirection: "column", gap: fs * 0.08,
          ...(landscape ? { left: width * 0.04, top: "50%", transform: "translateY(-50%)", alignItems: "flex-start" } : { left: width * 0.06, bottom: height * 0.07, alignItems: "flex-start" }),
        }}>
          {lines.map((segs, i) => (
            <div key={i} style={{ whiteSpace: "pre" }}>
              {segs.map((s, j) => s.hi
                ? <span key={j} style={{ background: accent, color: onAccent, padding: `0 ${fs * 0.14}px`, boxDecorationBreak: "clone" }}>{s.text}</span>
                : <span key={j} style={hasPhoto ? { textShadow: "0 4px 14px rgba(0,0,0,.6)" } : undefined}>{s.text}</span>)}
            </div>
          ))}
        </div>
        {th.badge && (
          <div style={{
            position: "absolute", width: bs, height: bs, borderRadius: "50%", background: accent, color: onAccent, border: `${bs * 0.04}px solid #fff`,
            boxShadow: "0 12px 30px rgba(0,0,0,.45)", transform: "rotate(7deg)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: font, textAlign: "center",
            ...(landscape ? { right: width * 0.05, bottom: height * 0.1 } : { right: width * 0.06, top: height * 0.07 }),
          }}>
            <div style={{ fontSize: bs * 0.34, lineHeight: 1 }}>{th.badge.value}</div>
            {th.badge.label && <div style={{ fontSize: bs * 0.1, textTransform: "uppercase", marginTop: bs * 0.04, padding: "0 12%", lineHeight: 1.1 }}>{th.badge.label}</div>}
          </div>
        )}
      </AbsoluteFill>
    </FontGate>
  );
};
