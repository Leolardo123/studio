// Example scene: "HOW A CAR ENGINE WORKS" — single-cylinder cutaway, mechanically coherent.
//  * slider-crank from Mech.sliderCrank; rod is pinned to crank pin and wrist pin (verified by E.check.joint)
//  * pent-roof head; poppet valves seat flush in the roof and open INTO the chamber; lift comes from the cam lobe shape
//    (Mech.cam) so cam and stem always touch; cams turn at half crank speed
//  * gas is a conserved stream: waits in the intake runner, enters only as the piston sweeps volume, burns as a flame
//    front spreading from the plug, leaves through the exhaust runner. It never crosses metal (E.check.contain)
//  * combustion is a point light that illuminates crown, walls and valves
// Pattern: HOOK (real speed, motion-blurred) → SLOWING → SLOW-MO 1/32 labelled tour → one caption per stroke on the beat
// → x2 every bar → REAL SPEED pull-back → last frame = first frame (loop).
(function(){
const BPM=104, BEAT=60/BPM;
const Ts=6*BEAT, CYC=4*BEAT;   // slow-mo: 1 stroke per beat, 1 full cycle per bar
const B0=Ts+2*CYC, X1=B0+CYC, X2=X1+CYC, X3=X2+CYC/2, RS=X3+CYC/2, END=RS+2.6;
const revRate=[[0,6.2],[2.4,6.2],[Ts,2/CYC],[X1,2/CYC],[X1+.001,4/CYC],[X2,4/CYC],[X2+.001,8/CYC],[X3,8/CYC],[X3+.001,16/CYC],[RS,16/CYC],[RS+.6,6.2],[END,6.2]];
const C={cream:'#ecdfba',navy:'#111a3a',slat:'#162152',floor:'#1d2150',metal:'#a3a7c8',metalD:'#7d82a6',metalL:'#c3c6e0',port:'#2d3778',brown:'#6b4e2e',
  air:['#d9f1ff','#a9dcff','#8cc8ff','#ffffff'],hot:['#fff6c8','#ffd23a','#ff9a2a','#ff5a1e','#b8483a'],exh:['#8a86a6','#6f6b8c','#a29fbb']};
// ---- geometry constants (all parts derive from these → they cannot drift apart) ----
const R=.38, L=1.25, BORE=.52, PR=.49, PIN_H=.15, PH=.55;          // crank radius, rod length, bore half-width, piston radius, pin height, piston height
const ROOF0=2.1, ROOF_H=.22, AL=Math.atan2(ROOF_H,BORE);           // pent roof: y = ROOF0 + ROOF_H*(1-|x|/BORE)
const roof=x=>ROOF0+ROOF_H*(1-Math.min(1,Math.abs(x)/BORE));
const HEAD_TOP=2.85, VR=.185, PORT_R=.165, STEM=1.3, LIFT=.2, CAM_RB=.12;
function valveFrame(sg){ // sg=-1 intake (left), +1 exhaust (right)
  const tx=Math.cos(AL), ty=-sg*Math.sin(AL);                        // roof tangent pointing toward +x
  const n=[sg*Math.sin(AL), Math.cos(AL)];                           // outward (into the head) normal of that roof face
  const P0=[sg*BORE/2, roof(BORE/2)];                                // seat centre on the roof
  return {sg,t:[tx,ty],n,P0,rotZ:-sg*AL,dirAng:Math.atan2(-n[1],-n[0]),camC:[P0[0]+n[0]*(STEM+CAM_RB),P0[1]+n[1]*(STEM+CAM_RB)]};
}
const VI=valveFrame(-1), VE=valveFrame(1);
const along=(F,s,lat=0)=>[F.P0[0]+F.n[0]*s+F.t[0]*lat, F.P0[1]+F.n[1]*s+F.t[1]*lat, 0];
// duct centre-lines (seat → outside). Intake is traversed in reverse (outside → seat).
const inPts=[along(VI,.02),along(VI,.72),[-.72,3.08,0],[-1.05,3.22,0],[-1.55,3.25,0],[-2.05,3.12,0],[-2.6,2.85,0]];
const exPts=[along(VE,.02),along(VE,.72),[.72,3.08,0],[1.05,3.2,0],[1.5,3.15,0],[1.9,2.85,0],[2.15,2.35,0],[2.25,1.6,0]];
const IN=Mech.path(inPts.slice().reverse()), EX=Mech.path(exPts);
const CAM=Mech.cam(CAM_RB,LIFT,56);
const camAng=(F,th,peak)=>F.dirAng+(th-peak)/2;                      // camshaft = half crank speed; nose faces the follower at `peak`
const rpmKeys=[[0,6600],[2.4,6600],[Ts,825,'out'],[RS,825],[RS+.8,6600,'in']];
let revOffset=0;
window.SCENE={
  name:'piston', duration:END, fps:30, bpm:BPM, watermark:'@SEUCANAL',
  music:{bpm:BPM, key:57, level:.5, drop:[[2.4,Ts,.85]], layers:[[0,3],[2.39,3],[Ts,1],[X1-.01,1],[X1,2],[X2,2.5],[X3,3],[END,3]]},
  motionBlur:t=>(t<2.5||t>RS+.25)?5:(t>X3?3:1),                     // smear at real speed instead of strobing
  setup(E){
    Object.assign(E.env,{sky:'#7480c4',ground:'#1e2150',key:'#fff1dc',keyStrength:.8,light:[-.35,-.75,-.55],fog:'#121a3c',fogNear:16,fogFar:45,bg:'#0f1634',rim:.2});
    E.clipPlane=[0,0,1,0]; E.cutColor=C.cream;
    // --- set dressing ---
    E.mesh(Geo.box(30,22,.2),{pos:[0,4,-4],color:C.navy});
    for(let i=-10;i<=10;i++) E.mesh(Geo.box(.32,22,.3),{pos:[i*.9,4,-3.85],color:C.slat});
    E.mesh(Geo.box(30,.2,20),{pos:[0,-1.75,2],color:C.floor});
    const grid=E.addLines({color:'#2e3470',emissive:0}); for(let i=-12;i<=12;i++){grid.seg([i*.9,-1.64,-3.4],[i*.9,-1.64,8]);if(i*.9-2>-3.4)grid.seg([-12,-1.64,i*.9-2],[12,-1.64,i*.9-2]);}
    E.mesh(Geo.box(3.4,.25,1.8),{pos:[0,-1.52,-.6],color:C.brown});
    // --- block & head: every extrusion's front face (z=0) is the cut plane ---
    const D=1.6, ex=(shape,col=C.cream)=>E.mesh(Geo.extrude(shape,D),{pos:[0,0,-D/2],color:col,self:.55});
    for(const sg of [-1,1]){ const F=sg<0?VI:VE, m=p=>[p[0],p[1]];
      ex([[sg*1.05,.75],[sg*BORE,.75],[sg*BORE,ROOF0],[sg*1.05,ROOF0]]);                                                 // cylinder wall
      ex([[sg*1.05,.75],[sg*BORE,.75],[sg*.9,-1.2],[sg*1.35,-1.2]]);                                                     // crankcase wall
      const A=along(F,0,sg*PORT_R), s=(HEAD_TOP-A[1])/F.n[1];                                                      // outer lip of the port
      ex([[sg*1.15,ROOF0],[sg*BORE,ROOF0],m(A),[A[0]+F.n[0]*s,HEAD_TOP],[sg*1.15,HEAD_TOP]]); }
    { const Bl=along(VI,0,PORT_R), Br=along(VE,0,-PORT_R), s=(HEAD_TOP-Bl[1])/VI.n[1];                                    // head centre (plug boss)
      ex([[Bl[0],Bl[1]],[0,roof(0)],[Br[0],Br[1]],[Br[0]+VE.n[0]*s,HEAD_TOP],[Bl[0]+VI.n[0]*s,HEAD_TOP]]); }
    ex([[-1.35,-1.2],[1.35,-1.2],[1.35,-1.38],[-1.35,-1.38]]);                                                           // sump floor
    E.mesh(Geo.box(1.04,1.6,.1),{pos:[0,1.5,-.75],color:'#30386e'}); E.mesh(Geo.box(2.6,1.9,.1),{pos:[0,-.25,-.75],color:'#262c5c'});
    E.mesh(Geo.box(2.3,.8,.1),{pos:[0,2.45,-.75],color:'#262c5c'});
    // ducts: hollow, clipped → cream ring + dark interior. They start exactly at the valve seats.
    E.mesh(Geo.hollowPipe(inPts,PORT_R,.035,14),{clip:true,color:C.port}); E.mesh(Geo.hollowPipe(exPts,PORT_R,.035,14),{clip:true,color:C.port});
    // valves (local +Y = stem axis; head top face at y=0 = seat plane) and cams
    const mkValve=F=>{ const g=E.group({pos:[F.P0[0],F.P0[1],0],rot:[0,0,F.rotZ]});
      E.mesh(Geo.lathe([[.001,-.05],[VR,-.05],[VR,-.015],[.07,.09],[.035,.2],[.035,STEM]],14),{parent:g,color:C.metalL}); return g; };
    const vI=mkValve(VI), vE=mkValve(VE);
    const camGeo=Geo.extrude(CAM.shape(44),.26), mkCam=F=>{ const c=E.mesh(camGeo,{pos:[F.camC[0],F.camC[1],0],color:C.metalD}); E.mesh(Geo.rotate(Geo.cylinder(.06,.5,10),[Math.PI/2,0,0]),{parent:c,color:C.metal}); return c; };
    const camI=mkCam(VI), camE=mkCam(VE);
    // spark plug on the roof apex
    const plug=E.group({pos:[0,roof(0),0]}); E.mesh(Geo.cylinder(.05,.6,8),{parent:plug,pos:[0,.28,0],color:'#cfd2e8'}); E.mesh(Geo.cylinder(.09,.4,6,true),{parent:plug,pos:[0,.86,0],color:'#f0f0f7'});
    const spark=E.mesh(Geo.sphere(.06,8,true),{parent:plug,pos:[0,-.04,.02],color:'#fff2b0',emissive:1,visible:false,noOutline:true});
    // piston (origin = bottom of skirt), rod (origin = big end, +Y toward wrist pin), crank (origin = main journal)
    const piston=E.mesh(Geo.lathe([[PR-.02,0],[PR,.02],[PR,.3],[PR-.025,.3],[PR-.025,.34],[PR,.34],[PR,.4],[PR-.025,.4],[PR-.025,.44],[PR,.44],[PR,PH-.02],[PR-.02,PH],[.001,PH]],28),{color:C.metal});
    E.mesh(Geo.rotate(Geo.cylinder(.07,.5,10),[Math.PI/2,0,0]),{parent:piston,pos:[0,PIN_H,.2],color:C.metalL});
    const eye=(r,d)=>Geo.rotate(Geo.cylinder(r,d,16),[Math.PI/2,0,0]);
    const rod=E.mesh(Geo.merge(Geo.translate(Geo.box(.13,L,.1),[0,L/2,0]),eye(.17,.14),Geo.translate(eye(.11,.14),[0,L,0])),{color:C.metalD});
    const crank=E.group({});
    E.mesh(Geo.extrude([[-.14,.47],[.14,.47],[.17,0],[.47,-.17],[.36,-.4],[.13,-.5],[-.13,-.5],[-.36,-.4],[-.47,-.17],[-.17,0]],.14),{parent:crank,pos:[0,0,-.08],color:C.metalD});  // web + counterweight (behind the rod)
    E.mesh(eye(.09,.5),{parent:crank,pos:[0,R,.12],color:C.metalL});                                                    // crank pin through the big end
    E.mesh(eye(.14,1.4),{parent:crank,pos:[0,0,-.8],color:C.metal}); E.mesh(eye(.2,.1),{parent:crank,pos:[0,0,-.02],color:C.metal});
    const gas=E.addVoxels(1800,{self:.8});
    const arrow=E.mesh(Geo.merge(Geo.box(.05,.6,.05),Geo.translate(Geo.rotate(Geo.cone(.12,.22,8),[Math.PI,0,0]),[0,-.4,0])),{color:'#f7c948',emissive:.8,visible:false,noOutline:true});
    const rng=RNG(7), P=[]; for(let i=0;i<460;i++)P.push({u:rng()*2-1,v:rng(),w:rng()*2-1,a:(i+rng())/460,c:rng(),s:.04+rng()*.035,ph:rng()*6.28});
    const r0=TL.sim(revRate,Ts); revOffset=Math.ceil(r0/2)*2-r0;      // crank at TDC/intake exactly when slow-mo starts
    for(const [a,b] of [['piston','valveI'],['piston','valveE'],['rod','wallL'],['rod','wallR'],['web','caseL'],['web','caseR'],['web','piston'],['piston','wallL'],['piston','wallR'],['valveI','valveE']]) E.check.forbid(a,b);
    return {piston,rod,crank,vI,vE,camI,camE,spark,gas,P,arrow};
  },
  update(E,S,t){
    const revs=TL.sim(revRate,t)+revOffset, th=revs*Math.PI*2, K=Mech.sliderCrank(th,R,L), F4=Mech.fourStroke(revs), {stroke,p}=F4;
    const bottom=K.pin[1]-PIN_H, top=bottom+PH, slow=t>Ts&&t<RS;
    // ---- mechanism (all from the same constraint solution) ----
    S.crank.rot=[0,0,th]; S.piston.pos=[0,bottom,0]; S.rod.pos=[K.crankPin[0],K.crankPin[1],.12]; S.rod.rot=[0,0,K.rodAngle];
    const thc=((th%(4*Math.PI))+4*Math.PI)%(4*Math.PI);             // angle within the 720° cycle
    const wrap=a=>{ a=((a+2*Math.PI)%(4*Math.PI)+4*Math.PI)%(4*Math.PI)-2*Math.PI; return a; };
    const aI=camAng(VI,wrap(thc-Math.PI/2)+Math.PI/2,Math.PI/2), aE=camAng(VE,wrap(thc-3.5*Math.PI)+3.5*Math.PI,3.5*Math.PI);
    const li=CAM.liftAt(aI,VI.dirAng), le=CAM.liftAt(aE,VE.dirAng);
    S.camI.rot=[0,0,aI]; S.camE.rot=[0,0,aE];
    S.vI.pos=[VI.P0[0]-VI.n[0]*li,VI.P0[1]-VI.n[1]*li,0]; S.vE.pos=[VE.P0[0]-VE.n[0]*le,VE.P0[1]-VE.n[1]*le,0];
    // ---- coherence proxies + joints ----
    const ck=E.check; ck.capsule('piston',[-PR+.03,top-.03],[PR-.03,top-.03],.03); ck.capsule('piston',[0,bottom+PR*.2],[0,top-PR*.2],PR*.2);
    ck.capsule('piston',[-PR+.06,bottom+.06],[-PR+.06,top-.06],.06); ck.capsule('piston',[PR-.06,bottom+.06],[PR-.06,top-.06],.06);
    for(const [nm,F,l] of [['valveI',VI,li],['valveE',VE,le]]){ const c=along(F,-l-.025); ck.capsule(nm,V3.sub(c,[F.t[0]*(VR-.025),F.t[1]*(VR-.025),0]),V3.add(c,[F.t[0]*(VR-.025),F.t[1]*(VR-.025),0]),.025); }
    ck.capsule('rod',K.crankPin,K.pin,.065);
    for(const [sg,s] of [[-1,'L'],[1,'R']]){ ck.capsule('wall'+s,[sg*(BORE+.2),.95],[sg*(BORE+.2),ROOF0],.2); ck.capsule('case'+s,[sg*(BORE+.17),.6],[sg*(.9+.17),-1.2],.16); }
    const cr=(x,y)=>[x*Math.cos(th)-y*Math.sin(th),x*Math.sin(th)+y*Math.cos(th)]; ck.sphere('web',cr(0,-.3),.2); ck.sphere('web',cr(.3,-.2),.17); ck.sphere('web',cr(-.3,-.2),.17);
    ck.joint('rod big end ↔ crank pin',S.rod.worldPos([0,0,0]),V3.add(S.crank.worldPos([0,R,0]),[0,0,.12]));
    ck.joint('rod small end ↔ wrist pin',S.rod.worldPos([0,L,0]),V3.add(S.piston.worldPos([0,PIN_H,0]),[0,0,.12]),.03);
    for(const [nm,F,vn,a] of [['intake',VI,S.vI,aI],['exhaust',VE,S.vE,aE]]){ const rr=CAM.radius(F.dirAng-a); ck.joint('cam ↔ '+nm+' valve stem',vn.worldPos([0,STEM,0]),[F.camC[0]-F.n[0]*rr,F.camC[1]-F.n[1]*rr,0]); }
    // ---- gas: conserved stream  runner → chamber → runner ----
    const g=S.gas; g.clear(); let worst=-1;
    const vf=K.volFrac, fracIn=stroke===0?vf:1, fracEx=stroke===3?1-vf:0, KQ=3.3;
    const tau=stroke===1?p-.9:stroke===2?p+.1:-1;                    // time since spark (in strokes); spark fires 10% before TDC
    const plugP=[0,roof(0)-.04];
    const chamber=q=>{ const x=q.u*(BORE-.06), y0=top+.035, y1=roof(x)-.035; return [x, y0+q.v*Math.max(.01,y1-y0), q.w*.36]; };
    const hitsValve=(pos,F,l)=>{ if(l<.01)return false; const c=along(F,-l-.02), d=[pos[0]-c[0],pos[1]-c[1]]; return Math.abs(d[0]*F.n[0]+d[1]*F.n[1])<.06&&Math.abs(d[0]*F.t[0]+d[1]*F.t[1])<VR+.02; };
    for(const q of S.P){ const jit=.012+(stroke===2?.02:0), jx=Math.sin(t*9+q.ph)*jit, jy=Math.cos(t*7.3+q.ph*1.7)*jit;
      // (1) fresh charge waiting / flowing in the intake runner (two copies → the runner is always full, flow is continuous across cycles)
      for(let m=0;m<2;m++){ const d=(q.a+m-fracIn)*KQ; if(d<=0||d>IN.length)continue; const s=IN.length-d, near=clamp(1-d/.3);
        const u=q.u*(1-near)+Math.sign(q.u||1)*(.75+.2*Math.abs(q.u))*near; const pos=IN.inDuct(s,u*.8,q.w*.8,PORT_R-.05); worst=Math.max(worst,Math.hypot(pos[0]-IN.at(s).p[0],pos[1]-IN.at(s).p[1])-(PORT_R-.03));
        g.push(V3.add(pos,[jx,jy,0]),q.s*.9,C.air[Math.floor(q.c*4)],.25); }
      // (2) in the cylinder
      const inside= stroke===0? q.a<fracIn : stroke===3? q.a>=fracEx : true;
      if(inside){ let pos=chamber(q), col, em, sz=q.s;
        if(stroke===0){ const e=clamp((fracIn-q.a)/.07); const seat=along(VI,-li*.5,Math.sign(q.u||1)*(VR+.03)); pos=V3.lerp([seat[0],seat[1],q.w*.1],pos,Ease.out(e)); col=C.air[Math.floor(q.c*4)]; em=.25; }
        else if(stroke===1||stroke===2){ const dist=Math.hypot(pos[0]-plugP[0],(pos[1]-plugP[1])*1.6), age=tau<0?-1:tau-dist/3.4;
          if(age<0){ const heat=stroke===1?p:1; col=heat>.7?C.air[3]:C.air[Math.floor(q.c*4)]; em=.25+heat*.35; }
          else { const k=age<.06?0:age<.28?1:age<.6?2:age<.9?3:4; col=C.hot[Math.min(4,k+(q.c>.8?1:0))]; em=k<4?1:.45; sz*=1.15; } }
        else { col=(p<.25&&q.c>.75)?C.hot[3]:C.exh[Math.floor(q.c*3)]; em=(p<.25&&q.c>.75)?.6:0; }
        if(!hitsValve(pos,VI,li)&&!hitsValve(pos,VE,le)){ worst=Math.max(worst,Math.abs(pos[0])-BORE,pos[1]-roof(pos[0]),top-pos[1]); g.push(V3.add(pos,[jx,jy,0]),sz,col,em); } }
      // (3) burnt gas in the exhaust runner (current + previous cycle)
      for(let m=0;m<2;m++){ const d=(fracEx+m-q.a)*KQ; if(d<=0||d>EX.length||(m===0&&stroke!==3))continue; const near=clamp(1-d/.3);
        const u=q.u*(1-near)+Math.sign(q.u||1)*(.75+.2*Math.abs(q.u))*near; const pos=EX.inDuct(d,u*.8,q.w*.8,PORT_R-.05); worst=Math.max(worst,Math.hypot(pos[0]-EX.at(d).p[0],pos[1]-EX.at(d).p[1])-(PORT_R-.03));
        const ember=m===0&&d<.9&&q.c>.8; g.push(V3.add(pos,[jx,jy,0]),q.s,ember?C.hot[3]:C.exh[Math.floor(q.c*3)],ember?.6:0); } }
    ck.contain('gas stays inside chamber/ducts',worst);
    // ---- combustion FX: spark, flame light, flash, shake, sounds ----
    const sparkOn=tau>=0&&tau<.2; S.spark.visible=sparkOn; if(sparkOn){ const k=1+Math.abs(hash(E.frame*17))*1.6; S.spark.scale=[k,k,k]; }
    if(tau>=0){ const I=tau<.12?tau/.12:Math.max(.12,1-(tau-.12)/1.0); E.lights.push({pos:[0,(top+roof(0))/2,.35],color:'#ffb060',intensity:2.6*I,radius:2.6}); }
    if(sparkOn) E.lights.push({pos:[0,roof(0)-.05,.3],color:'#fff6d0',intensity:1.2,radius:1.2});
    if(slow){ const k=F4.half; if(stroke===1&&p>=.9) E.cue('spark'+k,'spark',{gain:.5});
      if(stroke===2){ E.cue('bang'+k,'bang',{gain:.95}); if(p<.5){ E.post.flash=Math.max(E.post.flash,(1-p*2)*.2); E.shake((1-p*2)*.05); } }
      if(stroke===3) E.cue('hiss'+k,'hiss',{gain:.3}); if(stroke===0) E.cue('suck'+k,'whoosh',{gain:.18,dur:BEAT*.9}); }
    S.arrow.visible=t>B0&&t<X1; S.arrow.pos=[.85,1.45,.3]; S.arrow.rot=[0,0,(stroke===0||stroke===2)?0:Math.PI];
    E.track('rpm',TL.val(rpmKeys,t)); E.track('fast',TL.val([[0,1],[2.4,1],[Ts,0,'out'],[RS,0],[RS+.6,1]],t));
    // ---- camera: hero 3/4 → frontal close-up → steps back on each x2 → back to hero (loop) ----
    const hero={pos:[4.6,4.4,10.2],target:[0,1.35,0],fov:34}, close={pos:[0,2.2,10.4],target:[0,1.85,0],fov:32};
    const cam=TL.cam([{t:0,...hero},{t:2.4,pos:[4.2,4.2,9.8],target:[0,1.35,0],fov:34,ease:'inOutSine'},{t:Ts+.4,...close,ease:'inOut'},{t:X1,...close},
      {t:X1+1,pos:[.7,2.3,10.6],target:[0,1.75,0],fov:33},{t:X2+.8,pos:[1.6,2.8,10.8],target:[0,1.6,0],fov:33},{t:RS,pos:[2.8,3.4,10.6],target:[0,1.5,0],fov:34},{t:END-.6,...hero,ease:'inOut'},{t:END,...hero}],t);
    Object.assign(E.camera,{pos:V3.add(cam.pos,[Math.sin(t*.7)*.05,Math.sin(t*.53)*.04,0]),target:cam.target,fov:cam.fov});
  },
  hud(E){ const H=[], w=HUD_COL;
    H.push({type:'speed',t:0,d:2.4,mode:'real'},{type:'speed',t:2.4,d:Ts-2.4+.2,mode:'slowing'},{type:'speed',t:Ts+.2,d:RS-Ts-.2,mode:'slow',text:'SLOW-MO 1/32'},{type:'speed',t:RS,d:END-RS,mode:'real',sfx:false});
    H.push({type:'title',t:0,d:2.4,lines:[{text:'HOW A CAR',color:w.white},{text:'ENGINE WORKS',color:w.yellow}],y:22});
    H.push({type:'caption',t:.5,d:1.9,y:78,lines:['6,600 RPM. FULL THROTTLE.','55 BANGS EVERY SECOND']});
    H.push({type:'caption',t:2.5,d:Ts-2.5+.1,y:44,lines:["LET'S SLOW IT DOWN...",'...A LOT']});
    H.push({type:'chapter',t:Ts+.1,d:2*CYC-.2,n:1,text:'ONE CYLINDER'});
    H.push({type:'caption',t:Ts+.15,d:2*CYC-.3,y:22,lines:['INSIDE ONE CYLINDER','SLOWED DOWN 32 TIMES']});
    const lab=[['INTAKE',[-1.05,3.22,0],[-4,-16]],['EXHAUST',[1.05,3.2,0],[4,-16]],['CAMSHAFT',[VE.camC[0],VE.camC[1],0],[10,14]],['SPARK PLUG',[0,3.1,0],[-6,-22]],['VALVE',[VI.P0[0]-.25,VI.P0[1]+.5,0],[-26,18]],
      ['PISTON',[-.3,1.45,.4],[-22,16]],['CONROD',[.05,.75,.2],[24,6]],['CRANKSHAFT',[0,-.05,.2],[-22,26]]];
    lab.forEach(([s,at,off],i)=>H.push({type:'label',t:Ts+.35+i*BEAT/2,d:2*CYC-.6-i*BEAT/2,text:s,at,offset:off}));
    const st=[['1','INTAKE','PISTON GOES DOWN:','AIR + FUEL RUSH IN',w.cyan],['2','COMPRESSION','VALVES SHUT:','PISTON SQUEEZES IT',w.cyan],['3','POWER','SPARK! IT BURNS AT 2000°C','AND SLAMS THE PISTON DOWN',w.yellow],['4','EXHAUST','PISTON GOES UP:','BURNT GAS PUSHED OUT',w.dim]];
    st.forEach(([n,word,l1,l2,col],i)=>{ const t0=B0+i*BEAT; H.push({type:'custom',t:t0,d:BEAT,draw:(h)=>{ const s=n+' '+word, W=PixelFont.measure(s)*2; let x=Math.round(135-W/2); x=h.text(n+' ',x,22,w.dim,2); h.text(word,x,22,col,2); }});
      H.push({type:'caption',t:t0+.02,d:BEAT-.06,y:42,cps:60,lines:[l1,l2]}); });
    H.push({type:'bigword',t:B0+2*BEAT+.02,d:.5,text:'BANG!',x:62,y:250,color:w.orange});
    H.push({type:'chapter',t:X1,d:RS-X1,n:2,text:'FASTER'});
    H.push({type:'badge',t:X1,d:.9,text:'X2'},{type:'badge',t:X2,d:.9,text:'X2'},{type:'badge',t:X3,d:.9,text:'X2'});
    H.push({type:'caption',t:X1+.05,d:X2-X1-.1,y:40,lines:['PLAY IT 2X FASTER...','AND AGAIN EVERY BAR']});
    H.push({type:'caption',t:X2+.05,d:RS-X2-.1,y:40,lines:['THE BANGS START TO','BLUR TOGETHER...']});
    H.push({type:'chapter',t:RS,d:END-RS-.6,n:3,text:'REAL SPEED'});
    H.push({type:'caption',t:RS+.1,d:END-RS-.7,y:60,lines:['REAL SPEED: 6,600 RPM','= 55 BANGS A SECOND']});
    H.push({type:'gauge',t:0,d:END,value:(t)=>TL.val(rpmKeys,t)});
    return H; },
};
})();
