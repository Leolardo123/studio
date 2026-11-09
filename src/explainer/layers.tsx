import React from "react";
import { Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { col, parseRich, useScene } from "./ctx";
import { clamp01, easeInOut, easeOut, hashStr, lerp, prog, rng } from "./anim";

const FONT = (look: any, k: "display" | "body" | "serif") => look.fonts?.[k] ?? look.fonts?.display ?? "sans-serif";

/* ---------------------------------------------------------------- Layer: tempo, posição e animação de entrada/saída */
export const Layer: React.FC<{ L: any; children: React.ReactNode }> = ({ L, children }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { ov } = useScene();
  const inS = L.in ?? 0;
  const t0 = inS <= 0.05 ? 0 : Math.round(inS * fps) + ov; // `in` é relativo ao início do shot (o Sequence começa `ov` frames antes)
  const t1 = L.out != null ? Math.round(L.out * fps) + ov : Infinity;
  const exitF = Math.round((L.exitDur ?? 0.25) * fps);
  if (frame < t0 || frame > t1 + exitF) return null;
  const f = frame - t0;
  const enter = L.enter ?? "pop";
  const d = Math.round((L.enterDur ?? 0.5) * fps);
  const p = enter === "none" ? 1 : prog(f, 0, d);
  const x = L.x ?? 50, y = L.y ?? 50;
  let tx = 0, ty = 0, sc = 1, op = 1, clip: string | undefined;
  if (enter === "pop") { sc = lerp(0.6, 1, p) + 0.06 * Math.sin(p * Math.PI); op = clamp01(p * 2); }
  else if (enter === "slide-up") { ty = (1 - p) * height * 0.12; op = p; }
  else if (enter === "slide-down") { ty = -(1 - p) * height * 0.12; op = p; }
  else if (enter === "slide-left") { tx = (1 - p) * width * 0.25; op = p; }
  else if (enter === "slide-right") { tx = -(1 - p) * width * 0.25; op = p; }
  else if (enter === "fade") op = p;
  else if (enter === "wipe") clip = `inset(0 ${(1 - p) * 100}% 0 0)`;
  else if (enter === "zoom") { sc = lerp(1.25, 1, p); op = p; }
  if (L.out != null && frame > t1) { const q = clamp01((frame - t1) / Math.max(1, exitF)); op *= 1 - q; }
  const full = !!L.full;
  const style: React.CSSProperties = full
    ? { position: "absolute", inset: 0, opacity: op, transform: `translate(${tx}px,${ty}px) scale(${sc})`, clipPath: clip, zIndex: L.z ?? 0 }
    : {
      position: "absolute", left: `${x}%`, top: `${y}%`, width: L.w != null ? `${L.w}%` : undefined, height: L.h != null ? `${L.h}%` : undefined,
      transform: `translate(-50%,-50%) translate(${tx}px,${ty}px) rotate(${L.rot ?? 0}deg) scale(${sc})`, opacity: op, clipPath: clip, zIndex: L.z ?? 0,
    };
  return <div style={style}><Sequence from={t0} layout="none"><>{children}</></Sequence></div>;
};

/* ---------------------------------------------------------------- Foto / recorte */
export const PhotoLayer: React.FC<{ L: any }> = ({ L }) => {
  const { slug, assets, look } = useScene();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const a = assets[L.src];
  const px = width / 1080;
  const aspect = L.aspect ?? (a?.width && a?.height ? a.width / a.height : 4 / 3);
  const frameKind = L.frame ?? look.frame ?? "paper";
  const tone = L.tone ?? look.tone ?? "none";
  const kb = L.kb ?? { from: { s: 1, x: 0, y: 0 }, to: { s: 1.1, x: 0, y: 0 } };
  const t = clamp01(frame / Math.max(1, (L.kbDur ?? 6) * fps));
  const e = easeInOut(t);
  const s = lerp(kb.from?.s ?? 1, kb.to?.s ?? 1.1, e);
  const kx = lerp(kb.from?.x ?? 0, kb.to?.x ?? 0, e), ky = lerp(kb.from?.y ?? 0, kb.to?.y ?? 0, e);
  const filt = tone === "bw" ? "grayscale(1) contrast(1.15)" : tone === "sepia" ? "sepia(.85) contrast(1.05) saturate(.9)" : tone === "duo" ? "url(#duo)" : undefined;
  const paper = col(look, "paper", "#fff");
  const missing = !a?.file && L.src !== "placeholder";
  const imgSrc = a?.file ? staticFile(`${slug}/assets/${a.file}`) : null;
  const credit = a?.credit && L.credit !== false && look.showCredits !== false ? a.credit : null;

  const picture = (
    <div style={{ position: "relative", width: "100%", aspectRatio: String(aspect), overflow: frameKind === "sticker" ? "visible" : "hidden", background: frameKind === "sticker" ? "transparent" : "#222" }}>
      {imgSrc ? (
        <Img src={imgSrc} style={{ width: "100%", height: "100%", objectFit: frameKind === "sticker" ? "contain" : "cover", transform: `translate(${kx}%,${ky}%) scale(${s})`, transformOrigin: L.origin ?? "50% 50%", filter: filt, display: "block" }} />
      ) : (
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(135deg, ${col(look, "accent")}, ${col(look, "accent2")})`, display: "grid", placeItems: "center", color: "#fff", fontFamily: FONT(look, "body"), fontSize: 26 * px, textAlign: "center", padding: 20 * px }}>
          {missing ? `imagem ausente: ${L.src}` : (L.label ?? "foto")}
        </div>
      )}
      {credit && frameKind !== "sticker" && (
        <div style={{ position: "absolute", left: 0, bottom: 0, maxWidth: "100%", padding: `${3 * px}px ${8 * px}px`, background: "rgba(0,0,0,.55)", color: "#fff", fontFamily: FONT(look, "body"), fontSize: 15 * px, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{credit}</div>
      )}
    </div>
  );

  if (frameKind === "sticker") {
    const o = 5 * px;
    const ring = [[o, 0], [-o, 0], [0, o], [0, -o], [o, o], [-o, -o], [o, -o], [-o, o]].map(([dx, dy]) => `drop-shadow(${dx}px ${dy}px 0 ${paper})`).join(" ");
    return <div style={{ width: "100%", filter: `${ring} drop-shadow(0 ${14 * px}px ${18 * px}px rgba(0,0,0,.35))` }}>{picture}</div>;
  }
  if (frameKind === "plain") return <div style={{ width: "100%", borderRadius: 10 * px, overflow: "hidden", boxShadow: `0 ${16 * px}px ${34 * px}px rgba(0,0,0,.35)` }}>{picture}</div>;
  const pad = 14 * px;
  return (
    <div style={{ width: "100%", background: paper, padding: frameKind === "polaroid" ? `${pad}px ${pad}px ${pad * 4}px` : pad, boxShadow: `0 ${16 * px}px ${34 * px}px rgba(0,0,0,.35)`, filter: frameKind === "torn" ? "url(#torn)" : undefined, position: "relative" }}>
      {picture}
      {frameKind === "polaroid" && L.caption && <div style={{ position: "absolute", left: pad, right: pad, bottom: pad * 1.1, textAlign: "center", fontFamily: FONT(look, "body"), color: col(look, "ink"), fontSize: 26 * px }}>{L.caption}</div>}
    </div>
  );
};

/* ---------------------------------------------------------------- Texto */
export const TextLayer: React.FC<{ L: any }> = ({ L }) => {
  const { look } = useScene();
  const frame = useCurrentFrame();
  const { fps, height, width } = useVideoConfig();
  const kind = L.style ?? "title";
  const unit = Math.min(width, height * 0.5625) / 1080 * (width > height ? 1.35 : 1); // escala por formato
  const size0 = (L.size ?? (kind === "kicker" ? 2.2 : kind === "lower" ? 2.6 : kind === "quote" ? 4.2 : 6.5)) / 100 * height;
  // auto-ajuste: encolhe o texto para a linha mais longa caber na largura da camada
  const maxChars = Math.max(1, ...String(L.text ?? "").replace(/\*/g, "").split("|").map((l) => l.trim().length));
  const upperFit = L.upper ?? (kind === "title" || kind === "kicker");
  const boxW = ((L.w ?? 86) / 100) * width;
  const fit = kind === "title" || kind === "quote" ? Math.min(1, boxW / (maxChars * (upperFit ? 0.64 : 0.54) * size0 + size0 * 0.6)) : 1;
  const size = size0 * fit;
  const ink = col(look, L.color ?? (kind === "lower" ? "#ffffff" : "ink"));
  const accent = col(look, L.accent ?? "accent");
  const lines = parseRich(L.text);
  const family = kind === "quote" ? FONT(look, "serif") : kind === "kicker" || kind === "lower" ? FONT(look, "body") : FONT(look, "display");
  const upper = L.upper ?? (kind === "title" || kind === "kicker");
  const stagger = Math.round((L.stagger ?? 0.06) * fps);
  let wi = 0;
  const words = (seg: { text: string; hi: boolean }, li: number) => seg.text.split(/(\s+)/).map((w, i) => {
    if (/^\s+$/.test(w) || !w) return <span key={`${li}-${i}`}>{w}</span>;
    const k = wi++;
    const p = L.kinetic === false ? 1 : prog(frame, k * stagger, Math.round(0.35 * fps));
    const hiP = prog(frame, k * stagger + 4, Math.round(0.4 * fps));
    return (
      <span key={`${li}-${i}`} style={{ display: "inline-block", position: "relative", opacity: p, transform: `translateY(${(1 - p) * size * 0.35}px)`, color: seg.hi && L.marker === false ? accent : ink, padding: seg.hi && L.marker !== false ? `0 ${size * 0.14}px` : 0, margin: seg.hi && L.marker !== false ? `0 ${size * 0.04}px` : 0 }}>
        {seg.hi && L.marker !== false && <span style={{ position: "absolute", inset: `${size * 0.06}px 0 ${size * 0.02}px 0`, background: accent, transform: `scaleX(${hiP}) skewX(-6deg)`, transformOrigin: "left", zIndex: -1, borderRadius: size * 0.06 }} />}
        <span style={{ position: "relative", color: seg.hi && L.marker !== false ? col(look, L.markerText ?? "onAccent", "#111") : undefined }}>{w}</span>
      </span>
    );
  });
  const body = lines.map((segs, li) => <div key={li}>{segs.map((s, si) => <React.Fragment key={si}>{words(s, li * 100 + si)}</React.Fragment>)}</div>);
  const base: React.CSSProperties = { fontFamily: family, fontSize: size, lineHeight: kind === "quote" ? 1.2 : 1.02, textTransform: upper ? "uppercase" : "none", textAlign: L.align ?? (kind === "lower" ? "left" : "center"), color: ink, letterSpacing: kind === "kicker" ? "0.14em" : "-0.01em", fontWeight: kind === "title" ? (look.titleWeight ?? 400) : 700, fontStyle: kind === "quote" ? "italic" : "normal", textShadow: L.shadow ? "0 4px 18px rgba(0,0,0,.45)" : undefined };
  if (kind === "kicker") return <div style={{ ...base, display: "inline-block", background: accent, color: col(look, "onAccent", "#111"), padding: `${size * 0.35}px ${size * 0.8}px`, borderRadius: 999 }}>{body}</div>;
  if (kind === "lower") return (
    <div style={{ display: "flex", background: col(look, L.bg ?? "ink"), boxShadow: `0 10px 30px rgba(0,0,0,.35)` }}>
      <div style={{ width: size * 0.4, background: accent }} />
      <div style={{ ...base, padding: `${size * 0.5}px ${size * 0.9}px`, textTransform: "none" }}>{body}{L.sub && <div style={{ fontSize: size * 0.62, opacity: 0.8, fontWeight: 400, marginTop: size * 0.2 }}>{L.sub}</div>}</div>
    </div>
  );
  if (kind === "quote") return (
    <div style={{ position: "relative", padding: `0 ${size * 0.4}px` }}>
      <div style={{ fontFamily: FONT(look, "serif"), fontSize: size * 3, lineHeight: 0.6, color: accent, height: size * 1.1 }}>“</div>
      <div style={base}>{body}</div>
      {L.by && <div style={{ marginTop: size * 0.5, fontFamily: FONT(look, "body"), fontSize: size * 0.5, color: col(look, "muted"), textAlign: base.textAlign as any }}>— {L.by}</div>}
    </div>
  );
  return <div style={base}>{body}</div>;
};

/* ---------------------------------------------------------------- Número que sobe */
export const StatLayer: React.FC<{ L: any }> = ({ L }) => {
  const { look } = useScene();
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const p = prog(frame, 0, Math.round((L.countDur ?? 1.3) * fps), easeInOut);
  const dec = L.decimals ?? 0;
  const v = lerp(L.from ?? 0, L.value ?? 0, p);
  const txt = v.toLocaleString(L.locale ?? "pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const size = (L.size ?? 12) / 100 * height;
  return (
    <div style={{ textAlign: "center", fontFamily: FONT(look, "display") }}>
      <div style={{ fontSize: size, lineHeight: 1, color: col(look, L.color ?? "accent"), textShadow: `0 ${size * 0.04}px 0 rgba(0,0,0,.18)` }}>{L.prefix ?? ""}{txt}<span style={{ fontSize: size * 0.55 }}>{L.suffix ?? ""}</span></div>
      {L.label && <div style={{ fontFamily: FONT(look, "body"), fontWeight: 700, fontSize: size * 0.2, color: col(look, "ink"), marginTop: size * 0.12, lineHeight: 1.15 }}>{L.label}</div>}
    </div>
  );
};

/* ---------------------------------------------------------------- Gráfico (barras e linha) */
export const ChartLayer: React.FC<{ L: any }> = ({ L }) => {
  const { look } = useScene();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const data: { label: string; value: number; color?: string }[] = L.data ?? [];
  const W = 1000, H = L.ratio ? 1000 / L.ratio : 620, padL = 40, padB = 90, padT = L.title ? 90 : 30;
  const max = L.max ?? Math.max(...data.map((d) => d.value), 1);
  const min = L.min ?? 0;
  const plotW = W - padL - 20, plotH = H - padB - padT;
  const ink = col(look, "ink"), accent = col(look, "accent"), muted = col(look, "muted", "#888");
  const n = data.length;
  const pos = (i: number, v: number) => [padL + (n === 1 ? plotW / 2 : (L.type === "line" ? (i / (n - 1)) * plotW : (i + 0.5) * (plotW / n))), padT + plotH - ((v - min) / (max - min)) * plotH];
  const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: L.decimals ?? 1 }) + (L.suffix ?? "");
  const fam = FONT(look, "body");
  const els: React.ReactNode[] = [];
  if (L.type === "line") {
    const pts = data.map((d, i) => pos(i, d.value));
    const dpath = pts.map((q, i) => `${i ? "L" : "M"}${q[0]},${q[1]}`).join(" ");
    const dp = prog(frame, 0, Math.round(1.4 * fps), easeInOut);
    els.push(<path key="l" d={dpath} fill="none" stroke={accent} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - dp} />);
    pts.forEach((q, i) => { const shown = dp >= i / Math.max(1, n - 1) - 0.001; if (shown) els.push(<circle key={`c${i}`} cx={q[0]} cy={q[1]} r={L.highlight === i ? 16 : 10} fill={L.highlight === i ? col(look, "accent2") : accent} stroke={col(look, "bg")} strokeWidth={4} />); });
  } else {
    const bw = (plotW / n) * 0.64;
    data.forEach((d, i) => {
      const p = prog(frame, i * 5, Math.round(0.6 * fps));
      const [cx, cy] = pos(i, d.value);
      const hgt = (padT + plotH - cy) * p;
      const c = d.color ? col(look, d.color) : L.highlight === i ? col(look, "accent2") : accent;
      els.push(<rect key={`b${i}`} x={cx - bw / 2} y={padT + plotH - hgt} width={bw} height={hgt} rx={8} fill={c} />);
      els.push(<text key={`v${i}`} x={cx} y={padT + plotH - hgt - 14} textAnchor="middle" fontFamily={fam} fontWeight={800} fontSize={34} fill={ink} opacity={p}>{fmt(d.value * p)}</text>);
    });
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
      {L.title && <text x={padL} y={50} fontFamily={FONT(look, "display")} fontSize={46} fill={ink}>{L.title}</text>}
      <line x1={padL} x2={W - 20} y1={padT + plotH} y2={padT + plotH} stroke={muted} strokeWidth={3} />
      {els}
      {data.map((d, i) => <text key={`t${i}`} x={pos(i, 0)[0]} y={padT + plotH + 44} textAnchor="middle" fontFamily={fam} fontWeight={600} fontSize={30} fill={ink}>{d.label}</text>)}
      {L.source && <text x={W - 20} y={H - 8} textAnchor="end" fontFamily={fam} fontSize={22} fill={muted}>Fonte: {L.source}</text>}
    </svg>
  );
};

/* ---------------------------------------------------------------- Anotações desenhadas à mão (círculo, sublinhado, seta) */
export const AnnotLayer: React.FC<{ L: any }> = ({ L }) => {
  const { look } = useScene();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const p = prog(frame, 0, Math.round((L.drawDur ?? 0.7) * fps), easeInOut);
  const r = rng(hashStr(JSON.stringify(L)));
  const jit = (a: number) => (r() - 0.5) * a;
  const color = col(look, L.color ?? "accent2");
  const sw = (L.stroke ?? 0.6) / 100 * width;
  const X = (v: number) => (v / 100) * width, Y = (v: number) => (v / 100) * height;
  let d = "";
  if (L.shape === "arrow") {
    const [x1, y1] = L.from ?? [30, 60], [x2, y2] = L.to ?? [60, 40];
    const mx = (x1 + x2) / 2 + jit(4), my = (y1 + y2) / 2 + jit(4) - 6;
    const ang = Math.atan2(Y(y2) - Y(my), X(x2) - X(mx));
    const hs = sw * 7;
    d = `M${X(x1)},${Y(y1)} Q${X(mx)},${Y(my)} ${X(x2)},${Y(y2)} M${X(x2) - Math.cos(ang - 0.45) * hs},${Y(y2) - Math.sin(ang - 0.45) * hs} L${X(x2)},${Y(y2)} L${X(x2) - Math.cos(ang + 0.45) * hs},${Y(y2) - Math.sin(ang + 0.45) * hs}`;
  } else if (L.shape === "underline") {
    const [x, y] = [L.x ?? 50, L.y ?? 50]; const w = L.w ?? 30;
    d = `M${X(x - w / 2)},${Y(y) + jit(6)} Q${X(x)},${Y(y) + jit(14) + 8} ${X(x + w / 2)},${Y(y) + jit(6)}`;
  } else {
    const cx = X(L.x ?? 50), cy = Y(L.y ?? 50), rx = X((L.w ?? 30) / 2), ry = Y((L.h ?? 12) / 2);
    const pts: string[] = [];
    const turns = 1.12, start = -2.2 + jit(0.4);
    for (let i = 0; i <= 48; i++) { const a = start + (i / 48) * Math.PI * 2 * turns; const k = 1 + jit(0.04) + (i / 48) * 0.05; pts.push(`${i ? "L" : "M"}${cx + Math.cos(a) * rx * k},${cy + Math.sin(a) * ry * k}`); }
    d = pts.join(" ");
  }
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

/* ---------------------------------------------------------------- Vídeo (arquivo local) */
export const VideoLayer: React.FC<{ L: any }> = ({ L }) => {
  const { slug, assets, look } = useScene();
  const { width, fps } = useVideoConfig();
  const a = assets[L.src];
  if (!a?.file) return <div style={{ background: "#222", color: "#fff", padding: 20, aspectRatio: "16/9" }}>vídeo ausente: {L.src}</div>;
  return <div style={{ borderRadius: 10 * width / 1080, overflow: "hidden", boxShadow: "0 16px 34px rgba(0,0,0,.35)" }}><OffthreadVideo src={staticFile(`${slug}/assets/${a.file}`)} muted={L.muted !== false} startFrom={Math.round((L.startAt ?? 0) * fps)} style={{ width: "100%", display: "block" }} /></div>;
};

/* ---------------------------------------------------------------- Clipe (vídeo) sobreposto: mesmos campos da foto + startAt/endAt/volume/rate/fit */
export const ClipLayer: React.FC<{ L: any }> = ({ L }) => {
  const { slug, assets, look } = useScene();
  const { fps, width } = useVideoConfig();
  const a = assets[L.src];
  const px = width / 1080;
  const aspect = L.aspect ?? (a?.width && a?.height ? a.width / a.height : 16 / 9);
  const frameKind = L.frame ?? look.frame ?? "plain";
  const credit = a?.credit && L.credit !== false && look.showCredits !== false ? a.credit : null;
  const muted = L.muted !== false;
  const startFrom = Math.max(0, Math.round((L.startAt ?? 0) * fps));
  const endAt = L.endAt != null ? Math.max(startFrom + 1, Math.round(L.endAt * fps)) : undefined;
  const radius = frameKind === "plain" ? 0 : 10 * px;
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: String(aspect), overflow: "hidden", background: "#222", borderRadius: radius, boxShadow: frameKind === "plain" ? undefined : "0 16px 34px rgba(0,0,0,.35)", border: frameKind === "paper" ? `${6 * px}px solid ${col(look, "paper", "#fff")}` : undefined }}>
      {a?.file ? (
        <OffthreadVideo src={staticFile(`${slug}/assets/${a.file}`)} muted={muted} volume={muted ? 0 : (L.volume ?? 1)} playbackRate={L.rate ?? 1} startFrom={startFrom} endAt={endAt}
          style={{ width: "100%", height: "100%", objectFit: L.fit ?? "cover", display: "block" }} />
      ) : (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", fontFamily: FONT(look, "body"), fontSize: 26 * px, textAlign: "center", padding: 20 * px, background: `linear-gradient(135deg, ${col(look, "accent")}, ${col(look, "accent2")})` }}>clipe ausente: {L.src}</div>
      )}
      {credit && (
        <div style={{ position: "absolute", left: 0, bottom: 0, maxWidth: "100%", padding: `${3 * px}px ${8 * px}px`, background: "rgba(0,0,0,.55)", color: "#fff", fontFamily: FONT(look, "body"), fontSize: 15 * px, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{credit}</div>
      )}
    </div>
  );
};
