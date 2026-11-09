import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { CameraRig } from "./camera";
import { Character, evalPose } from "./rig";
import { Scenario } from "./world";
import { FrameCtx, PaletteCtx, StyleCtx } from "./context";
import { gradeColor } from "./util";
import { SceneCtx } from "../explainer/ctx";
import { ClipLayer, Layer, PhotoLayer } from "../explainer/layers";

export type Bible = { characters: Record<string, any>; scenarios: Record<string, any>; styles: Record<string, any> };

const Lights: React.FC<{ style: any }> = ({ style }) => {
  const L = style.light ?? {};
  const g = style.grade;
  const sun = L.sun;
  const sm = style.shadowMap ?? 1024;
  return (
    <>
      {L.ambient && <ambientLight color={gradeColor(L.ambient.color, g)} intensity={L.ambient.intensity} />}
      {L.hemi && <hemisphereLight args={[gradeColor(L.hemi.sky, g), gradeColor(L.hemi.ground, g), L.hemi.intensity]} />}
      {sun && (
        <directionalLight color={gradeColor(sun.color, g)} intensity={sun.intensity} position={sun.pos} castShadow={!!style.shadows}
          shadow-mapSize-width={sm} shadow-mapSize-height={sm}
          shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}
          shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0006} />
      )}
    </>
  );
};

/** Overlays HTML sobre o 3D: stat (número grande), label (rótulo) e title. Sempre nítidos (fora do canvas). */
const Overlay: React.FC<{ o: any; frame: number; style: any }> = ({ o, frame, style }) => {
  const { fps, height } = useVideoConfig();
  const from = o.from ?? 0, dur = o.dur ?? 60;
  if (frame < from || frame > from + dur) return null;
  const t = frame - from;
  const pop = spring({ frame: t, fps, config: { damping: 12, stiffness: 160 } });
  const out = interpolate(t, [dur - 6, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pos = o.pos ?? "top";
  const top = pos === "top" ? height * 0.12 : pos === "center" ? height * 0.38 : height * 0.62;
  const ov = style.overlay ?? {};
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: out, transform: `scale(${0.6 + 0.4 * pop})` }}>
      <div style={{ background: ov.panel ?? "rgba(0,0,0,.7)", color: ov.text ?? "#fff", borderRadius: 28, padding: "22px 40px", textAlign: "center", maxWidth: "86%", fontFamily: style.caption?.font ?? "sans-serif" }}>
        {o.type === "stat" && <div style={{ fontSize: height * 0.07, color: ov.accent ?? "#ffd23f", lineHeight: 1 }}>{o.value}</div>}
        <div style={{ fontSize: o.type === "stat" ? height * 0.024 : height * 0.034, marginTop: o.type === "stat" ? 10 : 0 }}>{o.text ?? o.label}</div>
      </div>
    </div>
  );
};

/** Overlay de foto real sobre a cena 3D: `{type:"photo", src, x, y, w, in, out, frame, rot, ...}` (mesmos campos da camada `photo` do explicativo; `in`/`out` em segundos). */
const PhotoOverlay: React.FC<{ o: any; slug: string; look: any; assets: any; dur: number; ov?: number }> = ({ o, slug, look, assets, dur, ov = 0 }) => {
  const L = { x: 50, y: 50, w: 60, enter: "pop", frame: "paper", ...o, kind: "photo" };
  return (
    <SceneCtx.Provider value={{ slug, look, assets, ov, dur }}>
      <Layer L={L}><PhotoLayer L={L} /></Layer>
    </SceneCtx.Provider>
  );
};

/** Overlay de clipe (vídeo) sobre a cena 3D: `{type:"clip", src, x, y, w, in, out, startAt, endAt, muted, volume, rate, fit, frame, credit}`; `src` é um asset de vídeo (assets.json). */
const ClipOverlay: React.FC<{ o: any; slug: string; look: any; assets: any; dur: number; ov?: number }> = ({ o, slug, look, assets, dur, ov = 0 }) => {
  const L = { x: 50, y: 50, w: 60, enter: "pop", frame: "plain", ...o, kind: "clip" };
  return (
    <SceneCtx.Provider value={{ slug, look, assets, ov, dur }}>
      <Layer L={L}><ClipLayer L={L} /></Layer>
    </SceneCtx.Provider>
  );
};

export const Shot: React.FC<{ shot: any; bible: Bible; defaultStyle: string; defaultScenario: string; dur: number; frame: number; slug?: string; look?: any; assets?: any; ov?: number }> = ({ shot, bible, defaultStyle, defaultScenario, dur, frame, slug = "", look = {}, assets = {}, ov = 0 }) => {
  const { width, height } = useVideoConfig();
  const rawStyle = bible.styles[shot.style ?? defaultStyle] ?? { material: "flat", grade: {} };
  const R = rawStyle.render ?? {};
  const ps = Math.max(1, R.pixelScale ?? 1); // 4 => renderiza a 1/4 da resolução e amplia
  // _res = resolução interna (usada pelo vertex snapping). Memoizado para o contexto não mudar a cada frame.
  const style = useMemo(() => ({ ...rawStyle, _res: [Math.ceil(width / ps), Math.ceil(height / ps)] }), [rawStyle, width, height, ps]);
  const scenario = bible.scenarios[shot.scenario ?? defaultScenario];
  if (!scenario) throw new Error(`Cenário não encontrado: ${shot.scenario ?? defaultScenario}`);
  const palette = { ...(scenario.palette ?? {}), ...(style.palette ?? {}) };
  const bg = gradeColor((scenario.sky ?? style.sky)?.horizon ?? "#000000", style.grade);
  const cam = shot.camera ?? { from: { pos: [0, 2, 8], look: [0, 1, 0] } };

  // Animação em "passos" (ex.: animStep 2 => 15 fps num vídeo de 30 fps), típico de jogos 3D dos anos 90.
  const step = Math.max(1, R.animStep ?? 1);
  const af = frame - (frame % step);

  // Quantização de cor (ex.: colorBits 5 => 15 bits, 32 níveis por canal) via filtro SVG.
  const levels = R.colorBits ? Math.pow(2, R.colorBits) : 0;
  const table = levels ? Array.from({ length: levels }, (_, i) => (i / (levels - 1)).toFixed(4)).join(" ") : "";
  const smooth = R.upscale === "smooth";

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {levels > 0 && (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id="qz" colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues={table} />
              <feFuncG type="discrete" tableValues={table} />
              <feFuncB type="discrete" tableValues={table} />
            </feComponentTransfer>
          </filter>
        </svg>
      )}
      <StyleCtx.Provider value={style}>
        <PaletteCtx.Provider value={palette}>
          <div style={{ position: "absolute", left: 0, top: 0, width, height, filter: levels > 0 ? "url(#qz)" : undefined }}>
            <ThreeCanvas
              width={width} height={height}
              dpr={1 / ps}
              style={{ imageRendering: ps > 1 && !smooth ? "pixelated" : "auto" }}
              shadows={!!style.shadows}
              camera={{ fov: 40, position: [0, 2, 8] }}
              gl={{ antialias: ps === 1 }}
            >
              <color attach="background" args={[bg.getHex()]} />
              <Lights style={style} />
              <CameraRig cam={cam} frame={af} dur={dur} />
              <FrameCtx.Provider value={af}>
                <Scenario scenario={scenario} style={style} frame={af} extraProps={shot.props} particles={shot.particles} />
              </FrameCtx.Provider>
              <FrameCtx.Provider value={af}>
                {(shot.actors ?? []).map((a: any, i: number) => {
                  const spec = bible.characters[a.char];
                  if (!spec) throw new Error(`Personagem não encontrado: ${a.char}`);
                  const body = <Character key={i} spec={spec} actor={a} frame={af} dur={dur} />;
                  // Quem está a bordo balança com a nau: herda o movimento da raiz do navio.
                  const shipA = a.ride !== undefined ? shot.actors[a.ride] : null;
                  if (!shipA) return body;
                  const sp = shipA.pos ?? [0, 0, 0], ry = ((shipA.rotY ?? 0) * Math.PI) / 180;
                  const r = evalPose(bible.characters[shipA.char], shipA, af).root ?? [0, 0, 0];
                  const off = evalPose(bible.characters[shipA.char], shipA, af)["@root"] ?? [0, 0, 0];
                  return (
                    <group key={i} position={[sp[0] + off[0], sp[1] + off[1], sp[2] + off[2]]} rotation={[0, ry, 0]}>
                      <group rotation={[(r[0] * Math.PI) / 180, (r[1] * Math.PI) / 180, (r[2] * Math.PI) / 180]}>
                        <group rotation={[0, -ry, 0]}><group position={[-sp[0], -sp[1], -sp[2]]}>{body}</group></group>
                      </group>
                    </group>
                  );
                })}
              </FrameCtx.Provider>
            </ThreeCanvas>
          </div>
        </PaletteCtx.Provider>
      </StyleCtx.Provider>
      {(shot.overlays ?? []).map((o: any, i: number) =>
        o.type === "photo"
          ? <PhotoOverlay key={i} o={o} slug={slug} look={look} assets={assets} dur={dur} ov={ov} />
          : o.type === "clip"
            ? <ClipOverlay key={i} o={o} slug={slug} look={look} assets={assets} dur={dur} ov={ov} />
            : <Overlay key={i} o={o} frame={frame} style={style} />)}
    </AbsoluteFill>
  );
};
