import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Player, PlayerRef } from "@remotion/player";
import data from "../generated/data.json";
import { Episode } from "../engine/episode";
import { Preview } from "../engine/preview";
import { LookPreview } from "../explainer/episode";
import "./editor.css";

/* Editor de vídeo embutido: Remotion Player + timeline. Fala com o servidor local do app (main.js) via /api. */

type Shot = { id: string; from: number; dur: number };
type Doc = { episode: any; timeline: any };

const MIN = 6; // frames mínimos por shot
const q = new URLSearchParams(location.search);
const TOKEN = q.get("t") || "";
const SLUG = q.get("slug") || "";
const api = async (p: string, body?: any) => {
  const r = await fetch(p, { method: body ? "POST" : "GET", headers: { "X-Editor-Token": TOKEN, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
};

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const reflow = (shots: Shot[]): Shot[] => { let f = 0; return shots.map((s) => { const o = { ...s, from: f }; f += s.dur; return o; }); };
const fmt = (fr: number, fps: number) => { const s = fr / fps; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`; };

/* ---- operações puras sobre o documento (mantêm a duração total, que é ditada pela voz) ---- */
const indexOfShot = (d: Doc, id: string) => d.timeline.shots.findIndex((s: Shot) => s.id === id);
function moveBoundary(d: Doc, i: number, frame: number): Doc {
  const n = clone(d), S: Shot[] = n.timeline.shots;
  if (i < 0 || i >= S.length - 1) return d;
  const end = S[i + 1].from + S[i + 1].dur;
  const f = Math.max(S[i].from + MIN, Math.min(end - MIN, Math.round(frame)));
  S[i].dur = f - S[i].from; S[i + 1].from = f; S[i + 1].dur = end - f;
  return n;
}
function reorder(d: Doc, id: string, to: number): Doc {
  const n = clone(d), from = indexOfShot(n, id);
  if (from < 0 || from === to) return d;
  const S: Shot[] = n.timeline.shots, E: any[] = n.episode.shots;
  const [s] = S.splice(from, 1); S.splice(to, 0, s);
  const [e] = E.splice(E.findIndex((x) => x.id === id), 1);
  E.splice(to, 0, e);
  n.timeline.shots = reflow(S);
  return n;
}
function removeShot(d: Doc, id: string): Doc {
  const n = clone(d), i = indexOfShot(n, id), S: Shot[] = n.timeline.shots;
  if (S.length < 2 || i < 0) return d;
  const [r] = S.splice(i, 1);
  (i > 0 ? S[i - 1] : S[0]).dur += r.dur;
  n.episode.shots = n.episode.shots.filter((x: any) => x.id !== id);
  n.timeline.shots = reflow(S);
  return n;
}
function splitShot(d: Doc, frame: number): Doc {
  const n = clone(d), S: Shot[] = n.timeline.shots;
  const i = S.findIndex((s) => frame - s.from >= MIN && s.from + s.dur - frame >= MIN);
  if (i < 0) return d;
  const s = S[i];
  const used = new Set(S.map((x) => x.id));
  let k = 2, nid = `${s.id}b`; while (used.has(nid)) nid = `${s.id}b${k++}`;
  const e = n.episode.shots.find((x: any) => x.id === s.id);
  const copy = clone(e); copy.id = nid; delete copy.at;
  n.episode.shots.splice(n.episode.shots.indexOf(e) + 1, 0, copy);
  const second = { id: nid, from: frame, dur: s.from + s.dur - frame };
  s.dur = frame - s.from;
  S.splice(i + 1, 0, second);
  return n;
}
function editShot(d: Doc, id: string, fn: (s: any) => void): Doc {
  const n = clone(d); const s = n.episode.shots.find((x: any) => x.id === id); if (!s) return d; fn(s); return n;
}

/* ---- injeta o documento editado no módulo de dados que o Episode/Explainer leem ---- */
function inject(slug: string, fresh: any, d: Doc) {
  const dd: any = data;
  dd.bible = fresh.bible; dd.config = fresh.config;
  dd.episodes[slug] = { episode: d.episode, timeline: d.timeline, words: fresh.words, assets: fresh.assets };
}

const App: React.FC = () => {
  const [fresh, setFresh] = useState<any>(null);
  const [orig, setOrig] = useState<Doc | null>(null);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [sel, setSel] = useState<string>("");
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(0.9); // px por frame
  const [msg, setMsg] = useState("");
  const [dirty, setDirty] = useState(false);
  const [render, setRender] = useState<any>(null);
  const [drag, setDrag] = useState<any>(null);
  const [stale, setStale] = useState(false); // episódio mudou em disco enquanto há edição local pendente
  const revRef = useRef("");
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const player = useRef<PlayerRef>(null);
  const inputProps = useMemo(() => ({ slug: SLUG, rev: Math.random() }), [doc]); // novo objeto a cada edição: força o Player a reler os dados injetados

  const load = useCallback((first: boolean) => {
    return api(`/api/episode/${SLUG}`).then(async (j) => {
      const d = { episode: j.episode, timeline: j.timeline };
      setFresh(j); setOrig(clone(d)); setDoc(d); setPast([]); setFuture([]); setDirty(false); setStale(false);
      setSel((cur) => (first || !d.episode.shots.some((s: any) => s.id === cur) ? d.timeline.shots[0]?.id || "" : cur));
      revRef.current = (await api(`/api/rev/${SLUG}`)).rev;
      if (!first) setMsg("Atualizado: o episódio foi alterado (pela IA ou outro processo).");
    }).catch((e) => setMsg("Erro ao abrir: " + e.message));
  }, []);
  useEffect(() => { load(true); }, []);
  // a IA/outro processo pode editar os arquivos: recarrega sozinho se não há edição pendente
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const r = (await api(`/api/rev/${SLUG}`)).rev;
        if (!revRef.current || r === revRef.current) return;
        if (dirtyRef.current) setStale(true); else { revRef.current = r; load(false); }
      } catch {}
    }, 1200);
    return () => clearInterval(t);
  }, [load]);

  const commit = useCallback((next: Doc) => { setPast((p) => [...p.slice(-60), doc!]); setFuture([]); setDoc(next); setDirty(true); }, [doc]);
  const undo = () => { if (!past.length) return; setFuture((f) => [doc!, ...f]); setDoc(past[past.length - 1]); setPast(past.slice(0, -1)); setDirty(true); };
  const redo = () => { if (!future.length) return; setPast((p) => [...p, doc!]); setDoc(future[0]); setFuture(future.slice(1)); setDirty(true); };

  const save = useCallback(async () => {
    if (!doc || !orig) return false;
    const fps = doc.timeline.fps;
    const ep = clone(doc.episode);
    const oi: Record<string, number> = {}, of: Record<string, number> = {};
    orig.timeline.shots.forEach((s: Shot, i: number) => { oi[s.id] = i; of[s.id] = s.from; });
    // shots movidos/criados ganham "at": {t} para o plan.py reproduzir a edição
    doc.timeline.shots.forEach((s: Shot, i: number) => {
      const e = ep.shots.find((x: any) => x.id === s.id);
      if (e && i > 0 && (oi[s.id] !== i || of[s.id] !== s.from)) e.at = { t: +(s.from / fps).toFixed(3) };
    });
    try {
      setMsg("Salvando…");
      await api(`/api/save/${SLUG}`, { episode: ep, timeline: doc.timeline });
      setOrig({ episode: clone(ep), timeline: clone(doc.timeline) }); setDirty(false); setMsg("Salvo ✓ (backup .bak criado)");
      try { revRef.current = (await api(`/api/rev/${SLUG}`)).rev; } catch {}
      return true;
    } catch (e: any) { setMsg("Erro ao salvar: " + e.message); return false; }
  }, [doc, orig]);

  const startRender = async (draft: boolean) => {
    if (dirty && !(await save())) return;
    try { await api(`/api/render/${SLUG}`, { draft }); setRender({ running: true, line: "iniciando…" }); } catch (e: any) { setMsg(e.message); }
  };
  useEffect(() => {
    if (!render?.running) return;
    const t = setInterval(async () => { try { setRender(await api("/api/render-status")); } catch {} }, 1500);
    return () => clearInterval(t);
  }, [render?.running]);

  // Player
  useEffect(() => {
    const p = player.current; if (!p) return;
    const onF = (e: any) => setFrame(e.detail.frame), onP = () => setPlaying(true), onS = () => setPlaying(false);
    p.addEventListener("frameupdate", onF); p.addEventListener("play", onP); p.addEventListener("pause", onS);
    return () => { p.removeEventListener("frameupdate", onF); p.removeEventListener("play", onP); p.removeEventListener("pause", onS); };
  }, [fresh]);
  const seek = (f: number) => { const t = doc!.timeline.durationInFrames; const x = Math.max(0, Math.min(t - 1, Math.round(f))); player.current?.seekTo(x); setFrame(x); };

  // informa o app (pai) qual shot/frame está selecionado, como contexto do chat
  useEffect(() => {
    if (window.parent === window) return;
    try { window.parent.postMessage({ type: "editor:selection", slug: SLUG, shot: sel || "", frame }, "*"); } catch {}
  }, [sel, frame]);

  // atalhos
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName; if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      else if (e.code === "Space") { e.preventDefault(); player.current?.toggle(); }
      else if (e.key === "Delete" && sel && doc) { commit(removeShot(doc, sel)); setSel(doc.timeline.shots[Math.max(0, indexOfShot(doc, sel) - 1)]?.id); }
      else if (e.key.toLowerCase() === "s" && doc) commit(splitShot(doc, frame));
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  if (!doc || !fresh) return <div className="boot">{msg || "Carregando editor…"}</div>;

  inject(SLUG, fresh, doc); // antes de renderizar o Player
  const tl = doc.timeline, fps = tl.fps, total = tl.durationInFrames;
  const shots: Shot[] = tl.shots;
  const byId: Record<string, any> = {}; doc.episode.shots.forEach((s: any) => (byId[s.id] = s));
  const cur = sel ? byId[sel] : null, curT = shots.find((s) => s.id === sel);
  const W = Math.max(total * zoom, 300);

  /* ---- arrastos na timeline ---- */
  const startDrag = (e: React.PointerEvent, kind: "edge" | "move", s: Shot, i: number) => {
    e.stopPropagation(); (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setSel(s.id);
    setDrag({ kind, id: s.id, i, x0: e.clientX, dx: 0 });
  };
  const onMove = (e: React.PointerEvent) => { if (drag) setDrag({ ...drag, dx: e.clientX - drag.x0 }); };
  const onUp = () => {
    if (!drag) return;
    const d = drag; setDrag(null);
    if (Math.abs(d.dx) < 3) return;
    const df = d.dx / zoom;
    if (d.kind === "edge") commit(moveBoundary(doc, d.i, shots[d.i].from + shots[d.i].dur + df));
    else {
      const center = shots[d.i].from + shots[d.i].dur / 2 + df;
      const others = shots.filter((x) => x.id !== d.id);
      commit(reorder(doc, d.id, others.filter((x) => x.from + x.dur / 2 < center).length));
    }
  };
  const ticks: number[] = []; for (let t = 0; t <= total / fps; t += zoom < 0.4 ? 10 : zoom < 1.2 ? 5 : 1) ticks.push(t);

  const isVid = (a: any) => /\.(mp4|webm|mov|m4v)$/i.test(a?.file || "");
  const assetIds = ["placeholder", ...Object.keys(fresh.assets || {}).filter((k) => !isVid(fresh.assets[k]))];
  const clipIds = Object.keys(fresh.assets || {}).filter((k) => isVid(fresh.assets[k]));
  const styleIds = Object.keys(fresh.bible.styles || {});

  const field = (label: string, el: React.ReactNode) => <label className="f"><span>{label}</span>{el}</label>;
  const renderInspector = () => {
    if (!cur || !curT) return <div className="muted">Selecione um shot na timeline.</div>;
    const is2d = cur.engine === "explainer" || doc.episode.engine === "explainer";
    const upd = (fn: (s: any) => void) => commit(editShot(doc, sel, fn));
    return (
      <div className="insp">
        <h3>{cur.id} <small>{is2d ? "cena 2D" : "cena 3D"}</small></h3>
        {cur.note && <p className="muted">{cur.note}</p>}
        {field("Duração (s)", <input type="number" step="0.1" min={MIN / fps} value={+(curT.dur / fps).toFixed(2)} disabled={shots.indexOf(curT) >= shots.length - 1}
          onChange={(e) => commit(moveBoundary(doc, shots.indexOf(curT), curT.from + Math.round(+e.target.value * fps)))} />)}
        {!is2d && field("Estilo", <select value={cur.style || ""} onChange={(e) => upd((s) => { e.target.value ? (s.style = e.target.value) : delete s.style; })}>
          <option value="">(do episódio: {doc.episode.style})</option>{styleIds.map((i) => <option key={i}>{i}</option>)}</select>)}
        {(cur.layers || []).map((L: any, li: number) => {
          const set = (k: string, v: any) => upd((s) => { s.layers[li][k] = v; });
          if (L.kind === "text") return <div key={li}>{field("Texto (use *destaque*)", <textarea rows={2} value={L.text || ""} onChange={(e) => set("text", e.target.value)} />)}</div>;
          if (L.kind === "stat") return <div key={li}>{field("Número", <input value={L.value ?? ""} onChange={(e) => set("value", isNaN(+e.target.value) || e.target.value === "" ? e.target.value : +e.target.value)} />)}{field("Rótulo", <input value={L.label || ""} onChange={(e) => set("label", e.target.value)} />)}</div>;
          if (L.kind === "photo" || L.kind === "cutout") return <div key={li}>{field("Imagem", <select value={L.src} onChange={(e) => set("src", e.target.value)}>{assetIds.map((i) => <option key={i}>{i}</option>)}</select>)}</div>;
          return null;
        })}
        {(cur.overlays || []).map((o: any, oi: number) => {
          const set = (k: string, v: any) => upd((s) => { s.overlays[oi][k] = v; });
          if (o.type === "photo") return <div key={oi}>{field("Foto sobreposta", <select value={o.src} onChange={(e) => set("src", e.target.value)}>{assetIds.map((i) => <option key={i}>{i}</option>)}</select>)}</div>;
          if (o.type === "clip") {
            const num = (k: string, label: string, step = 0.1) => field(label, <input type="number" step={step} value={o[k] ?? ""} onChange={(e) => set(k, e.target.value === "" ? undefined : +e.target.value)} />);
            return <div key={oi}>
              {field("Clipe sobreposto", <select value={o.src} onChange={(e) => set("src", e.target.value)}>{!clipIds.includes(o.src) && <option value={o.src}>{o.src}</option>}{clipIds.map((i) => <option key={i}>{i}</option>)}</select>)}
              {num("startAt", "Começa no clipe em (s)")}{num("endAt", "Termina no clipe em (s)")}{num("in", "Entra no shot em (s)")}{num("out", "Sai do shot em (s)")}
              {num("w", "Largura (%)", 1)}{num("x", "Posição X (%)", 1)}{num("y", "Posição Y (%)", 1)}
              <label className="f"><span>Com som</span><input type="checkbox" checked={o.muted === false} onChange={(e) => set("muted", !e.target.checked)} /></label>
            </div>;
          }
          return <div key={oi}>{field(o.type === "stat" ? "Número (overlay)" : "Texto (overlay)", <input value={o.type === "stat" ? o.value ?? "" : o.text ?? o.label ?? ""} onChange={(e) => set(o.type === "stat" ? "value" : o.text !== undefined ? "text" : "label", e.target.value)} />)}</div>;
        })}
      </div>
    );
  };

  return (
    <div className="ed" onPointerMove={onMove} onPointerUp={onUp}>
      <header>
        <strong>{doc.episode.title || SLUG}</strong>
        <span className="muted">{SLUG} · {shots.length} shots · {fmt(total, fps)}</span>
        <span className="grow" />
        <button onClick={undo} disabled={!past.length}>Desfazer</button>
        <button onClick={redo} disabled={!future.length}>Refazer</button>
        <button onClick={() => commit(splitShot(doc, frame))} title="S">Dividir no cursor</button>
        <button onClick={() => sel && commit(removeShot(doc, sel))} disabled={shots.length < 2} title="Delete">Excluir shot</button>
        <button className="pri" onClick={save} disabled={!dirty}>Salvar{dirty ? " •" : ""}</button>
        <button onClick={() => startRender(true)} disabled={!!render?.running}>Renderizar rascunho</button>
        <button onClick={() => startRender(false)} disabled={!!render?.running}>Renderizar final</button>
      </header>
      {stale && <div className="stale">A IA alterou este episódio, mas você tem edições não salvas. <button onClick={() => load(false)}>Recarregar (descarta as minhas)</button> <button onClick={() => { setStale(false); api(`/api/rev/${SLUG}`).then((r) => (revRef.current = r.rev)); }}>Manter as minhas</button></div>}
      <div className="status">{render?.running ? `Renderizando… ${render.line || ""}` : render?.done ? (render.code === 0 ? `Render concluído ✓ ${render.file || ""}` : `Render falhou (código ${render.code}): ${render.line || ""}`) : msg}</div>
      <main>
        <section className="stage">
          <div className="pwrap" style={{ aspectRatio: `${tl.width}/${tl.height}` }}>
            <Player ref={player} component={Episode as any} inputProps={inputProps}
              durationInFrames={total} fps={fps} compositionWidth={tl.width} compositionHeight={tl.height} style={{ width: "100%", height: "100%" }}
              acknowledgeRemotionLicense numberOfSharedAudioTags={4} clickToPlay={false} />
          </div>
          <div className="transport">
            <button onClick={() => player.current?.toggle()}>{playing ? "❚❚" : "▶"}</button>
            <span>{fmt(frame, fps)} / {fmt(total, fps)}</span>
            <span className="grow" />
            <label>Zoom <input type="range" min={0.15} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(+e.target.value)} /></label>
          </div>
        </section>
        <aside>{renderInspector()}
          <div className="insp">
            <h3>Áudio</h3>
            {tl.audio?.music ? field(`Música (${Math.round((tl.audio.musicVolume ?? 0.12) * 100)}%)`, <input type="range" min={0} max={1} step={0.01} value={tl.audio.musicVolume ?? 0.12}
              onChange={(e) => { const n = clone(doc); n.timeline.audio.musicVolume = +e.target.value; commit(n); }} />) : <p className="muted">Sem trilha neste episódio.</p>}
          </div>
        </aside>
      </main>
      <section className="timeline">
        <div className="scroll">
          <div className="inner" style={{ width: W }} onPointerDown={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); seek((e.clientX - r.left - 70) / zoom); }}>
            <div className="ruler">{ticks.map((t) => <span key={t} style={{ left: t * fps * zoom }}>{t}s</span>)}</div>
            <div className="track"><em>Shots</em>
              {shots.map((s, i) => {
                const e = byId[s.id]; const is2d = e?.engine === "explainer" || doc.episode.engine === "explainer";
                const dx = drag?.id === s.id && drag.kind === "move" ? drag.dx : 0;
                const dw = drag?.kind === "edge" && drag.i === i ? drag.dx : 0;
                const dl = drag?.kind === "edge" && drag.i === i - 1 ? drag.dx : 0;
                return (
                  <div key={s.id} className={`shot ${is2d ? "d2" : "d3"} ${sel === s.id ? "on" : ""}`}
                    style={{ left: s.from * zoom + dx + dl, width: Math.max(8, s.dur * zoom + dw - dl), zIndex: dx ? 5 : 1, opacity: dx ? 0.8 : 1 }}
                    onPointerDown={(ev) => startDrag(ev, "move", s, i)} title={e?.note || s.id}>
                    <b>{s.id}</b><span>{(s.dur / fps).toFixed(1)}s</span>
                    {i < shots.length - 1 && <i className="edge" onPointerDown={(ev) => startDrag(ev, "edge", s, i)} />}
                  </div>
                );
              })}
            </div>
            <div className="track"><em>Voz</em><div className="bar voice" style={{ left: 0, width: (fresh.words?.duration ?? total / fps) * fps * zoom }} /></div>
            <div className="track"><em>Legendas</em>
              {(fresh.words?.words || []).map((w: any, i: number) => <span key={i} className="word" style={{ left: w.start * fps * zoom, width: Math.max(2, (w.end - w.start) * fps * zoom - 1) }} title={w.w}>{zoom > 0.6 ? w.w : ""}</span>)}
            </div>
            <div className="track"><em>Música</em>{tl.audio?.music && <div className="bar music" style={{ left: 0, width: total * zoom }} />}</div>
            <div className="playhead" style={{ left: frame * zoom }} />
          </div>
        </div>
        <p className="hint">Arraste um shot para reordenar · arraste a borda direita para ajustar o corte · clique na régua para posicionar o cursor · <kbd>Espaço</kbd> play · <kbd>S</kbd> dividir · <kbd>Del</kbd> excluir · <kbd>Ctrl+Z</kbd> desfazer · <kbd>Ctrl+S</kbd> salvar</p>
      </section>
    </div>
  );
};

/* ---- modo prévia (?mode=preview): só o Player, controlado pelo editor universal por postMessage ----
   {type:"seek",frame} · {type:"cuts",ends:[fim de cada shot]} · o host responde {type:"preview-ready"} e {type:"frame",frame}. O áudio é mudo aqui (o editor toca as 3 faixas). */
const PreviewHost: React.FC = () => {
  const [fresh, setFresh] = useState<any>(null);
  const [doc, setDoc] = useState<Doc | null>(null);
  const player = useRef<PlayerRef>(null);
  useEffect(() => { api(`/api/episode/${SLUG}`).then((j) => { setFresh(j); setDoc({ episode: j.episode, timeline: j.timeline }); }).catch(() => {}); }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const m: any = e.data || {};
      if (m.type === "seek") player.current?.seekTo(Math.max(0, Math.round(m.frame)));
      else if (m.type === "cuts" && Array.isArray(m.ends)) setDoc((d) => {
        if (!d) return d; const n = clone(d), S: Shot[] = n.timeline.shots; let from = 0;
        S.forEach((s, i) => { const end = i === S.length - 1 ? n.timeline.durationInFrames : m.ends[i] + 1; s.from = from; s.dur = Math.max(1, end - from); from = end; });
        return n;
      });
    };
    window.addEventListener("message", on);
    try { window.parent.postMessage({ type: "preview-ready" }, "*"); } catch {}
    return () => window.removeEventListener("message", on);
  }, []);
  useEffect(() => {
    const p = player.current; if (!p) return;
    const onF = (e: any) => { try { window.parent.postMessage({ type: "frame", frame: e.detail.frame }, "*"); } catch {} };
    p.addEventListener("frameupdate", onF); return () => p.removeEventListener("frameupdate", onF);
  }, [fresh]);
  const inputProps = useMemo(() => ({ slug: SLUG, rev: Math.random() }), [doc]);
  if (!doc || !fresh) return <div className="boot">Carregando prévia…</div>;
  inject(SLUG, fresh, doc);
  const tl = doc.timeline;
  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ aspectRatio: `${tl.width}/${tl.height}`, height: "100%", maxWidth: "100%" }}>
        <Player ref={player} component={Episode as any} inputProps={inputProps} durationInFrames={tl.durationInFrames} fps={tl.fps} compositionWidth={tl.width} compositionHeight={tl.height}
          style={{ width: "100%", height: "100%" }} acknowledgeRemotionLicense initiallyMuted controls={false} clickToPlay={false} />
      </div>
    </div>
  );
};

/* ---- modo modelo (?mode=model&kind=characters|scenarios|styles|looks&id=…): janela de prévia do app ----
   Player em loop com a composição Preview (ou LookPreview); o host manda {type:"orbit",yaw,zoom} ao arrastar. Enquadramento como scripts/preview.mjs. */
const ModelHost: React.FC = () => {
  const kind = q.get("kind") || "characters", id = q.get("id") || "";
  const [bible, setBible] = useState<any>(null);
  const [view, setView] = useState({ yaw: 0, zoom: 1 });
  const [err, setErr] = useState("");
  useEffect(() => { api("/api/bible").then((j) => { (data as any).bible = j.bible; (data as any).config = j.config; setBible(j.bible); }).catch((e) => setErr(String(e.message || e))); }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => { const m: any = e.data || {}; if (m.type === "orbit") setView({ yaw: Number(m.yaw) || 0, zoom: Math.max(0.3, Math.min(4, Number(m.zoom) || 1)) }); };
    window.addEventListener("message", on);
    try { window.parent.postMessage({ type: "preview-ready" }, "*"); } catch {}
    return () => window.removeEventListener("message", on);
  }, []);
  const props = useMemo(() => {
    if (!bible) return null;
    const ids = (k: string) => Object.keys(bible[k] || {}), pick = (k: string, pref: string) => (ids(k).includes(pref) ? pref : ids(k)[0]);
    if (kind === "looks") return { look: id };
    const extent = (c: string) => {
      const j = bible.characters?.[c]?.joints || {}, world: any = {};
      const at = (n: string): number[] => (world[n] ??= j[n].parent ? at(j[n].parent).map((v: number, i: number) => v + j[n].pos[i]) : [...j[n].pos]);
      let h = 0, w = 0; for (const n of Object.keys(j)) { const p = at(n); h = Math.max(h, p[1]); w = Math.max(w, Math.abs(p[0]), Math.abs(p[2])); }
      return { h: Math.max(h, 0.3), w: Math.max(w, 0.2) };
    };
    const frame = (c: string) => { const { h, w } = extent(c), size = Math.max(h * 1.15, w * 1.5); return { dist: size * 2.3 + 1, camY: h * 0.6, lookY: h * 0.45 }; };
    const base: any = { scenario: pick("scenarios", "campina-ensolarada"), style: pick("styles", "lowpoly-dia"), chars: [], yaw: 35 };
    if (kind === "characters") Object.assign(base, { chars: [id] }, frame(id));
    else if (kind === "scenarios") Object.assign(base, { scenario: id, dist: 16, camY: 3.2, lookY: 1.6 });
    else { const c = pick("characters", "raposa-guia"); Object.assign(base, { style: id, chars: c ? [c] : [] }, c ? frame(c) : {}); }
    return base;
  }, [bible, kind, id]);
  if (err) return <div className="boot">✗ {err}</div>;
  if (!props) return <div className="boot">Carregando…</div>;
  const look = kind === "looks";
  const inputProps = look ? props : { ...props, camYaw: view.yaw, dist: props.dist / view.zoom };
  return (
    <div style={{ width: "100vw", height: "100vh", background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ aspectRatio: "1080/1920", height: "100%", maxWidth: "100%" }}>
        <Player component={(look ? LookPreview : Preview) as any} inputProps={inputProps} durationInFrames={90} fps={30} compositionWidth={1080} compositionHeight={1920}
          style={{ width: "100%", height: "100%" }} acknowledgeRemotionLicense autoPlay loop initiallyMuted controls={false} clickToPlay={false} />
      </div>
    </div>
  );
};

const MODE = q.get("mode");
createRoot(document.getElementById("root")!).render(MODE === "preview" ? <PreviewHost /> : MODE === "model" ? <ModelHost /> : <App />);
