// Example scene: "HOW DO YOU HIT A ROCKET WITH A ROCKET?" — dusk city, ballistic rocket, predicted dotted path,
// interceptor, glowing ring explosion, wireframe dome. Pattern: HOOK = climax first (real speed) → hard cut + SLOW-MO
// replay from launch → numbered chapters (DETECT / PREDICT / INTERCEPT) → REAL SPEED reveal (dome) → ends on the hook look.
(function(){
const BPM=120, BEAT=.5;
const HOOK_BOOM=1.0, CUT=3.0, LAUNCH=8.5, BOOM=10.5, REAL=12.5, END=16.0, TAIL=END-1.4, SLOW=.3;
const L=[-46,0,-34], I=[1,0,2], H=22;                 // rocket launch → impact (city)
const B=[9,0,7], S_INT=.78;                           // interceptor battery, intercept parameter
const rp=s=>V3.add(V3.lerp(L,I,s),[0,H*4*s*(1-s),0]);
const AIM=rp(S_INT);
const ip=k=>{const p=V3.lerp(B,AIM,k);p[1]+=Math.sin(k*Math.PI)*3;return p;};   // interceptor path: ends exactly on the predicted point
const C={sky1:'#2a2140',sky0:'#7a5a78',mount:'#3a3058',ground:'#18201f',bld:'#262a44',warm:'#ffd27a',cool:'#8fc8ff',red:'#ff5a3a',green:'#6fe08a',white:'#fff8e8'};
window.SCENE={
  name:'intercept', duration:END, fps:30, bpm:BPM, watermark:'@SEUCANAL',
  music:{bpm:BPM,key:50,level:.5,drop:[[CUT-.6,CUT,.55]],layers:[[0,3],[CUT,1],[LAUNCH,2],[BOOM,0.5],[REAL-.01,.5],[REAL,3],[END,3]]},
  setup(E){
    Object.assign(E.env,{sky:'#9a86b0',ground:'#1b1a2a',key:'#ffd8c0',keyStrength:.55,light:[.5,-.5,.6],fog:'#4a3a5e',fogNear:25,fogFar:130,bg:'#3b2e52',skyTop:'#251c3c',skyBottom:'#6e5170',rim:.15});
    Object.assign(E.post,{levels:12,bloom:1.15,bloomTh:.9,outlineMix:.6,vignette:1.1});
    E.mesh(Geo.box(400,.2,400),{pos:[0,-.1,0],color:C.ground});
    const rng=RNG(11);
    for(let i=0;i<14;i++){const a=-Math.PI*.15-i/13*Math.PI*.9, r=150+rng()*25;const hh=18+rng()*16;E.mesh(Geo.cone(16+rng()*12,hh,4,true),{pos:[Math.cos(a)*r,hh/2-1,Math.sin(a)*r],rot:[0,rng()*3,0],color:C.mount});}
    // city: blocks + lit windows (instanced voxels)
    const win=E.addVoxels(2600,{self:1}); const city=[];
    for(let gx=-9;gx<=9;gx++)for(let gz=-9;gz<=9;gz++){ if(rng()<.35)continue; const h=.6+Math.pow(rng(),2.5)*5, w=.7+rng()*.5; const p=[I[0]+gx*1.6+rng()*.3,h/2,I[2]+gz*1.6+rng()*.3];
      E.mesh(Geo.box(w,h,w),{pos:p,color:C.bld}); city.push([p,w,h]); }
    for(const [p,w,h] of city) for(let y=.35;y<h-.2;y+=.42) for(const [dx,dz] of [[w/2+.01,0],[0,w/2+.01],[-w/2-.01,0],[0,-w/2-.01]]) if(rng()<.55)
      win.push([p[0]+dx+(dz?(rng()-.5)*w*.6:0),y,p[2]+dz+(dx?(rng()-.5)*w*.6:0)],.13,rng()<.8?C.warm:C.cool,1);
    // street lights / stars
    const stars=E.addVoxels(300,{self:1,billboard:true}); for(let i=0;i<260;i++){const a=rng()*6.28,el=.25+rng()*1.1,r=170;stars.push([Math.cos(a)*r*Math.cos(el),Math.sin(el)*r,Math.sin(a)*r*Math.cos(el)],.35+rng()*.4,'#fff6e6',1);}
    // launcher battery
    const bat=E.group({pos:B}); E.mesh(Geo.box(1.6,.6,1),{parent:bat,pos:[0,.3,0],color:'#3d4466'}); E.mesh(Geo.box(1.4,.5,.9),{parent:bat,pos:[0,1,0],rot:[0,0,.7],color:'#5a6390'});
    const radar=E.group({pos:[B[0]-4,0,B[2]+1]}); E.mesh(Geo.box(1,.8,1),{parent:radar,pos:[0,.4,0],color:'#3d4466'}); const dish=E.mesh(Geo.box(1.6,1.2,.15),{parent:radar,pos:[0,1.4,0],rot:[-.3,0,0],color:'#6fe08a',emissive:.35});
    // rocket + interceptor + FX holders
    const rocket=E.group({}); E.mesh(Geo.cylinder(.18,1.4,8),{parent:rocket,color:'#c9c4d8'}); E.mesh(Geo.cone(.18,.5,8),{parent:rocket,pos:[0,.95,0],color:C.red,emissive:.4});
    const inter=E.group({}); E.mesh(Geo.cylinder(.13,1.1,8),{parent:inter,color:'#f4f4ff',emissive:.5});
    const trails=E.addVoxels(1400,{self:1}); const dots=E.addVoxels(500,{self:1}); const fx=E.addVoxels(900,{self:1});
    const ringA=E.mesh(Geo.rotate(Geo.torus(1,.07,48,6),[Math.PI/2,0,0]),{billboard:true,color:'#fff4e0',emissive:1,visible:false,noOutline:true});
    const ringB=E.mesh(Geo.rotate(Geo.torus(1,.05,40,6),[Math.PI/2,0,0]),{billboard:true,color:'#8fd0ff',emissive:1,visible:false,noOutline:true});
    const core=E.mesh(Geo.sphere(1,10,true),{color:'#ffe2a0',emissive:1,visible:false,noOutline:true});
    const dome=E.addLines({color:'#7fc4ff',emissive:.8,alpha:.85});
    const R=17, la=8, lo=24, pt=(i,j)=>{const t=i/la*Math.PI/2,p=j/lo*Math.PI*2;return[I[0]+Math.cos(t)*Math.cos(p)*R,Math.sin(t)*R,I[2]+Math.cos(t)*Math.sin(p)*R];};
    for(let i=0;i<la;i++)for(let j=0;j<lo;j++){dome.seg(pt(i,j),pt(i,j+1));dome.seg(pt(i,j),pt(i+1,j));dome.seg(pt(i,j),pt(i+1,j+1));}
    const sim=new Sim(5); sim.ground=0; sim.rest=.3;
    return {rocket,inter,trails,dots,fx,ringA,ringB,core,dome,dish,sim,did:{}};
  },
  update(E,S,t){
    // ---- three shots share one physical model: HOOK (climax, real speed) | STORY (slow-mo from launch) | TAIL (next salvo → loop)
    const hook=t<CUT, tail=t>=TAIL; let s,k,tb;
    if(hook||tail){ const tt=tail?t-END:t; s=S_INT+(tt-HOOK_BOOM)*.06; k=(tt-HOOK_BOOM+1.9)/1.9; tb=tt-HOOK_BOOM; }
    else { s=.12+(Math.min(t,BOOM)-CUT)/(BOOM-CUT)*(S_INT-.12); k=(t-LAUNCH)/(BOOM-LAUNCH); tb=t<REAL?(t-BOOM)*SLOW:(REAL-BOOM)*SLOW+(t-REAL); }   // tb in *simulated* seconds
    const exploded=tb>=0, ke=Ease.in(clamp(k))*.9+clamp(k)*.1;
    const rpos=rp(Math.min(s,S_INT)), rdir=V3.norm(V3.sub(rp(Math.min(s,S_INT)+.002),rpos)), ipos=ip(ke);
    const aimRot=d=>[Math.acos(clamp(d[1],-1,1)),Math.atan2(d[0],d[2]),0];
    S.rocket.visible=!exploded; if(!exploded){ S.rocket.pos=rpos; S.rocket.rot=aimRot(rdir); }
    S.inter.visible=k>0&&!exploded; if(S.inter.visible){ S.inter.pos=ipos; S.inter.rot=aimRot(V3.norm(V3.sub(ip(Math.min(1,ke+.01)),ip(Math.max(0,ke-.01))))); }
    // ---- stateful debris sim (gravity, drag, ground collision). Clock is slowed with the picture so slow-mo debris falls slowly.
    const clock=t<CUT?t:CUT+(Math.min(t,REAL)-CUT)*SLOW+Math.max(0,t-REAL);
    if(!hook&&!S.cutDone){ S.sim.p.length=0; S.cutDone=true; }                       // hard cut = new shot
    const key=hook?'hook':tail?'tail':'story';
    if(exploded&&!S.did[key]){ S.did[key]=true;
      E.check.joint('interceptor bursts beside the rocket ('+key+')',rpos,ipos,.8);  // proximity fuse: must be within 0.8 u
      S.sim.burst(AIM,230,17,{life:1.5,size:.22,ramp:['#fff6e0','#ffd27a','#ff9a3a','#ff5a2a'],grav:.5,drag:1.3});            // sparks
      S.sim.burst(AIM,46,7,{life:11,size:.3,ramp:['#ffb060','#9a8f9c','#5e586c','#5e586c','#5e586c'],em:.7,grav:1,drag:.12,bias:V3.mul(rdir,9)});  // wreckage keeps the rocket's momentum
      S.sim.burst(AIM,80,2.6,{life:3.8,size:.75,ramp:['#7a6680','#544a62','#3c354c'],em:0,grav:-.06,drag:1.6}); }             // smoke puff
    S.sim.step(clock); const fx=S.fx; fx.clear(); S.sim.draw(fx);
    let under=-1; for(const q of S.sim.p) under=Math.max(under,-q.x[1]); E.check.contain('debris never sinks below the ground',under);
    for(const q of S.sim.p) if(q.bounced&&!q.cued){ q.cued=true; if(q.size>.2&&!hook) E.cue('thud'+(S.thuds=(S.thuds||0)+1),'hit',{gain:.18}); }
    // ---- trails (fade out after the burst)
    const fade=exploded?clamp(1-tb/.5):1, tr=S.trails; tr.clear(); const s0=(hook||tail)?Math.max(0,s-.25):.02;
    for(let u=s0;u<Math.min(s,S_INT);u+=.0025){ const age=(Math.min(s,S_INT)-u)/.25; if(age>1||(hash(u*5e3|0)*.5+.5)>fade)continue;
      tr.push(V3.add(rp(u),[hash(u*1e4|0)*.2,hash(u*7e3|0)*.2,0]),.28*(1-age)+.06,age<.15?'#ffd080':age<.5?'#ff6a3a':'#7a4a5a',age<.5?1:.2); }
    if(k>0&&fade>0) for(let u=0;u<ke;u+=.008){ const age=(ke-u)/Math.max(ke,.01); if(hash(u*9e3|0)*.5+.5<fade) tr.push(ip(u),.22*(1-age*.6)*fade,age<.3?'#ffffff':'#9fd4ff',age<.6?1:.4); }
    // ---- predicted path (green, grows during PREDICT), intercept line (blue), threatened area (red ring)
    const dt=S.dots; dt.clear(); const story=!hook&&!tail, grow=story?clamp((t-5.6)/1.6):0; if(story&&!exploded) for(let u=s;u<s+(1-s)*grow;u+=.012) dt.push(rp(u),.16,C.green,1);
    if(story&&t>7.4&&!exploded){ for(let u=ke;u<1;u+=.03) dt.push(ip(u),.13,'#7fc4ff',1); for(let a=0;a<6.28;a+=.35) dt.push(V3.add(I,[Math.cos(a)*2,.2,Math.sin(a)*2]),.25,C.red,1); }
    // ---- burst: tiny hot core → cream ring + blue inner ring (sim time) + light on the city
    const on=exploded&&tb<1.4; S.core.visible=on&&tb<.55; S.ringA.visible=on&&tb<1.2; S.ringB.visible=on&&tb<1.0;
    if(on){ S.core.pos=AIM; const cs=Ease.outExpo(clamp(tb/.12))*1.3*(1-clamp((tb-.15)/.4)); S.core.scale=[cs,cs,cs];
      const ra=Ease.out(clamp(tb/1.0))*9, rb=Ease.out(clamp(tb/.8))*5.5; S.ringA.pos=AIM; S.ringA.scale=[ra,ra,ra*3]; S.ringB.pos=AIM; S.ringB.scale=[rb,rb,rb*3];
      E.post.flash=Math.max(E.post.flash,Math.max(0,1-tb/.2)*.35); if(tb<.3) E.shake(.5*(1-tb/.3)); if(!tail) E.cue('boom'+key,'boom',{gain:1}); }
    if(exploded) E.lights.push({pos:AIM,color:'#ffd9a0',intensity:3.2*Math.exp(-tb*2.2),radius:70});
    if(k>0&&k<.2){ E.lights.push({pos:V3.add(B,[0,1.5,0]),color:'#fff0d0',intensity:2.5*(1-k/.2),radius:14}); }
    if(story&&k>0) E.cue('launch','launch',{gain:.8});
    S.dish.rot=[-.3,t*1.5,0];
    S.dome.visible=t>REAL-.2&&t<END-.05; S.dome.alpha=clamp((t-(REAL-.2))/.8)*.9*clamp((END-.3-t)/.7);
    if(story&&t<LAUNCH){ const b=Math.floor(t/BEAT); if(t>CUT+.2) E.cue('beep'+b,'beep',{gain:.35,freq:b%2?1320:990}); }
    // ---- cameras: hook (city POV up at the burst) | tracking rocket | predict wide | intercept low | dome reveal | back to hook pose (loop)
    const hookCam=tt=>({pos:V3.add(AIM,[14,-9,22]),target:V3.add(AIM,[0,-1,0]),fov:46+tt*1.2}); let cam;
    const domeCam={pos:[34,22,52],target:[0,6,0],fov:48}, lowCam={pos:V3.add(B,[12,9,18]),target:V3.add(AIM,[3,-3,0]),fov:48};
    const mix=(a,b,kk)=>({pos:V3.lerp(a.pos,b.pos,kk),target:V3.lerp(a.target,b.target,kk),fov:a.fov+(b.fov-a.fov)*kk});
    if(hook) cam=hookCam(t);
    else if(t<5.6){ const kk=(t-CUT)/(5.6-CUT); cam={pos:V3.add(rpos,[6-kk*2,2.5,9]),target:V3.add(rpos,[2,0,0]),fov:42}; }
    else if(t<LAUNCH) cam=mix({pos:V3.add(rpos,[4,2.5,9]),target:V3.add(rpos,[2,0,0]),fov:42},{pos:[30,26,48],target:[-8,8,-8],fov:48},Ease.inOut(clamp((t-5.6)/1.2)));
    else if(t<REAL) cam=mix({pos:[30,26,48],target:[-8,8,-8],fov:48},lowCam,Ease.inOut(clamp((t-LAUNCH)/1.2)));
    else if(!tail) cam=mix(lowCam,domeCam,Ease.inOut(clamp((t-REAL)/1.6)));
    else cam=mix(domeCam,hookCam(0),Ease.inOut(clamp((t-TAIL)/(END-TAIL))));
    Object.assign(E.camera,{pos:V3.add(cam.pos,[Math.sin(t*.8)*.15*(tail?clamp((END-t)/.5):1),Math.sin(t*.6)*.1*(tail?clamp((END-t)/.5):1),0]),target:cam.target,fov:cam.fov});
  },
  hud(E){ const w=HUD_COL, H=[];
    H.push({type:'speed',t:0,d:CUT,mode:'real',sfx:false},{type:'speed',t:CUT,d:REAL-CUT,mode:'slow'},{type:'speed',t:REAL,d:END-REAL,mode:'real',sfx:false});
    H.push({type:'title',t:0,d:CUT,y:24,lines:[{text:'HOW DO YOU HIT',color:w.white},{text:'A ROCKET WITH',color:w.yellow},{text:'A ROCKET?',color:w.yellow}],sub:'MISSILE DEFENSE, EXPLAINED'});
    H.push({type:'flash',t:HOOK_BOOM,d:.5,peak:.0,sfx:'hit'});
    H.push({type:'chapter',t:CUT,d:5.6-CUT,n:1,text:'DETECT'},{type:'caption',t:CUT+.2,d:5.6-CUT-.3,y:52,lines:['THE RADAR SPOTS ROCKETS','RIGHT AFTER LAUNCH']});
    H.push({type:'label',t:CUT+.4,d:5.6-CUT-.5,text:'TRACKING',color:w.green,at:(t)=>rp(.12+(t-CUT)/(BOOM-CUT)*(S_INT-.12)),offset:[14,-16]});
    H.push({type:'chapter',t:5.6,d:LAUNCH-5.6,n:2,text:'PREDICT'},{type:'caption',t:5.7,d:1.6,y:52,lines:['THE COMPUTER PREDICTS','WHERE EACH ONE LANDS']},{type:'caption',t:7.35,d:LAUNCH-7.4,y:52,lines:['FIELD? LET IT FALL.','HOMES? STOP IT!']});
    H.push({type:'label',t:7.4,d:LAUNCH-7.4,text:'CITY',color:w.red,at:[I[0],1,I[2]],offset:[-14,10]});
    H.push({type:'chapter',t:LAUNCH,d:REAL-LAUNCH,n:3,text:'INTERCEPT'},{type:'bigword',t:LAUNCH,d:.6,text:'LAUNCH!',y:300,color:w.yellow});
    H.push({type:'caption',t:LAUNCH+.1,d:BOOM-LAUNCH-.1,y:52,lines:['AIM AHEAD: AT WHERE','THE ROCKET WILL BE']});
    H.push({type:'label',t:LAUNCH+.3,d:BOOM-LAUNCH-.3,text:'AIM POINT',color:w.cyan,at:AIM,offset:[12,-14]});
    H.push({type:'caption',t:BOOM+.15,d:REAL-BOOM,y:52,lines:['NO DIRECT HIT NEEDED:','IT BURSTS BESIDE IT']});
    H.push({type:'chapter',t:REAL,d:TAIL-REAL,n:4,text:'THE DOME'},{type:'caption',t:REAL+.2,d:TAIL-REAL-.2,y:52,lines:['ONE BATTERY','GUARDS A WHOLE CITY']});
    H.push({type:'label',t:REAL+1,d:TAIL-REAL-1,text:'IRON DOME',color:w.cyan,at:[I[0],17,I[2]],offset:[10,-10]});
    return H; },
};
})();
