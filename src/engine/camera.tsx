import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ease, Ease, lerp } from "./util";

export type CamPose = { pos: number[]; look: number[]; fov?: number };
export type CamSpec = {
  from: CamPose; to?: CamPose; ease?: Ease; shake?: number;
  /** Vários pontos: [{ f, pos, look, fov }] com interpolação suave. */
  keys?: (CamPose & { f: number })[];
  /** Respiração de câmera na mão (0.02 sutil, 0.08 tenso) e inclinação holandesa em graus. */
  handheld?: number; roll?: number; rollEnd?: number;
  orbit?: { center: number[]; radius: number; height: number; startDeg: number; endDeg: number; look?: number[]; fov?: number };
};

const v3 = (a: number[], b: number[], k: number) => a.map((x, i) => lerp(x, b[i], k));

/** Câmera por keyframes (from -> to), órbita opcional e tremor de mão leve. */
export const CameraRig: React.FC<{ cam: CamSpec; frame: number; dur: number }> = ({ cam, frame, dur }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const k = ease(cam.ease ?? "inOut", frame / Math.max(1, dur));
    let pos: number[], look: number[], fov: number;
    if (cam.orbit) {
      const o = cam.orbit, a = (lerp(o.startDeg, o.endDeg, k) * Math.PI) / 180;
      pos = [o.center[0] + Math.sin(a) * o.radius, o.height, o.center[2] + Math.cos(a) * o.radius];
      look = o.look ?? o.center; fov = o.fov ?? 40;
    } else if (cam.keys?.length) {
      const K = cam.keys;
      let i = 0;
      K.forEach((q, n) => { if (frame >= q.f && n < K.length - 1) i = n; });
      const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
      const u = ease(cam.ease ?? "inOut", (frame - a.f) / Math.max(1, b.f - a.f));
      pos = v3(a.pos, b.pos, u); look = v3(a.look, b.look, u); fov = lerp(a.fov ?? 40, b.fov ?? a.fov ?? 40, u);
    } else {
      const to = cam.to ?? cam.from;
      pos = v3(cam.from.pos, to.pos, k); look = v3(cam.from.look, to.look, k);
      fov = lerp(cam.from.fov ?? 40, to.fov ?? cam.from.fov ?? 40, k);
    }
    const s = cam.shake ?? 0;
    if (s) { pos = [pos[0] + Math.sin(frame * 0.7) * s, pos[1] + Math.cos(frame * 0.9) * s, pos[2]]; }
    const h = cam.handheld ?? 0;
    if (h) {
      const t = frame / 30;
      pos = [pos[0] + (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1)) * h, pos[1] + (Math.sin(t * 1.7 + 2) + Math.sin(t * 3.3)) * h * 0.7, pos[2] + Math.sin(t * 1.1 + 4) * h];
      look = [look[0] + Math.sin(t * 0.9 + 3) * h * 0.6, look[1] + Math.sin(t * 1.4 + 5) * h * 0.6, look[2]];
    }
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(pos[0], pos[1], pos[2]);
    c.fov = fov; c.near = 0.1; c.far = 600; c.updateProjectionMatrix();
    c.lookAt(look[0], look[1], look[2]);
    const roll = lerp(cam.roll ?? 0, cam.rollEnd ?? cam.roll ?? 0, k);
    if (roll) c.rotateZ((roll * Math.PI) / 180);
  });
  return null;
};
