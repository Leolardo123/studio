// Example scene: "NUCLEAR FISSION" — orthographic top-down lattice of U-235 atoms, one neutron → exponential chain
// reaction, generation counter, zoom-out on every generation, white-out flash that loops back to the opening frame.
(function(){
const BPM=120, BEAT=.5, T1=1.5, END=13.0, WHITE=11.6;
// generation schedule: first ones on the beat, then accelerating (1/2, 1/4 beat) — the "x2 ladder" applied to time
const GT=[T1]; {let t=T1+2*BEAT; for(let g=1;g<=26;g++){GT.push(t); t+= g<4?2*BEAT: g<9?BEAT: g<15?BEAT/2: BEAT/4;}}
const COUNTS=[1]; for(let g=1;g<GT.length;g++) COUNTS.push(Math.round(COUNTS[g-1]*2.08+ (g%3===0?1:0)));
const fmt=n=>{ if(n<10000) return n.toLocaleString('en-US'); const e=Math.floor(Math.log10(n)), m=(n/Math.pow(10,e)).toFixed(1); return m+'×10'+String(e).split('').map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''); };
let A0=null; const fragDir=a=>[Math.cos(a.n*20),Math.sin(a.n*20),0], fragOff=lt=>Math.min(lt*1.6,.42);   // fragments stay inside their own lattice cell
window.SCENE={
  name:'chain', duration:END, fps:30, bpm:BPM, watermark:'@SEUCANAL',
  music:{bpm:BPM,key:52,level:.45,layers:[[0,.5],[GT[1],1],[GT[4],2],[GT[9],3],[WHITE,3],[WHITE+.01,0],[END,.5]]},
  setup(E){
    Object.assign(E.env,{sky:'#ffffff',ground:'#555566',key:'#ffffff',keyStrength:.6,light:[-.4,-.6,-.7],fog:'#05060f',fogNear:500,fogFar:900,bg:'#05060f',rim:0});
    Object.assign(E.post,{levels:10,bloom:.9,bloomTh:.95,outlineMix:.0,vignette:.4,grain:.01});
    E.camera.ortho=6; E.camera.pos=[0,0,80]; E.camera.target=[0,0,0]; E.camera.near=1; E.camera.far=200;
    const atoms=[]; const sp=1.6; for(let y=-60;y<=60;y++) for(let x=-36;x<=36;x++){ const px=(x+(y&1?.5:0))*sp, py=y*sp*.87; const d=Math.hypot(px,py); atoms.push({p:[px,py,0],d,n:(v=>v-Math.floor(v))(Math.sin(x*12.9898+y*78.233)*43758.5453)}); }
    // order of splitting = distance from centre + noise → ragged expanding front
    const order=atoms.map((a,i)=>i).sort((i,j)=>(atoms[i].d+atoms[i].n*2.2*Math.sqrt(atoms[i].d))-(atoms[j].d+atoms[j].n*2.2*Math.sqrt(atoms[j].d)));   // atom at the origin sorts first → it is generation 0
    let k=0; for(let g=0;g<GT.length;g++){ const c=Math.min(COUNTS[g],order.length-k); for(let i=0;i<c;i++){ atoms[order[k++]].g=g; } if(k>=order.length)break; }
    // causality: every atom of generation g is hit by a neutron released by its nearest atom of generation g-1
    const byGen=[]; for(const a of atoms) if(a.g!==undefined)(byGen[a.g]||(byGen[a.g]=[])).push(a);
    for(let g=1;g<byGen.length;g++) for(const a of byGen[g]){ let best=null,bd=1e9; for(const q of byGen[g-1]){ const d=(q.p[0]-a.p[0])**2+(q.p[1]-a.p[1])**2; if(d<bd){bd=d;best=q;} } a.parent=best; }
    A0=byGen[0][0];
    const vox=E.addVoxels(atoms.length+200,{self:.55,shape:'oct'}); const frag=E.addVoxels(30000,{self:1});
    return {atoms,vox,frag};
  },
  update(E,S,t){
    const gi0=GT.findIndex(x=>x>t), gNow=gi0<0?GT.length-1:gi0-1;      // last generation that fired (-1 = none yet)
    // camera: zoom-out stepping with generations (eased between steps)
    const zk=[[0,6],[T1,6],[GT[1],7],[GT[3],9],[GT[5],13],[GT[7],22],[GT[9],34],[GT[11],48],[WHITE,60]];
    E.camera.ortho= t>WHITE+.2? 6 : TL.val(zk.map(([a,b])=>[a,b,'out']),t);
    const v=S.vox, f=S.frag; v.clear(); f.clear(); const half=E.camera.ortho;
    // incoming neutron
    if(t<T1){ const k=t/T1; f.push([A0.p[0]-14+14*k,A0.p[1]+9-9*k,1],.35,'#bfe3ff',1); if(t>T1-1/29) E.check.joint('first neutron hits the nucleus',[A0.p[0]-14+14*k,A0.p[1]+9-9*k,0],A0.p,.6); }
    const after=t>WHITE+.2;
    for(const a of S.atoms){ if(Math.abs(a.p[1])>half*1.05+2||Math.abs(a.p[0])>half*.6+2) continue;
      const tg=a.g!==undefined&&!after? GT[a.g]:Infinity;
      if(t<tg){ // intact atom; small jiggle when about to be hit
        const jig=t>tg-.15?.12:0; v.push([a.p[0]+Math.sin(t*40+a.n)*jig,a.p[1],0],.95,a.n>.85?'#6fb84a':'#4f9a3a',0);
        if(a.parent && isFinite(tg) && t>GT[a.g-1]){ // the neutron that will split this atom: leaves its parent at the parent's fission, arrives exactly at tg
          const k=(t-GT[a.g-1])/(tg-GT[a.g-1]), np=V3.lerp(a.parent.p,a.p,k); f.push([np[0],np[1],.8],.28,'#eaf6ff',1);
          if(a.g<7&&t>tg-1/29) E.check.joint('neutron reaches its target (gen '+a.g+')',np,a.p,.6); }
      } else { // split: 2 fragments (Ba pink, Kr blue) drifting apart + 2-3 neutrons radiating
        const lt=t-tg, dir=fragDir(a), dd=fragOff(lt);
        f.push(V3.add(a.p,V3.mul(dir,dd)),.55,'#ff7aa8',.4); f.push(V3.sub(a.p,V3.mul(dir,dd)),.5,'#7f8cff',.4);
        if(lt<.35){ const an=a.n*30; f.push(V3.add(a.p,[Math.cos(an)*lt*5,Math.sin(an)*lt*5,.5]),.2*(1-lt/.35)+.05,'#ffffff',1); }   // one stray neutron escapes and is lost
        if(a.g<4&&lt<.3) E.lights.push({pos:[a.p[0],a.p[1],2.5],color:'#fff0c0',intensity:2.2*(1-lt/.3),radius:7});
        if(lt<.12&&a.g<4) f.push([a.p[0],a.p[1],.6],1.6*(1-lt/.12)+.3,'#fff2c0',1);
      } }
    // heat: lattice glows orange as it runs away
    const heat=t>WHITE+.3?0:clamp((t-GT[10])/(WHITE-GT[10])); E.post.tint=[1+heat*.5,1+heat*.05,1-heat*.35]; E.env.bg=heat>0?'#1a0a06':'#05060f';
    E.post.flash=Math.max(E.post.flash, t>WHITE&&t<WHITE+.6? 1-clamp((t-WHITE-.35)/.25):0);
    if(gNow>=0) for(let g=0;g<=gNow;g++) E.cue('gen'+g, g===0?'hit':'pop',{gain:g===0?.9:Math.min(.5,.25+g*.02)});
    if(t>WHITE) E.cue('white','boom',{gain:1,dur:1.6});
  },
  hud(E){ const w=HUD_COL, H=[]; const pan=(t,d,a,b)=>({type:'panel',t,d,y:16,lines:[a,b],colors:[w.yellow,w.white]});
    H.push(pan(0,GT[1]-.02,'NUCLEAR FISSION','A NEUTRON HITS URANIUM-235'));
    H.push({type:'label',t:T1+.15,d:GT[1]-T1-.2,text:'BA',color:w.pink,at:(t)=>V3.add(A0.p,V3.mul(fragDir(A0),fragOff(t-T1))),offset:[8,-16]},{type:'label',t:T1+.15,d:GT[1]-T1-.2,text:'KR',color:w.blue,at:(t)=>V3.sub(A0.p,V3.mul(fragDir(A0),fragOff(t-T1))),offset:[-8,10]});
    H.push(pan(GT[1],GT[3]-GT[1],'NUCLEAR FISSION','2-3 NEW NEUTRONS FLY OUT'));
    H.push(pan(GT[3],GT[8]-GT[3],'CHAIN REACTION','EVERY GENERATION DOUBLES'));
    H.push(pan(GT[8],WHITE-GT[8],'CHAIN REACTION','MILLIONS IN A SPLIT SECOND'));
    H.push({type:'counter',t:GT[1],d:WHITE-GT[1],y:52,border:'#5b8f6a',title:(t)=>{const gi=GT.findIndex(x=>x>t);return 'GENERATION '+(gi<0?GT.length-1:Math.max(0,gi-1));},sub:'SPLITS',value:(t)=>{const gi=GT.findIndex(x=>x>t);const g=gi<0?GT.length-1:Math.max(0,gi-1);let s=0;for(let i=0;i<=g;i++)s+=COUNTS[i];return fmt(s);}});
    H.push({type:'flash',t:WHITE,d:.7,peak:0,sfx:'whoosh'});
    return H; },
};
})();
