import React from "react";

export type Look = any;
export interface SceneCtxValue { slug: string; look: Look; assets: Record<string, any>; ov: number; dur: number }
export const SceneCtx = React.createContext<SceneCtxValue>({ slug: "", look: {}, assets: {}, ov: 0, dur: 90 });
export const useScene = () => React.useContext(SceneCtx);

/** Resolve "accent" -> look.palette.accent; "#fff"/"rgb()" passam direto. */
export const col = (look: Look, v: any, fallback = "#000") => {
  if (v == null) return fallback;
  const s = String(v);
  if (/^(#|rgb|hsl|var\()/.test(s) || s === "transparent") return s;
  return look?.palette?.[s] ?? s;
};

export const hexToRgb = (hex: string): [number, number, number] => {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Texto com *destaque* e quebras de linha por "|". */
export const parseRich = (text: string): { text: string; hi: boolean }[][] =>
  String(text ?? "").split("|").map((line) => {
    const out: { text: string; hi: boolean }[] = [];
    line.split("*").forEach((seg, i) => { if (seg) out.push({ text: seg, hi: i % 2 === 1 }); });
    return out;
  });
