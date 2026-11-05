import React, { useContext } from "react";
import { StyleCtx } from "./context";
import { Part } from "./geo";
import { deg, ease, Ease, lerp, resolveColor } from "./util";

type Vec = number[];
export type CharSpec = {
  id: string; palette: Record<string, string>;
  joints: Record<string, { parent: string | null; pos: Vec }>;
  parts: any[]; poses: Record<string, Record<string, Vec>>;
  clips?: Record<string, { loop: number; keys: { f: number; pose: string; ease?: Ease }[] }>;
};
export type PoseKey = { f: number; pose: string; ease?: Ease };
export type Actor = {
  char: string; pos?: Vec; rotY?: number; scale?: number;
  clip?: string; speed?: number; poseKeys?: PoseKey[];
  move?: { to: Vec; from?: Vec; ease?: Ease; faceMove?: boolean };
  talk?: boolean; hide?: boolean; sink?: number;
  /** Encadeia ações com crossfade: [{ at, clip | pose, speed? }]. */
  seq?: { at: number; clip?: string; pose?: string; speed?: number; fade?: number }[];
  /** Trajeto: [{ f, pos, ease? }]; o personagem vira para onde anda (a não ser que tenha rotY). */
  path?: { f: number; pos: Vec; ease?: Ease }[];
  /** Fase do movimento secundário: evita que todos respirem juntos. */
  seed?: number;
};
type PoseMap = Record<string, Vec>;

const blend = (a: PoseMap, b: PoseMap, k: number): PoseMap => {
  const out: PoseMap = {};
  const names = new Set([...Object.keys(a), ...Object.keys(b)]);
  names.forEach((n) => {
    const va = a[n] ?? [0, 0, 0], vb = b[n] ?? [0, 0, 0];
    out[n] = [lerp(va[0], vb[0], k), lerp(va[1], vb[1], k), lerp(va[2], vb[2], k)];
  });
  return out;
};

const sampleKeys = (spec: CharSpec, keys: PoseKey[], t: number): PoseMap => {
  if (!keys.length) return {};
  const P = (n: string) => spec.poses[n] ?? {};
  if (t <= keys[0].f) return P(keys[0].pose);
  const last = keys[keys.length - 1];
  if (t >= last.f) return P(last.pose);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.f && t <= b.f) return blend(P(a.pose), P(b.pose), ease(b.ease, (t - a.f) / Math.max(1, b.f - a.f)));
  }
  return P(last.pose);
};

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** Clip em loop com spline Catmull-Rom: passa por todas as poses sem parar em nenhuma. */
const sampleLoop = (spec: CharSpec, clip: NonNullable<CharSpec["clips"]>[string], t: number): PoseMap => {
  const keys = clip.keys[clip.keys.length - 1].f >= clip.loop ? clip.keys.slice(0, -1) : clip.keys;
  const n = keys.length;
  if (n < 2) return spec.poses[keys[0]?.pose] ?? {};
  let i = n - 1;
  for (let k = 0; k < n; k++) if (t >= keys[k].f) i = k;
  const nextF = i + 1 < n ? keys[i + 1].f : clip.loop;
  const u = (t - keys[i].f) / Math.max(1, nextF - keys[i].f);
  const at = (k: number) => spec.poses[keys[(k + n) % n].pose] ?? {};
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  const out: PoseMap = {};
  new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c), ...Object.keys(d)]).forEach((name) => {
    const z = [0, 0, 0], A = a[name] ?? z, B = b[name] ?? z, C = c[name] ?? z, D = d[name] ?? z;
    out[name] = [0, 1, 2].map((q) => cr(A[q], B[q], C[q], D[q], u));
  });
  return out;
};

const playClip = (spec: CharSpec, name: string | undefined, poseName: string | undefined, t: number, speed = 1): PoseMap => {
  if (poseName) return spec.poses[poseName] ?? {};
  const c = name ? spec.clips?.[name] : undefined;
  if (!c) return spec.poses.idle ?? {};
  if (c.loop <= 0) return sampleKeys(spec, c.keys, t * speed); // clip de uma vez (once)
  return sampleLoop(spec, c, (t * speed) % c.loop);
};

/** Respiração, olhar e transferência de peso: nada fica congelado entre uma ação e outra. */
const secondary = (pose: PoseMap, t: number, seed: number): PoseMap => {
  const out = { ...pose };
  const add = (j: string, v: Vec) => { const b = out[j] ?? [0, 0, 0]; out[j] = [b[0] + v[0], b[1] + v[1], b[2] + v[2]]; };
  const s = t / 30 + seed * 3.7;
  add("torso", [Math.sin(s * 2.1) * 1.3, 0, Math.sin(s * 0.7) * 0.8]);
  add("head", [Math.sin(s * 1.1) * 2, Math.sin(s * 0.53) * 7 + Math.sin(s * 0.17) * 5, 0]);
  add("armL", [Math.sin(s * 2.1 + 1) * 1.1, 0, -Math.abs(Math.sin(s)) * 1.2]);
  add("armR", [Math.sin(s * 2.1 + 2) * 1.1, 0, Math.abs(Math.sin(s)) * 1.2]);
  return out;
};

/** Pose final no frame t: seq (com crossfade) ou clip como base; poseKeys têm prioridade. */
export const evalPose = (spec: CharSpec, actor: Actor, t: number): PoseMap => {
  let pose: PoseMap = {};
  if (actor.seq?.length) {
    const q = actor.seq;
    let i = 0;
    q.forEach((e, k) => { if (t >= e.at) i = k; });
    const cur = q[i], prev = q[i - 1];
    pose = playClip(spec, cur.clip, cur.pose, t - cur.at, cur.speed);
    const fade = cur.fade ?? 7;
    if (prev && t - cur.at < fade) {
      pose = blend(playClip(spec, prev.clip, prev.pose, t - prev.at, prev.speed), pose, ease("inOut", (t - cur.at) / fade));
    }
  } else if (actor.clip && spec.clips?.[actor.clip]) {
    pose = playClip(spec, actor.clip, undefined, t, actor.speed);
  } else if (spec.poses.idle) pose = spec.poses.idle;
  if (actor.poseKeys?.length) pose = sampleKeys(spec, actor.poseKeys, t);
  return spec.joints.shinL ? secondary(pose, t, actor.seed ?? (actor.pos?.[0] ?? 0) * 3 + (actor.pos?.[2] ?? 0)) : pose;
};

const Joint: React.FC<{ spec: CharSpec; name: string; pose: PoseMap; frame: number; talk?: boolean }> = ({ spec, name, pose, frame, talk }) => {
  const j = spec.joints[name];
  const rot = pose[name] ?? [0, 0, 0];
  const off = pose["@" + name] ?? [0, 0, 0];
  const children = Object.keys(spec.joints).filter((k) => spec.joints[k].parent === name);
  const blinkClosed = frame % 96 < 3;
  return (
    <group
      position={[j.pos[0] + off[0], j.pos[1] + off[1], j.pos[2] + off[2]]}
      rotation={[deg(rot[0]), deg(rot[1]), deg(rot[2])]}
    >
      {spec.parts.filter((p) => (p.joint ?? "root") === name).map((p, i) => {
        const mul = p.blink && blinkClosed ? [1, 0.1, 1] : p.talk && talk ? [1, 1 + 0.6 * Math.abs(Math.sin(frame * 0.9)), 1] : undefined;
        return <Part key={i} spec={p} color={resolveColor(p.color ?? "#fff", spec.palette)} scaleMul={mul} palette={spec.palette} />;
      })}
      {children.map((c) => <Joint key={c} spec={spec} name={c} pose={pose} frame={frame} talk={talk} />)}
    </group>
  );
};

/** Personagem rigado: hierarquia de juntas, poses e clips. */
export const Character: React.FC<{ spec: CharSpec; actor: Actor; frame: number; dur: number }> = ({ spec, actor, frame, dur }) => {
  const style = useContext(StyleCtx); // hook antes de qualquer return
  if (actor.hide) return null;
  const pose = evalPose(spec, actor, frame);
  let pos = actor.pos ?? [0, 0, 0];
  let rotY = actor.rotY ?? 0;
  if (actor.move) {
    const from = actor.move.from ?? actor.pos ?? [0, 0, 0];
    const k = ease(actor.move.ease ?? "inOut", frame / Math.max(1, dur));
    pos = [lerp(from[0], actor.move.to[0], k), lerp(from[1], actor.move.to[1], k), lerp(from[2], actor.move.to[2], k)];
    if (actor.move.faceMove !== false && actor.rotY === undefined) {
      rotY = (Math.atan2(actor.move.to[0] - from[0], actor.move.to[2] - from[2]) * 180) / Math.PI;
    }
  }
  if (actor.path?.length) {
    const P = actor.path;
    let i = 0;
    P.forEach((k, q) => { if (frame >= k.f && q < P.length - 1) i = q; });
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
    const k = frame <= a.f ? 0 : ease(b.ease ?? "linear", (frame - a.f) / Math.max(1, b.f - a.f));
    pos = a.pos.map((v, q) => lerp(v, b.pos[q], k));
    if (actor.rotY === undefined && (a.pos[0] !== b.pos[0] || a.pos[2] !== b.pos[2])) {
      rotY = (Math.atan2(b.pos[0] - a.pos[0], b.pos[2] - a.pos[2]) * 180) / Math.PI;
    }
  }
  const s = actor.scale ?? 1;
  return (
    <group position={[pos[0], pos[1] - (actor.sink ?? 0), pos[2]]} rotation={[0, deg(rotY), 0]} scale={[s, s, s]}>
      <Joint spec={spec} name="root" pose={pose} frame={frame} talk={actor.talk} />
      {style.blobShadow && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[style.blobShadow.radius ?? 0.55, 10]} />
          <meshBasicMaterial color="#000000" transparent opacity={style.blobShadow.opacity ?? 0.35} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
