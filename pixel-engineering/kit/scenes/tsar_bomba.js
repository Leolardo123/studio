// "TSAR BOMBA" — Comédia403. HOOK (Tu-95V em voo, título + NÃO FAÇA ISSO EM CASA) → lançamento (paraquedas) → explosão em câmera lenta
// (bola de fogo, onda de choque, cogumelo) → ESCALA: cubos com volume proporcional ao rendimento (Hiroshima, Nagasaki, Castle Bravo, Tsar Bomba)
// → REAL SPEED com o número final → corte para o quadro inicial (loop). Unidades: 3 u = 1 km (avião a 10,5 km = 31,5 u; explosão a 4 km = 12 u).
(function(){
const BPM=120, BEAT=.5;
const T_REL=7.0, T_CHUTE=8.0, T_FLASH=12.0, T_SCALE=19.0, T_REAL=28.0, END=34.0, TAIL=END-.5, SLOWTAIL=T_FLASH+4.0;
const VX=5, PLY=31.5, BURST_Y=12, REL_X=VX*T_REL, BURST_X=REL_X+4.5;
const C={snow:'#cfd8ec',sea:'#27345e',ice:'#aab6d6',cream:'#ecdfba',metal:'#a3a7c8',metalD:'#7d82a6',red:'#d33',yellow:'#f7c948'};
const plane=(t)=>[VX*t,PLY,0];
// bomb state: attached until T_REL, free fall 1 s with plane momentum, then parachute descent to the burst point
const bombPos=(t)=>{ if(t<T_REL) return [VX*t,PLY-1.5,0]; const d=t-T_REL;
  const fall=Math.min(d,1.0), x=REL_X+VX*fall+Math.max(0,Math.min(1,d-1))*0, y0=PLY-1.5-4.9*fall*fall*.6;
  if(d<=1.0) return [REL_X+VX*d*.9,y0,0];
  const k=Math.min(1,(d-1.0)/(T_FLASH-T_REL-1.0)), a=[REL_X+VX*.9,PLY-1.5-4.9*.6,0], b=[BURST_X,BURST_Y,0];
  return [a[0]+(b[0]-a[0])*(1-Math.pow(1-k,1.0)),a[1]+(b[1]-a[1])*k,0]; };
const YIELD={lb:.015, fm:.021, cb:15, tsar:50};                    // megatons
const cubeSide=y=>10*Math.cbrt(y/50);                                // volume ∝ rendimento: Tsar = 10 u
const SC_X={lb:-2, fm:1.5, cb:16, tsar:40};                          // posição X dos cubos na cena de escala
window.SCENE={
  name:'tsar_bomba', duration:END, fps:30, bpm:BPM, watermark:'@COMEDIA403',
  music:{bpm:BPM,key:45,level:.5,drop:[[T_FLASH-1.0,T_FLASH,.7]],layers:[[0,3],[T_FLASH,0.5],[SLOWTAIL,1],[T_SCALE,2],[T_REAL,3],[END,3]]},
  setup(E){
    Object.assign(E.env,{sky:'#9aa6c8',ground:'#cfd8ec',key:'#fff0e0',keyStrength:.7,light:[.5,-.6,.5],fog:'#8a7aa8',fogNear:140,fogFar:620,bg:'#6a5a90',skyTop:'#2a2650',skyBottom:'#d49a9a',rim:.2});
    Object.assign(E.post,{levels:12,bloom:1.1,bloomTh:.9,outlineMix:.6,vignette:1.0});
    E.camera.far=900;
    const rng=RNG(7);
    const world=E.group({}); E.mesh(Geo.box(1600,.2,1600),{parent:world,pos:[0,-.1,0],color:C.snow});
    E.mesh(Geo.box(1600,.15,700),{parent:world,pos:[0,.02,-520],color:C.sea});
    for(let i=0;i<16;i++){const a=rng()*6.28,r=140+rng()*160,hh=8+rng()*16; E.mesh(Geo.cone(14+rng()*14,hh,4,true),{parent:world,pos:[Math.cos(a)*r+60,hh/2,-Math.abs(Math.sin(a))*r-40],rot:[0,rng()*3,0],color:'#9aa8c8'});}
    const stars=E.addVoxels(260,{self:1,billboard:true}); for(let i=0;i<220;i++){const a=rng()*6.28,el=.3+rng()*1.0,r=700;stars.push([Math.cos(a)*r*Math.cos(el)+50,Math.sin(el)*r,-Math.abs(Math.sin(a))*r*Math.cos(el)-100],.9+rng()*1.1,'#fff6e6',1);}
    // ---- Tu-95V: fuselagem, asas enflechadas, 4 nacelas com hélices contra-rotativas, deriva
    const pl=E.group({pos:[0,PLY,0]});
    E.mesh(Geo.lathe([[0,-4.2],[.35,-3.6],[.62,-2.6],[.72,0],[.62,3],[.35,4.6],[0,5.2]].map(([r,y])=>[r,y]),12,true),{parent:pl,rot:[0,0,Math.PI/2],color:C.metal});
    E.mesh(Geo.box(2.4,.16,8.6),{parent:pl,pos:[.4,0,0],rot:[0,.55,0],color:C.metalD,noOutline:false});
    E.mesh(Geo.box(2.4,.16,8.6),{parent:pl,pos:[.4,0,0],rot:[0,-.55,0],color:C.metalD});
    E.mesh(Geo.box(1.1,.12,3.6),{parent:pl,pos:[4.4,.1,0],rot:[0,.3,0],color:C.metalD}); E.mesh(Geo.box(1.1,.12,3.6),{parent:pl,pos:[4.4,.1,0],rot:[0,-.3,0],color:C.metalD});
    E.mesh(Geo.box(1.2,1.4,.14),{parent:pl,pos:[4.5,.8,0],color:C.red});
    const props=[]; for(const z of [-1.7,-.8,.8,1.7]){ E.mesh(Geo.cylinder(.22,1.6,8),{parent:pl,pos:[-.6,-.05,z*1.0],rot:[0,0,Math.PI/2],color:'#7d82a6'}); const pr=E.mesh(Geo.box(.04,2.2,.16),{parent:pl,pos:[-1.5,-.05,z*1.0],color:'#1b1d33',noOutline:true}); props.push(pr); }
    E.mesh(Geo.box(.9,.6,.5),{parent:pl,pos:[-3.4,.3,0],color:'#8fd0ff',emissive:.3});
    // ---- bomba + paraquedas
    const bomb=E.group({}); E.mesh(Geo.lathe([[0,-1.5],[.5,-1.1],[.8,-.2],[.8,.7],[.5,1.3],[0,1.6]],10,true),{parent:bomb,rot:[0,0,Math.PI/2],color:'#e8e2d0'});
    E.mesh(Geo.cylinder(.2,.1,8),{parent:bomb,pos:[0,.9,0],color:C.red,emissive:.5});
    const chute=E.group({parent:bomb}); E.mesh(Geo.cone(5.2,2.2,12,true),{parent:chute,pos:[0,8.6,0],color:'#f4f0e0'}); E.mesh(Geo.cone(5.2,.6,12,true),{parent:chute,pos:[0,9.9,0],color:C.red});
    const lines=E.addLines({color:'#d8d4c8',alpha:.9}); for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; lines.seg([0,.6,0],[Math.cos(a)*5.0,8.3,Math.sin(a)*5.0]); }
    // ---- explosão: núcleo, anéis, coluna e cap de voxels
    const core=E.mesh(Geo.sphere(1,12,true),{color:'#fff2c0',emissive:1,visible:false,noOutline:true});
    const ringA=E.mesh(Geo.rotate(Geo.torus(1,.04,56,6),[Math.PI/2,0,0]),{color:'#fff4e0',emissive:1,visible:false,noOutline:true});
    const ringG=E.mesh(Geo.rotate(Geo.torus(1,.03,56,6),[0,0,0]),{color:'#8fd0ff',emissive:1,visible:false,noOutline:true});
    const cloud=E.addVoxels(5200,{self:.9,shape:'oct'});
    // ---- cena de escala: cubos e uma régua de chão
    const sc=E.group({pos:[0,-400,0]}); const cubes={};
    for(const k of ['lb','fm','cb','tsar']){ const s=cubeSide(YIELD[k]); cubes[k]=E.mesh(Geo.box(s,s,s),{parent:sc,pos:[SC_X[k],s/2,0],color:{lb:'#ffd23a',fm:'#ff9a2a',cb:'#ff5a3a',tsar:'#fff2c0'}[k],emissive:{lb:.6,fm:.5,cb:.3,tsar:.4}[k]}); }
    E.mesh(Geo.box(200,.2,40),{parent:sc,pos:[20,-.1,0],color:'#2b3260'});
    return {world,pl,props,bomb,chute,lines,core,ringA,ringG,cloud,sc,cubes,did:{}};
  },
  update(E,S,t){
    const tail=t>=TAIL, pt=tail?t-TAIL:t;                               // últimos 0,5 s: corte para o quadro inicial (loop)
    const scale=t>=T_SCALE&&!tail, pre=!scale;
    // relógio simulado: câmera lenta na explosão
    const sim=TL.sim([[0,1],[T_FLASH-.2,1],[T_FLASH-.199,.25],[SLOWTAIL,.25],[SLOWTAIL+.001,1],[END,1]],t), tb=Math.max(0,sim-(TL.sim([[0,1],[T_FLASH-.2,1],[T_FLASH-.199,.25],[SLOWTAIL,.25],[SLOWTAIL+.001,1],[END,1]],T_FLASH)));
    // ---- avião
    S.pl.visible=pre||tail; S.pl.pos=plane(pt); S.pl.rot=[0,0,Math.sin(pt*1.3)*.02];
    S.props.forEach((p,i)=>{ p.rot=[pt*40*(i%2?-1:1),0,0]; });
    // ---- bomba
    const bp=bombPos(pt), released=pt>=T_REL, flashed=!tail&&t>=T_FLASH;
    S.bomb.visible=(pre&&!flashed&&!tail)||tail; S.bomb.pos=bp; S.bomb.scale=[.5,.5,.5]; S.bomb.rot=[0,0,released&&pt>T_CHUTE?0:(released?(pt-T_REL)*.5:0)];
    if(S.bomb.visible&&!released) S.bomb.rot=[0,0,0];
    if(S.bomb.visible&&released&&pt>T_REL+.9) S.bomb.rot=[0,0,Math.PI/2-.0];
    S.chute.visible=pt>=T_CHUTE; const ck=Ease.out(clamp((pt-T_CHUTE)/.7)); S.chute.scale=[2*(.2+.8*ck),2*(.3+.7*ck),2*(.2+.8*ck)];
    S.lines.visible=S.chute.visible&&S.bomb.visible; S.lines.pos=bp; S.lines.scale=[.2+.8*ck,.3+.7*ck,.2+.8*ck];
    if(!tail&&t>=T_REL) E.cue('rel','clank',{gain:.8}); if(!tail&&t>=T_CHUTE) E.cue('chute','whoosh',{gain:.5});
    if(!tail&&t>=T_REL) E.check.joint('bomba solta no gancho do aviao',bombPos(T_REL),[plane(T_REL)[0],plane(T_REL)[1]-1.5,0],.01);
    // ---- explosão
    const on=flashed&&pre?false:false; const bx=BURST_X, by=BURST_Y;
    const ex=!tail&&t>=T_FLASH&&t<T_SCALE;
    S.core.visible=ex&&tb<2.4; S.ringA.visible=ex&&tb<3.2; S.ringG.visible=ex&&tb<2.6;
    if(ex){ const fr=Ease.out(clamp(tb/1.6))*12;                       // bola de fogo ~8 km de largura (r=12 u)
      S.core.pos=[bx,by,0]; const cs=(Ease.outExpo(clamp(tb/.25))*.35+Ease.out(clamp(tb/1.6))*.65)*12*(1-clamp((tb-1.6)/.8)*.6); S.core.scale=[cs,cs,cs];
      const rr=Ease.out(clamp(tb/3.0))*70; S.ringA.pos=[bx,.5,0]; S.ringA.scale=[rr,rr,rr]; const rg=Ease.out(clamp(tb/2.4))*46; S.ringG.pos=[bx,by*.5,0]; S.ringG.scale=[rg,rg,rg];
      E.post.flash=Math.max(E.post.flash,Math.max(0,1-tb/.35)*.55); if(tb<.5) E.shake(.7*(1-tb/.5)); E.cue('boom','boom',{gain:1,dur:2.2});
      E.lights.push({pos:[bx,by,0],color:'#ffe0a0',intensity:4*Math.exp(-tb*.7),radius:160}); }
    // cogumelo: coluna (hastes de voxels) + cap em toro, sobe até 64 km (192 u) ao longo de 7 s simulados
    const cl=S.cloud; cl.clear();
    if(ex||tail===false&&t>=T_FLASH&&t<T_SCALE){ const g=Ease.out(clamp(tb/7.5)), top=by+g*170;
      const nS=1800; for(let i=0;i<nS;i++){ const u=(i+.5)/nS, y=by+u*(top-by), w=hash(i*7.3)*.5+.5, a=hash(i*3.1)*Math.PI, rr=(1.6+9*(1-u)*(1-u))*(.4+.6*w);
        const col=u<.35?'#ff9a2a':u<.7?'#b8483a':'#8a86a6'; cl.push([bx+Math.cos(a*2)*rr,y,Math.sin(a*2)*rr],1.6+w*1.4,col,u<.5?.9:.3); }
      const capR=10+g*48, capY=top; for(let i=0;i<2600;i++){ const a=hash(i*5.7)*Math.PI*2, b2=(hash(i*2.3)*.5+.5)*Math.PI*2, ro=capR*(.55+.45*Math.abs(hash(i*9.1))), rt=capR*.38*(.4+.6*(hash(i*4.4)*.5+.5));
        const px=Math.cos(a)*(ro+Math.cos(b2)*rt*.5), pz=Math.sin(a)*(ro+Math.cos(b2)*rt*.5), py=Math.sin(b2)*rt*.55;
        cl.push([bx+px,capY+py,pz],2.2+(hash(i)*.5+.5)*2,py>0?'#b8a8c8':'#ff7a3a',py>0?.2:.7); }
      for(let i=0;i<500;i++){ const a=hash(i*8.8)*Math.PI*2, rr=Math.min(70,tb*18)*(.3+.7*(hash(i*1.9)*.5+.5)); cl.push([bx+Math.cos(a)*rr,1+hash(i)*2.5,Math.sin(a)*rr],2.4,'#d8d0e8',.15); } }
    // ---- escala
    S.sc.pos=scale?[0,0,0]:[0,-400,0]; S.world.visible=!scale; Object.assign(E.env,scale?{bg:'#0f1634',skyTop:'#0f1634',skyBottom:'#1d2150',fog:'#0f1634',sky:'#2a3070'}:{bg:'#6a5a90',skyTop:'#2a2650',skyBottom:'#d49a9a',fog:'#8a7aa8',sky:'#9aa6c8'});
    // ---- câmera
    let cam; const hookCam=tt=>{ const p=plane(tt); return {pos:V3.add(p,[12,-2,20]),target:V3.add(p,[1,0,0]),fov:42}; };
    const mix=(a,b,kk)=>({pos:V3.lerp(a.pos,b.pos,kk),target:V3.lerp(a.target,b.target,kk),fov:a.fov+(b.fov-a.fov)*kk});
    if(tail||t<T_REL+1.0) cam=hookCam(tail?pt:Math.min(pt,T_REL+1.0));
    else if(t<T_FLASH-.6){ const k=Ease.inOut(clamp((t-(T_REL+1.0))/(T_FLASH-.6-T_REL-1.0))); cam=mix(hookCam(T_REL+1.0),{pos:[BURST_X-50,16,95],target:[BURST_X+8,16,0],fov:50},k); }
    else if(t<T_SCALE){ const k=clamp((t-(T_FLASH-.6))/(T_SCALE-T_FLASH+.6)); cam=mix({pos:[BURST_X-50,16,95],target:[BURST_X+8,16,0],fov:50},{pos:[BURST_X-80,70,210],target:[BURST_X,80,0],fov:52},Ease.inOut(k)); }
    else { const k=Ease.inOut(clamp((t-T_SCALE)/(T_REAL-T_SCALE)));
      const c0={pos:[0,2.2,9],target:[-.5,.5,0],fov:36}, c1={pos:[14,5,22],target:[9,3,0],fov:44}, c2={pos:[58,34,92],target:[24,5,0],fov:46};
      cam=k<.5?mix(c0,c1,Ease.inOut(k*2)):mix(c1,c2,Ease.inOut((k-.5)*2));
      if(t>=T_REAL){ const k2=Ease.inOut(clamp((t-T_REAL)/(TAIL-T_REAL))); cam=mix(c2,{pos:[70,44,110],target:[26,6,0],fov:50},k2); } }
    Object.assign(E.camera,{pos:V3.add(cam.pos,[Math.sin(t*.8)*.12,Math.sin(t*.6)*.1,0]),target:cam.target,fov:cam.fov});
  },
  hud(E){ const w=HUD_COL, H=[];
    const lx=k=>[SC_X[k],cubeSide(YIELD[k])+.6,0];
    H.push({type:'speed',t:0,d:T_FLASH-.2,mode:'real',sfx:false},{type:'speed',t:T_FLASH-.2,d:SLOWTAIL-T_FLASH+.2,mode:'slow',text:'SLOW-MO 1/4'},{type:'speed',t:SLOWTAIL,d:TAIL-SLOWTAIL,mode:'real',sfx:false});
    H.push({type:'title',t:.1,d:3.4,y:24,lines:[{text:'JA PENSOU EM',color:w.white},{text:'LANCAR UMA BOMBA',color:w.yellow},{text:'ATOMICA?',color:w.yellow}],sub:'TSAR BOMBA, 1961'});
    H.push({type:'title',t:3.5,d:2.4,y:24,lines:[{text:'NAO FACA',color:w.yellow},{text:'ISSO EM CASA',color:w.white}]});
    H.push({type:'chapter',t:6.0,d:T_FLASH-6.0,n:1,text:'O LANCAMENTO'},{type:'caption',t:6.1,d:1.8,y:52,lines:['TU-95V A 10,5 KM','DE ALTURA']});
    H.push({type:'caption',t:T_CHUTE+.1,d:T_FLASH-T_CHUTE-.2,y:52,lines:['PARAQUEDAS: DA TEMPO','DO AVIAO FUGIR']});
    H.push({type:'label',t:T_CHUTE+.5,d:T_FLASH-T_CHUTE-.6,text:'27 TONELADAS',color:w.cyan,at:(t)=>bombPos(t),offset:[14,16]});
    H.push({type:'chapter',t:T_FLASH,d:T_SCALE-T_FLASH,n:2,text:'A EXPLOSAO'},{type:'bigword',t:T_FLASH,d:.7,text:'BOOM!',y:300,color:w.yellow});
    H.push({type:'caption',t:T_FLASH+.5,d:3.0,y:52,lines:['50 MEGATONS: A MAIOR','JA DETONADA']});
    H.push({type:'label',t:T_FLASH+1.2,d:3.2,text:'BOLA DE FOGO 8 KM',color:w.orange,at:[BURST_X,BURST_Y+12,0],offset:[16,-8]});
    H.push({type:'caption',t:T_FLASH+4.2,d:T_SCALE-T_FLASH-4.4,y:52,lines:['NUVEM DE 64 KM:','7 VEZES O EVEREST']});
    H.push({type:'label',t:T_FLASH+5,d:T_SCALE-T_FLASH-5.2,text:'64 KM',color:w.pink,at:(t)=>[BURST_X,BURST_Y+Ease.out(clamp((t-T_FLASH)/7.5))*170,0],offset:[14,0]});
    H.push({type:'chapter',t:T_SCALE,d:T_REAL-T_SCALE,n:3,text:'ESCALA'},{type:'caption',t:T_SCALE+.1,d:3.4,y:52,lines:['CADA CUBO TEM VOLUME','PROPORCIONAL A ENERGIA']});
    H.push({type:'label',t:T_SCALE+.5,d:T_REAL-T_SCALE-.6,text:'HIROSHIMA 15 KT',color:w.yellow,at:lx('lb'),offset:[-10,-14]});
    H.push({type:'label',t:T_SCALE+1.0,d:T_REAL-T_SCALE-1.1,text:'NAGASAKI 21 KT',color:w.orange,at:lx('fm'),offset:[12,-30]});
    H.push({type:'caption',t:T_SCALE+4.2,d:3.6,y:52,lines:['A MAIOR BOMBA DOS EUA:','CASTLE BRAVO, 15 MT']});
    H.push({type:'label',t:T_SCALE+5.0,d:T_REAL-T_SCALE-5.1,text:'CASTLE BRAVO 15 MT',color:w.red,at:lx('cb'),offset:[0,-46]});
    H.push({type:'caption',t:T_SCALE+8.2,d:T_REAL-T_SCALE-8.4,y:52,lines:['TSAR BOMBA: 50 MT,','O TAMANHO DE TUDO ISSO']});
    H.push({type:'label',t:T_SCALE+8.5,d:T_REAL-T_SCALE-8.6,text:'TSAR BOMBA 50 MT',color:w.white,at:lx('tsar'),offset:[0,-62]});
    H.push({type:'counter',t:T_REAL,d:TAIL-T_REAL,y:52,border:'#8a4a3a',title:'TSAR BOMBA =',value:'3.333X',sub:'A BOMBA DE HIROSHIMA'});
    H.push({type:'caption',t:T_REAL+.3,d:TAIL-T_REAL-.5,y:150,lines:['NAO FACA ISSO','EM CASA!']});
    return H; },
};
})();
