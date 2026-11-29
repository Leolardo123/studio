// HUD layer: 270x480 pixel canvas, upscaled x4 (nearest) to 1080x1920.
// Every element type mirrors one seen in the reference shorts. Each event auto-registers its sound cue.
'use strict';
const HUD_COL = {
  white:'#f4f1ea', yellow:'#f7c948', orange:'#f29a38', cyan:'#7cc0e8', blue:'#5aa0ff', red:'#ff5a4a', pink:'#ff7ad9',
  green:'#78e07e', purple:'#b997ff', dim:'#8d93b8', box:'#0b0d1d', boxBorder:'#e9e6f2', shadow:'#05060f',
};
class HUD {
  constructor(canvas, W=270, H=480){ this.W=W; this.H=H; canvas.width=W; canvas.height=H; this.ctx=canvas.getContext('2d'); this.ctx.imageSmoothingEnabled=false; this.events=[]; this.watermark=null; }
  set(events){ this.events=events.map(e=>({...e})); }
  // static cue extraction (called once): typewriter ticks, pops, whooshes...
  cues(){ const out=[]; for(const e of this.events){ const t=e.t;
      if(e.type==='caption'){ out.push({t, name:'pop', gain:.5}); const txt=(e.lines||[]).join(''); const cps=e.cps||32; const n=txt.replace(/ /g,'').length;
        for(let i=0;i<n;i+=2) out.push({t:t+0.08+i/cps, name:'tick', gain:.22}); }
      else if(e.type==='title'){ out.push({t, name:'title', gain:.8}); }
      else if(e.type==='chapter'){ out.push({t, name:'chapter', gain:.7}); }
      else if(e.type==='badge'){ out.push({t, name:'speedup', gain:.7}); }
      else if(e.type==='label'){ out.push({t, name:'pop', gain:.35}); }
      else if(e.type==='speed' && e.mode==='slowing'){ out.push({t, name:'tapestop', gain:.9, dur:e.d||1}); }
      else if(e.type==='speed' && e.mode==='real' && e.sfx!==false){ out.push({t, name:'tapestart', gain:.6}); }
      else if(e.type==='flash'){ out.push({t, name:e.sfx||'boom', gain:1}); }
      if(e.sfx && e.type!=='flash') out.push({t, name:e.sfx, gain:e.gain||.8}); }
    return out; }
  box(x,y,w,h,border=HUD_COL.boxBorder,fill=HUD_COL.box,alpha=.93){ const c=this.ctx; if(this._occ&&!this._noOcc)this._occ.push([x-2,y-2,w+4,h+4]); c.globalAlpha=alpha; c.fillStyle=fill; c.fillRect(x,y,w,h); c.globalAlpha=1;
    c.fillStyle=HUD_COL.shadow; c.fillRect(x-1,y-1,w+2,1); c.fillRect(x-1,y+h,w+2,1); c.fillRect(x-1,y-1,1,h+2); c.fillRect(x+w,y-1,1,h+2);
    c.fillStyle=border; c.fillRect(x,y,w,1); c.fillRect(x,y+h-1,w,1); c.fillRect(x,y,1,h); c.fillRect(x+w-1,y,1,h); }
  cornerBox(x,y,w,h,border='#5b8f6a',fill=HUD_COL.box){ const c=this.ctx; c.globalAlpha=.88; c.fillStyle=fill; c.fillRect(x,y,w,h); c.globalAlpha=1; c.fillStyle=border;
    c.fillRect(x,y,w,1); c.fillRect(x,y+h-1,w,1); c.fillRect(x,y,1,h); c.fillRect(x+w-1,y,1,h); c.fillStyle=HUD_COL.white;
    for(const [a,b] of [[x+2,y+2],[x+w-5,y+2],[x+2,y+h-3],[x+w-5,y+h-3]]) c.fillRect(a,b,3,1); }
  text(s,x,y,col,scale=1){ return PixelFont.draw(this.ctx,s,x,y,col,scale); }
  textC(s,cx,y,col,scale=1){ const w=PixelFont.measure(s)*scale; return PixelFont.draw(this.ctx,s,Math.round(cx-w/2),y,col,scale); }
  line(x0,y0,x1,y1,col){ const c=this.ctx; c.fillStyle=col; x0|=0;y0|=0;x1|=0;y1|=0; let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,err=dx+dy;
    for(let i=0;i<2000;i++){ c.fillRect(x0,y0,1,1); if(x0===x1&&y0===y1)break; const e2=2*err; if(e2>=dy){err+=dy;x0+=sx;} if(e2<=dx){err+=dx;y0+=sy;} } }
  draw(t, E){ const c=this.ctx; c.clearRect(0,0,this.W,this.H); this._occ=[];
    for(const e of this.events){ if(t<e.t || t>=e.t+(e.d??1e9)) continue; const lt=t-e.t; const fn=this['_'+e.type]; if(fn) fn.call(this,e,lt,t,E); }
    if(this.watermark){ c.globalAlpha=.45; PixelFont.draw(c,this.watermark,6,340,'#c9cbe0',1,{bold:false}); c.globalAlpha=1; }
  }
  // ---- element renderers ----
  _title(e,lt){ const sc=e.scale||2, lines=e.lines; const lh=(PixelFont.CH_H+5)*sc; const y0=e.y??18; const pop=Math.min(1,lt/0.12);
    const ws=lines.map(l=>PixelFont.measure(l.text||l)*sc); const W=Math.max(...ws)+12;
    if(e.box!==false){ const h=lines.length*lh+8; this.box(Math.round(135-W/2),y0-6,W,Math.round(h*pop),HUD_COL.boxBorder,'#05060d',.96); }
    if(pop<1) return; lines.forEach((l,i)=>{ const s=l.text||l, col=l.color||(i%2? HUD_COL.yellow: HUD_COL.white); const w=PixelFont.measure(s)*sc;
      if(e.box===false) PixelFont.drawOutlined(this.ctx,s,Math.round(135-w/2),y0+i*lh,col,HUD_COL.shadow,sc); else this.text(s,Math.round(135-w/2),y0+i*lh,col,sc); });
    if(e.sub){ const w=PixelFont.measure(e.sub)+8, y=y0+lines.length*lh+6; this.box(Math.round(135-w/2),y,w,11,HUD_COL.yellow,'#05060d'); this.textC(e.sub,135,y+2,HUD_COL.yellow); } }
  _caption(e,lt){ const lines=e.lines, cols=e.colors||[HUD_COL.white,HUD_COL.yellow]; const cps=e.cps||32; const y=e.y??72;
    const W=Math.max(...lines.map(l=>PixelFont.measure(l)))+12, H=lines.length*11+5; const x=Math.round(135-W/2);
    const open=Math.min(1,lt/0.07); this.box(x,y,W,Math.max(2,Math.round(H*open)), e.border||HUD_COL.boxBorder);
    if(open<1) return; let n=Math.floor(Math.max(0,lt-0.08)*cps);
    lines.forEach((l,i)=>{ const vis=l.slice(0,Math.max(0,n)); n-=l.length; const w=PixelFont.measure(l); this.text(vis,Math.round(135-w/2),y+4+i*11,cols[i%cols.length]); }); }
  _speed(e,lt){ const map={slow:['‖',HUD_COL.cyan],slowing:['‖',HUD_COL.cyan],real:['▶',HUD_COL.orange],play:['▶',HUD_COL.orange]};
    const [ic,col]=map[e.mode]||['▶',HUD_COL.white]; const txt=e.text||({slow:'SLOW-MO',slowing:'SLOWING...',real:'REAL SPEED',play:'PLAY'})[e.mode];
    const w=PixelFont.measure(ic+txt)+8; this.box(4,4,Math.max(w,e.minW||0),13,HUD_COL.boxBorder,'#05060d'); this.text(ic+txt,8,7,col); }
  _chapter(e,lt){ const slide=Math.min(1,lt/0.15), x=Math.round(-120+124*Ease.out(slide)); const y=e.y??428; const w=PixelFont.measure(e.text)+30;
    this.box(x,y,w,16,HUD_COL.boxBorder,'#05060d'); this.text(String(e.n),x+5,y+4,HUD_COL.yellow,1); this.text(e.text,x+18,y+5,HUD_COL.white); }
  _badge(e,lt){ const s=lt<0.1?3:2; const blink=Math.floor(lt*8)%2===0||lt<0.4; if(!blink)return; const w=PixelFont.measure(e.text)*s; PixelFont.drawOutlined(this.ctx,e.text,(e.x??262)-w,e.y??6,e.color||HUD_COL.yellow,HUD_COL.shadow,s); }
  _label(e,lt,t,E){ const s=e.text; const w=PixelFont.measure(s)+6; let ax,ay,vis=true;
    if(e.at){ const p=typeof e.at==='function'? e.at(t,E): e.at; const pr=E.project(p); ax=pr.x; ay=pr.y; vis=pr.visible; } else { ax=e.x; ay=e.y; }
    if(!vis) return; const off=e.offset||[0,-20]; const bx=Math.round(Math.max(3,Math.min(this.W-w-3,ax+off[0]-(off[0]<0?w:0)))), by=Math.round(Math.max(20,Math.min(this.H-14,ay+off[1])));
    let byy=by; const hit=()=>this._occ.some(([ox,oy,ow,oh])=>bx<ox+ow&&bx+w>ox&&byy<oy+oh&&byy+11>oy); const dir=off[1]<=0?-1:1;
    for(let i=0;i<40&&hit();i++){ byy+=dir*3; if(byy<18||byy>this.H-14){ byy=by; for(let j=0;j<60&&hit();j++)byy-=dir*3; break; } }
    const col=e.color||HUD_COL.white; if(e.at && e.leader!==false){ this.line(ax,ay,Math.abs(ax-bx)<Math.abs(ax-bx-w)?bx:bx+w,byy+5,col); this.ctx.fillStyle=col; this.ctx.fillRect(Math.round(ax)-1,Math.round(ay)-1,3,3); }
    this.box(bx,byy,w,11,e.border||col,'#05060d'); this.text(s,bx+3,byy+2,col); }
  _counter(e,lt,t,E){ const v=typeof e.value==='function'? e.value(t,E): e.value; const y=e.y??92; const big=String(v); const sc=e.scale||3; const title=typeof e.title==='function'? e.title(t,E): (e.title||'');
    const W=Math.max(PixelFont.measure(big)*sc, PixelFont.measure(title))+24; const x=Math.round(135-W/2), H=sc*7+30;
    this.cornerBox(x,y,W,H,e.border||'#5b8f6a'); this.textC(title,135,y+5,HUD_COL.white); this.textC(big,135,y+15,e.color||HUD_COL.white,sc); if(e.sub){ this.ctx.globalAlpha=.75; this.textC(e.sub,135,y+H-9,HUD_COL.dim); this.ctx.globalAlpha=1; } }
  _panel(e,lt){ const lines=e.lines, cols=e.colors||[HUD_COL.yellow,HUD_COL.white]; const y=e.y??40; const W=Math.max(...lines.map(l=>PixelFont.measure(l)))+20, H=lines.length*12+8;
    this.cornerBox(Math.round(135-W/2),y,W,H,e.border||'#5b8f6a'); lines.forEach((l,i)=>this.textC(l,135,y+5+i*12,cols[i%cols.length])); }
  _gauge(e,lt,t,E){ const c=this.ctx, cx=e.x??236, cy=e.y??446, r=e.r??27; const v=typeof e.value==='function'? e.value(t,E): e.value; const max=e.max||9000;
    c.fillStyle='#0a0b16'; c.beginPath(); c.arc(cx,cy,r,0,7); c.fill(); c.fillStyle=HUD_COL.boxBorder;
    for(let a=0;a<360;a+=1){ const rr=a*Math.PI/180; c.fillRect(Math.round(cx+Math.cos(rr)*r),Math.round(cy+Math.sin(rr)*r),1,1); }
    const a0=Math.PI*0.75, a1=Math.PI*2.25; for(let i=0;i<=8;i++){ const a=a0+(a1-a0)*i/8; this.line(cx+Math.cos(a)*(r-3),cy+Math.sin(a)*(r-3),cx+Math.cos(a)*(r-6),cy+Math.sin(a)*(r-6),HUD_COL.boxBorder); }
    for(let a=a0+(a1-a0)*.82;a<a1;a+=.03){ c.fillStyle=HUD_COL.red; c.fillRect(Math.round(cx+Math.cos(a)*(r-3)),Math.round(cy+Math.sin(a)*(r-3)),2,2); }
    const k=Math.min(1,Math.max(0,v/max)), an=a0+(a1-a0)*k; this.line(cx,cy,cx+Math.cos(an)*(r-5),cy+Math.sin(an)*(r-5),HUD_COL.yellow); c.fillStyle=HUD_COL.white; c.fillRect(cx-1,cy-1,3,3);
    const s=String(Math.round(v/(e.round||25))*(e.round||25)); this.textC(s,cx,cy+7,k>.82?HUD_COL.red:HUD_COL.yellow); this.textC(e.label||'RPM',cx,cy+16,HUD_COL.dim); }
  _arrow(e,lt){ const [x0,y0]=e.from,[x1,y1]=e.to; const k=Math.min(1,lt/0.2); const xe=x0+(x1-x0)*k, ye=y0+(y1-y0)*k; const col=e.color||HUD_COL.yellow;
    for(let o=-1;o<=1;o++) this.line(x0+o,y0,xe+o,ye,col); const a=Math.atan2(ye-y0,xe-x0); for(let i=0;i<6;i++){ const s=6-i; this.line(xe-Math.cos(a)*i-Math.sin(a)*s,ye-Math.sin(a)*i+Math.cos(a)*s,xe-Math.cos(a)*i+Math.sin(a)*s,ye-Math.sin(a)*i-Math.cos(a)*s,col);} }
  _flash(e,lt){ /* handled in engine post (full-res white) — kept here for cue extraction */ }
  _bigword(e,lt){ const sc=e.scale||2; const pop=lt<0.08?sc+1:sc; const w=PixelFont.measure(e.text)*pop; PixelFont.drawOutlined(this.ctx,e.text,Math.round((e.x??135)-w/2),e.y??200,e.color||HUD_COL.yellow,HUD_COL.shadow,pop); }
  _custom(e,lt,t,E){ e.draw(this,lt,t,E); }
}
if(typeof window!=='undefined') Object.assign(window,{HUD,HUD_COL});
