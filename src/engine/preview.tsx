import React from "react";
import { useCurrentFrame } from "remotion";
import data from "../generated/data.json";
import { Shot } from "./shot";

/** Pré-visualização para revisar a bible (dist/camY/lookY aproximam a câmera de bichos pequenos; gap = espaço entre personagens; at = frame inicial; pose = pose fixa (ex.: crouch); yaw = giro dos personagens em graus: 0, 90, 180 para turnaround): --props '{"scenario":"tundra-nevada","style":"lowpoly-dia","chars":["raposa-guia","explorador"]}' */
export const Preview: React.FC<{ scenario: string; style: string; chars: string[]; clip?: string; yaw?: number; dist?: number; lookY?: number; camY?: number; gap?: number; at?: number; pose?: string; camYaw?: number }> = ({ scenario, style, chars, clip, yaw, dist, lookY, camY, gap, at, pose, camYaw }) => {
  const frame = useCurrentFrame() + (at ?? 0);
  const n = chars.length;
  const actors = chars.map((c, i) => ({ char: c, pos: [(i - (n - 1) / 2) * (gap ?? 2.2), 0, 0], rotY: yaw ?? 25, clip: clip ?? "idle", ...(pose ? { poseKeys: [{ f: 0, pose }] } : {}) }));
  const shot = { id: "P", actors, camera: { from: { pos: [0, camY ?? 1.6, dist ?? 6.5], look: [0, lookY ?? 0.9, 0] }, to: { pos: [1.5, camY ?? 1.6, (dist ?? 6.5) - 0.3], look: [0, lookY ?? 0.9, 0] } } };
  if (camYaw != null) {   // janela de prévia do app: câmera parada, girada em volta do ponto olhado (graus)
    const a = (camYaw * Math.PI) / 180, d = dist ?? 6.5, cam = { pos: [Math.sin(a) * d, camY ?? 1.6, Math.cos(a) * d], look: [0, lookY ?? 0.9, 0] };
    shot.camera = { from: cam, to: cam };
  }
  return <Shot shot={shot} bible={(data as any).bible} defaultStyle={style} defaultScenario={scenario} dur={90} frame={frame} />;
};
