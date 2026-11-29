// Per-episode edits overlay (web/edits.json), applied on top of story.js without touching it. Pure functions (no three.js): usable in the page and in node.
//   { shots:  { <shotId>: { env, tin, tout, tinF, toutF, tcol, crt:{...}, captions:{...}, cam:{dpos:[x,y,z], dlook:[x,y,z], dfov, roll, shake, dof} } },
//     actors: { <shotId>: { <actorId>: { at, rot, scale, pose, face, hidden, look } } },
//     faces:  { <shotId>: { <actorId>: [ {f0, f1, face} ] } },
//     hud:    { hide: [text...], add: [ {f0, f1, text, x, y, size, color, align, blink, bg} ] },
//     cuts:   { <shotId>: {a, b} }   (cortes feitos no editor: o tempo do shot é reescalado, story.js intacto)
//     crt: {...global}, captions: {...global} }
const add3 = (a, d) => (d ? a.map((v, i) => v + (d[i] || 0)) : a);

export function makeView(S) {
  let E = {}, cache = null;
  const withCut = (sh) => { const c = E.cuts?.[sh.id]; return c ? { ...sh, a: c.a, b: c.b, a0: sh.a, b0: sh.b } : sh; };
  const shots = () => cache || (cache = S.SHOTS.map(withCut).map((sh) => { const o = E.shots?.[sh.id]; return o ? { ...sh, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'cam' && v(o[k]))) , crt: { ...(sh.crt || {}), ...(o.crt || {}) }, captions: { ...(sh.captions || {}), ...(o.captions || {}) } } : sh; }));
  const v = (x) => x !== undefined && x !== null && x !== '';
  const V = {
    get edits() { return E; },
    set(e) { E = e && typeof e === 'object' ? e : {}; cache = null; },
    shots,
    shotAt: (f) => shots().find((s) => f >= s.a && f <= s.b) || shots()[shots().length - 1],
    /** quadro real -> quadro do story.js (reescala linear dentro do shot cortado; identidade nos demais) */
    orig(f) { const sh = V.shotAt(f); if (sh.a0 == null) return f; const k = sh.b > sh.a ? (f - sh.a) / (sh.b - sh.a) : 0; return sh.a0 + k * (sh.b0 - sh.a0); },
    shotIndex: (sh) => shots().findIndex((s) => s.id === sh.id),
    camAt(f) {
      const sh = V.shotAt(f), c = { ...S.camAt(V.orig(f)) }, o = E.shots?.[sh.id]?.cam;
      if (!o) return c;
      if (o.dpos) c.pos = add3(c.pos, o.dpos);
      if (o.dlook) c.look = add3(c.look, o.dlook);
      if (v(o.dfov)) c.fov = (c.fov || 45) + Number(o.dfov);
      if (v(o.roll)) c.roll = (c.roll || 0) + Number(o.roll);
      if (v(o.shake)) c.shake = Number(o.shake);
      if (v(o.dof)) c.dof = Number(o.dof);   // profundidade de campo (0 = tudo nítido)
      return c;
    },
    actorsAt(f) {
      const sh = V.shotAt(f), base = S.actorsAt ? S.actorsAt(V.orig(f)) : [], po = E.actors?.[sh.id], fo = E.faces?.[sh.id];
      if (!po && !fo) return base;
      return base.map((a) => {
        let r = a; const p = po?.[a.id];
        if (p) r = { ...r, ...Object.fromEntries(Object.entries(p).filter(([, x]) => v(x))) };
        const ranges = fo?.[a.id]; if (ranges) for (const g of ranges) if (f >= g.f0 && f <= g.f1 && g.face) r = { ...r, face: g.face };
        return r;
      });
    },
    hudAt(f) {
      let H = S.hudAt ? S.hudAt(V.orig(f)) : []; const h = E.hud;
      if (h?.hide?.length) H = H.filter((it) => !h.hide.includes(it.text));
      if (h?.add?.length) H = [...H, ...h.add.filter((it) => f >= (it.f0 ?? 0) && f <= (it.f1 ?? 1e9))];
      return H;
    },
    fxAt: (f) => (S.fxAt ? S.fxAt(V.orig(f)) : []),
    crt(f, sh, defaults) { return { ...defaults, ...(S.CRT || {}), ...(E.crt || {}), ...(sh.crt || {}), ...(S.crtAt ? S.crtAt(V.orig(f), sh) : {}) }; },
    captions(f, sh) { return { ...(S.CAPTIONS || {}), ...(E.captions || {}), ...(sh.captions || {}), ...(S.capAt ? S.capAt(f, sh) : {}) }; },
  };
  return V;
}
