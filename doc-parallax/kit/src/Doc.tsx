// Composição Remotion do motor doc-parallax: um canvas WebGL desenhado quadro a quadro pelo Engine.
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Engine } from "./engine";
import { Timeline } from "./tl";
import { FONT } from "./gfx";

const loadFonts = async () => {
  const list: [string, string, FontFaceDescriptors][] = [
    [FONT.sans, "fonts/Montserrat.ttf", { weight: "100 900" }],
    [FONT.serif, "fonts/PlayfairDisplay.ttf", { weight: "400 900", style: "normal" }],
    [FONT.type, "fonts/SpecialElite.ttf", {}],
  ];
  for (const [fam, f, d] of list) {
    const ff = new FontFace(fam, `url(${staticFile(f)})`, d); await ff.load(); (document.fonts as any).add(ff);
  }
  // itálico sintético para citações: a Playfair variável não tem eixo ital; o canvas faz "oblique"
};

export const Doc: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [eng, setEng] = useState<Engine | null>(null);
  const [boot] = useState(() => delayRender("doc-parallax: fontes e motor", { timeoutInMilliseconds: 170000 }));
  useEffect(() => {
    let dead = false;
    loadFonts().then(() => {
      if (dead || !canvas.current) return;
      setEng(new Engine(canvas.current, tl, width, height, (p) => staticFile(p)));
      continueRender(boot);
    }).catch((e) => { console.error("doc-parallax:", e); continueRender(boot); });
    return () => { dead = true; };
  }, []);
  useEffect(() => {
    if (!eng) return;
    const h = delayRender(`quadro ${frame}`, { timeoutInMilliseconds: 170000 });
    eng.draw(frame / tl.fps).then(() => continueRender(h)).catch((e) => { console.error("doc-parallax quadro", frame, e); continueRender(h); });
  }, [eng, frame]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
