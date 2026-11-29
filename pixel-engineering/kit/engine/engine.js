// PixelEngine — tiny WebGL2 renderer reproducing the "8-bit engineering" look:
// low-res 3D (360x640) → cutaway caps → depth/normal outlines → bloom → posterize + Bayer dither → nearest upscale.
// No external libraries. Units: meters-ish, Y up. Rotations in radians, order: R = Ry * Rx * Rz.
'use strict';
const V3 = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
};
const M4 = {
  ident:()=>{const m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m;},
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;},
  persp(fovDeg,asp,n,f){const t=1/Math.tan(fovDeg*Math.PI/360),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m;},
  ortho(h,asp,n,f){const m=M4.ident(),w=h*asp;m[0]=1/w;m[5]=1/h;m[10]=-2/(f-n);m[14]=-(f+n)/(f-n);return m;},
  lookAt(e,c,up,roll=0){let z=V3.norm(V3.sub(e,c));let x=V3.norm(V3.cross(up,z));let y=V3.cross(z,x);
    if(roll){const cr=Math.cos(roll),sr=Math.sin(roll);const nx=V3.add(V3.mul(x,cr),V3.mul(y,sr)),ny=V3.add(V3.mul(y,cr),V3.mul(x,-sr));x=nx;y=ny;}
    const m=new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V3.dot(x,e),-V3.dot(y,e),-V3.dot(z,e),1]);return m;},
  trs(p,r,s){const [cx,cy,cz]=[Math.cos(r[0]),Math.cos(r[1]),Math.cos(r[2])],[sx,sy,sz]=[Math.sin(r[0]),Math.sin(r[1]),Math.sin(r[2])];
    // R = Ry*Rx*Rz
    const m00=cy*cz+sy*sx*sz, m01=-cy*sz+sy*sx*cz, m02=sy*cx;
    const m10=cx*sz, m11=cx*cz, m12=-sx;
    const m20=-sy*cz+cy*sx*sz, m21=sy*sz+cy*sx*cz, m22=cy*cx;
    return new Float32Array([m00*s[0],m10*s[0],m20*s[0],0, m01*s[1],m11*s[1],m21*s[1],0, m02*s[2],m12*s[2],m22*s[2],0, p[0],p[1],p[2],1]);},
  xform(m,p){const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w,(m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14])/w];},
  normalMat(m){ // inverse-transpose of upper 3x3
    const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10];
    const A=e*i-f*h,B=-(d*i-f*g),C=d*h-e*g,det=a*A+b*B+c*C||1e-9;
    return new Float32Array([A/det,B/det,C/det,-(b*i-c*h)/det,(a*i-c*g)/det,-(a*h-b*g)/det,(b*f-c*e)/det,-(a*f-c*d)/det,(a*e-b*d)/det]);}
};
const Ease = {
  linear:t=>t, in:t=>t*t*t, out:t=>1-Math.pow(1-t,3), inOut:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
  inOutSine:t=>-(Math.cos(Math.PI*t)-1)/2, outBack:t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);},
  outExpo:t=>t===1?1:1-Math.pow(2,-10*t), inExpo:t=>t===0?0:Math.pow(2,10*t-10), step:t=>t<1?0:1,
};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const hex=(h)=>{if(Array.isArray(h))return h;h=h.replace('#','');return[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];};
// deterministic RNG
function RNG(seed=1){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function hash(n){n=(n<<13)^n;return 1-((n*(n*n*15731+789221)+1376312589)&0x7fffffff)/1073741824;}

// ---------------- Geometry builders (return {pos:Float32Array,nor:Float32Array}) -----------------
const Geo = {
  _out(P,N){return{pos:new Float32Array(P),nor:new Float32Array(N)};},
  _tri(P,N,a,b,c,n){P.push(...a,...b,...c);if(!n){n=V3.norm(V3.cross(V3.sub(b,a),V3.sub(c,a)));}N.push(...n,...n,...n);},
  box(w=1,h=1,d=1){const P=[],N=[],x=w/2,y=h/2,z=d/2;
    const f=(a,b,c,dd,n)=>{Geo._tri(P,N,a,b,c,n);Geo._tri(P,N,a,c,dd,n);};
    f([-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],[0,0,1]); f([x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z],[0,0,-1]);
    f([x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z],[1,0,0]); f([-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z],[-1,0,0]);
    f([-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z],[0,1,0]); f([-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z],[0,-1,0]);
    return Geo._out(P,N);},
  // lathe: profile [[r,y],...] bottom→top, revolved around Y. flat=true → faceted low-poly
  lathe(profile,seg=24,flat=false,caps=true){const P=[],N=[];
    for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;
      for(let j=0;j<profile.length-1;j++){const [r0,y0]=profile[j],[r1,y1]=profile[j+1];
        const p=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
        const A=p(r0,y0,a0),B=p(r0,y0,a1),C=p(r1,y1,a1),D=p(r1,y1,a0);
        if(flat){Geo._tri(P,N,A,C,B);Geo._tri(P,N,A,D,C);}else{
          const dy=y1-y0,dr=r1-r0,l=Math.hypot(dy,dr)||1,ny=-dr/l,nr=dy/l;
          const n=a=>[nr*Math.cos(a),ny,nr*Math.sin(a)];
          P.push(...A,...C,...B,...A,...D,...C);N.push(...n(a0),...n(a1),...n(a1),...n(a0),...n(a0),...n(a1));}}
      if(caps){const [rb,yb]=profile[0],[rt,yt]=profile[profile.length-1];
        if(rb>0)Geo._tri(P,N,[0,yb,0],[rb*Math.cos(a0),yb,rb*Math.sin(a0)],[rb*Math.cos(a1),yb,rb*Math.sin(a1)],[0,-1,0]);
        if(rt>0)Geo._tri(P,N,[0,yt,0],[rt*Math.cos(a1),yt,rt*Math.sin(a1)],[rt*Math.cos(a0),yt,rt*Math.sin(a0)],[0,1,0]);}}
    return Geo._out(P,N);},
  cylinder(r=.5,h=1,seg=24,flat=false){return Geo.lathe([[r,-h/2],[r,h/2]],seg,flat);},
  tube(rOut=.5,rIn=.4,h=1,seg=24){const P=[],N=[];const g1=Geo.lathe([[rOut,-h/2],[rOut,h/2]],seg,false,false),g2=Geo.lathe([[rIn,h/2],[rIn,-h/2]],seg,false,false);
    P.push(...g1.pos,...g2.pos);N.push(...g1.nor,...g2.nor);
    for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;for(const [y,s] of [[h/2,1],[-h/2,-1]]){
      const o0=[rOut*Math.cos(a0),y,rOut*Math.sin(a0)],o1=[rOut*Math.cos(a1),y,rOut*Math.sin(a1)],i0=[rIn*Math.cos(a0),y,rIn*Math.sin(a0)],i1=[rIn*Math.cos(a1),y,rIn*Math.sin(a1)];
      if(s>0){Geo._tri(P,N,o0,i1,o1,[0,1,0]);Geo._tri(P,N,o0,i0,i1,[0,1,0]);}else{Geo._tri(P,N,o0,o1,i1,[0,-1,0]);Geo._tri(P,N,o0,i1,i0,[0,-1,0]);}}}
    return Geo._out(P,N);},
  cone(r=.5,h=1,seg=16,flat=true){return Geo.lathe([[r,-h/2],[0.0001,h/2]],seg,flat);},
  sphere(r=.5,seg=12,flat=false){const prof=[];const rings=Math.max(4,Math.round(seg/2));for(let i=0;i<=rings;i++){const a=-Math.PI/2+i/rings*Math.PI;prof.push([Math.max(1e-4,Math.cos(a)*r),Math.sin(a)*r]);}return Geo.lathe(prof,seg,flat,false);},
  torus(R=1,r=.2,seg=32,tseg=8){const P=[],N=[];
    for(let i=0;i<seg;i++)for(let j=0;j<tseg;j++){const u0=i/seg*Math.PI*2,u1=(i+1)/seg*Math.PI*2,v0=j/tseg*Math.PI*2,v1=(j+1)/tseg*Math.PI*2;
      const p=(u,v)=>[(R+r*Math.cos(v))*Math.cos(u),r*Math.sin(v),(R+r*Math.cos(v))*Math.sin(u)];
      const n=(u,v)=>[Math.cos(v)*Math.cos(u),Math.sin(v),Math.cos(v)*Math.sin(u)];
      P.push(...p(u0,v0),...p(u1,v1),...p(u1,v0),...p(u0,v0),...p(u0,v1),...p(u1,v1));N.push(...n(u0,v0),...n(u1,v1),...n(u1,v0),...n(u0,v0),...n(u0,v1),...n(u1,v1));}
    return Geo._out(P,N);},
  // extrude a 2D polygon (XY, CCW, may be concave; holes not supported → use several shapes) along Z (centered)
  extrude(shape,depth=1){const P=[],N=[],z=depth/2;
    let area=0;for(let i=0;i<shape.length;i++){const a=shape[i],b=shape[(i+1)%shape.length];area+=a[0]*b[1]-b[0]*a[1];}
    if(area<0)shape=shape.slice().reverse();
    const tris=earcut(shape);
    for(const [a,b,c] of tris){const A=shape[a],B=shape[b],C=shape[c];
      Geo._tri(P,N,[A[0],A[1],z],[B[0],B[1],z],[C[0],C[1],z],[0,0,1]);Geo._tri(P,N,[A[0],A[1],-z],[C[0],C[1],-z],[B[0],B[1],-z],[0,0,-1]);}
    for(let i=0;i<shape.length;i++){const a=shape[i],b=shape[(i+1)%shape.length];const n=V3.norm([b[1]-a[1],-(b[0]-a[0]),0]);
      Geo._tri(P,N,[a[0],a[1],z],[a[0],a[1],-z],[b[0],b[1],-z],n);Geo._tri(P,N,[a[0],a[1],z],[b[0],b[1],-z],[b[0],b[1],z],n);}
    return Geo._out(P,N);},
  gear(teeth=12,rRoot=.8,rTip=1,depth=.3,hole=0){const s=[];for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2,w=Math.PI/teeth;
      for(const [da,r] of [[-w*.5,rRoot],[-w*.25,rTip],[w*.25,rTip],[w*.5,rRoot]])s.push([Math.cos(a+da)*r,Math.sin(a+da)*r]);}
    return Geo.extrude(s,depth);},
  // swept tube along a polyline path (pipes/hoses). path: [[x,y,z],...]
  pipe(path,r=.1,seg=10){const P=[],N=[];const frames=[];
    for(let i=0;i<path.length;i++){const t=V3.norm(V3.sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));let up=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];
      const b=V3.norm(V3.cross(t,up)),n=V3.cross(b,t);frames.push([b,n]);}
    for(let i=0;i<path.length-1;i++)for(let j=0;j<seg;j++){const a0=j/seg*Math.PI*2,a1=(j+1)/seg*Math.PI*2;
      const q=(k,a)=>{const [b,n]=frames[k];const d=V3.add(V3.mul(b,Math.cos(a)),V3.mul(n,Math.sin(a)));return[V3.add(path[k],V3.mul(d,r)),d];};
      const [A,na]=q(i,a0),[B,nb]=q(i,a1),[C,nc]=q(i+1,a1),[D,nd]=q(i+1,a0);
      P.push(...A,...C,...B,...A,...D,...C);N.push(...na,...nc,...nb,...na,...nd,...nc);}
    return Geo._out(P,N);},
  // hollow pipe (outer + inward-facing inner wall): when clipped, shows a thin cream ring and a shaded interior — the reference "cut hose" look
  hollowPipe(path,r=.15,wall=.035,seg=12){const o=Geo.pipe(path,r,seg),i=Geo.pipe(path,r-wall,seg);const P=new Float32Array(i.pos.length),N=new Float32Array(i.nor.length);
    for(let k=0;k<i.pos.length;k+=9){for(const [a,b] of [[0,0],[3,6],[6,3]]){P.set(i.pos.subarray(k+b,k+b+3),k+a);N.set(i.nor.subarray(k+b,k+b+3).map(v=>-v),k+a);}}
    return Geo.merge(o,{pos:P,nor:N});},
  // 2D ribbon polygon around a polyline (channels/ports drawn on a cut face, thin-walled casings). Use with Geo.extrude.
  ribbon(path,w){const Lf=[],Rt=[];for(let i=0;i<path.length;i++){const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;const n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];
      Lf.push([path[i][0]+n[0]*w/2,path[i][1]+n[1]*w/2]);Rt.push([path[i][0]-n[0]*w/2,path[i][1]-n[1]*w/2]);}return Lf.concat(Rt.reverse());},
  // regular polygon / arc helpers for 2D profiles
  arc(cx,cy,r,a0,a1,n=12){const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}return o;},
  merge(...gs){let n=0;for(const g of gs)n+=g.pos.length;const P=new Float32Array(n),N=new Float32Array(n);let o=0;for(const g of gs){P.set(g.pos,o);N.set(g.nor,o);o+=g.pos.length;}return{pos:P,nor:N};},
  translate(g,d){const P=g.pos.slice();for(let i=0;i<P.length;i+=3){P[i]+=d[0];P[i+1]+=d[1];P[i+2]+=d[2];}return{pos:P,nor:g.nor};},
  // rotate geometry by euler (same convention as nodes)
  rotate(g,r){const m=M4.trs([0,0,0],r,[1,1,1]);const P=g.pos.slice(),Nn=g.nor.slice();
    for(let i=0;i<P.length;i+=3){const p=[P[i],P[i+1],P[i+2]],n=[Nn[i],Nn[i+1],Nn[i+2]];
      for(let k=0;k<3;k++){P[i+k]=m[k]*p[0]+m[4+k]*p[1]+m[8+k]*p[2];Nn[i+k]=m[k]*n[0]+m[4+k]*n[1]+m[8+k]*n[2];}}return{pos:P,nor:Nn};},
};
// minimal ear clipping (O(n^2), fine for <200 verts)
function earcut(pts){const n=pts.length,idx=[...Array(n).keys()],tris=[];
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const inside=(p,a,b,c)=>cross(a,b,p)>=0&&cross(b,c,p)>=0&&cross(c,a,p)>=0;
  let guard=0;while(idx.length>3&&guard++<5000){let clipped=false;
    for(let i=0;i<idx.length;i++){const ia=idx[(i+idx.length-1)%idx.length],ib=idx[i],ic=idx[(i+1)%idx.length];const a=pts[ia],b=pts[ib],c=pts[ic];
      if(cross(a,b,c)<=1e-12)continue;let ok=true;for(const j of idx){if(j===ia||j===ib||j===ic)continue;if(inside(pts[j],a,b,c)){ok=false;break;}}
      if(ok){tris.push([ia,ib,ic]);idx.splice(i,1);clipped=true;break;}}
    if(!clipped)break;}
  if(idx.length===3)tris.push([idx[0],idx[1],idx[2]]);return tris;}

// ---------------- Scene graph -----------------
class Node {
  constructor(geo,opt={}){this.geo=geo;this.pos=opt.pos||[0,0,0];this.rot=opt.rot||[0,0,0];this.scale=opt.scale||[1,1,1];
    if(typeof this.scale==='number')this.scale=[this.scale,this.scale,this.scale];
    this.color=hex(opt.color||'#9aa0bf');this.emissive=opt.emissive||0;this.alpha=opt.alpha??1;this.visible=opt.visible??true;
    this.clip=opt.clip??false;this.cutColor=opt.cutColor?hex(opt.cutColor):null;this.self=opt.self??0;this.unlit=opt.unlit||false;this.billboard=opt.billboard||false;
    this.children=[];this.parent=null;this.name=opt.name||'';this.lines=opt.lines||false;this.noOutline=opt.noOutline||false;}
  add(...c){for(const k of c){k.parent=this;this.children.push(k);}return this;}
  world(){const m=M4.trs(this.pos,this.rot,this.scale);return this.parent?M4.mul(this.parent.world(),m):m;}
  worldPos(local=[0,0,0]){return M4.xform(this.world(),local);}
}
class Voxels { // instanced cubes: particles, gas, debris, dotted trails, sparks
  constructor(n,opt={}){this.n=n;this.count=0;this.data=new Float32Array(n*8);this.clip=opt.clip??false;this.visible=true;this.shape=opt.shape||'cube';this.alpha=opt.alpha??1;this.billboard=opt.billboard??false;this.self=opt.self??.65;}
  clear(){this.count=0;}
  push(p,size,col,em=0){if(this.count>=this.n)return;const o=this.count*8,c=hex(col);this.data.set([p[0],p[1],p[2],size,c[0],c[1],c[2],em],o);this.count++;}
}
class Lines { // GL_LINES, 1 low-res pixel wide (=3px final): wireframes, grids, trajectories
  constructor(opt={}){this.segs=[];this.color=hex(opt.color||'#7fb8ff');this.emissive=opt.emissive??.6;this.alpha=opt.alpha??1;this.visible=true;this.clip=opt.clip??false;this.parent=null;this.pos=[0,0,0];this.rot=[0,0,0];this.scale=[1,1,1];}
  clear(){this.segs.length=0;} seg(a,b){this.segs.push(...a,...b);}
  poly(pts,closed=false){for(let i=0;i<pts.length-1;i++)this.seg(pts[i],pts[i+1]);if(closed)this.seg(pts[pts.length-1],pts[0]);}
  world(){const m=M4.trs(this.pos,this.rot,this.scale);return this.parent?M4.mul(this.parent.world(),m):m;}
}

// ---------------- Renderer -----------------
const VS=`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
layout(location=2) in vec4 iPS; layout(location=3) in vec4 iCol;
uniform mat4 uModel,uView,uProj; uniform mat3 uNM; uniform int uInst; uniform int uBill;
out vec3 vW; out vec3 vN; out vec4 vC;
void main(){ vec4 wp; vec3 n;
 if(uInst==1){ vec3 p=aPos*iPS.w; if(uBill==1){ vec3 r=vec3(uView[0][0],uView[1][0],uView[2][0]),u=vec3(uView[0][1],uView[1][1],uView[2][1]); p=r*aPos.x*iPS.w+u*aPos.y*iPS.w;}
   wp=vec4(p+iPS.xyz,1.); n=aNor; vC=iCol; }
 else { wp=uModel*vec4(aPos,1.); n=normalize(uNM*aNor); vC=vec4(-1.); }
 vW=wp.xyz; vN=n; gl_Position=uProj*uView*wp; }`;
const FS=`#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec4 vC;
uniform vec3 uColor,uCut,uLight,uKey,uSky,uGround,uFog,uCam; uniform float uEm,uAlpha,uFogN,uFogF,uRim,uSelf; uniform vec4 uClip; uniform int uUseClip,uUnlit,uNoOutline,uPass; uniform vec4 uPL[4]; uniform vec3 uPLc[4];
layout(location=0) out vec4 oC; layout(location=1) out vec4 oND;
void main(){
 vec3 base= vC.r>=0.? vC.rgb : uColor; float em = vC.r>=0.? vC.a : uEm;
 if(uUseClip==1 && dot(vW,uClip.xyz)>uClip.w) discard;
 vec3 n=normalize(vN); vec3 col; bool cap=false;
 if(!gl_FrontFacing){ if(uUseClip==1){ cap=true; n=normalize(uClip.xyz); } else n=-n; }
 if(cap){ col=uCut; em=0.; float d=max(dot(n,-uLight),0.); col*= .82+.18*d; }
 else if(uUnlit==1){ col=base; }
 else { float d=max(dot(n,-uLight),0.); d=d*.75+.25*smoothstep(.0,.6,d);
   vec3 hemi=mix(uGround,uSky,n.y*.5+.5); vec3 V=normalize(uCam-vW); float rim=pow(1.-max(dot(n,V),0.),3.)*uRim;
   col=base*(hemi+uKey*d)+rim*uSky; col=mix(col,base*(.78+.3*d),uSelf); }
 if(uUnlit==0){ vec3 pb = cap? uCut : base; for(int i=0;i<4;i++){ if(uPL[i].w<=0.) continue; vec3 L=uPL[i].xyz-vW; float dl=length(L); float att=pow(clamp(1.-dl/uPL[i].w,0.,1.),2.);
     float ndl=max(dot(n,L/max(dl,1e-4)),0.)*.75+.25; col+=pb*uPLc[i]*att*ndl; } }
 col=mix(col,base*1.15,clamp(em,0.,1.));
 float f=smoothstep(uFogN,uFogF,length(vW-uCam)); col=mix(col,uFog,f*(1.-clamp(em,0.,1.)*.7));
 oC=vec4(col,uAlpha); oND=vec4(n*.5+.5, uNoOutline==1? -1.: length(vW-uCam));
 if(em>0.){ oND.w = uNoOutline==1? -1. : oND.w; }
 gl_FragDepth=gl_FragCoord.z;
 // pack emissive in a separate channel via alpha of normal target is used for depth, so write emissive to oC.a when opaque
 if(uPass==0) oC.a = .5+.5*clamp(em,0.,1.);
}`;
const QUAD_VS=`#version 300 es
const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3)); out vec2 vUv; void main(){vec2 p=P[gl_VertexID];vUv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const BRIGHT_FS=`#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D tC; uniform float uTh; out vec4 o;
void main(){ vec4 c=texture(tC,vUv); float em=clamp(c.a*2.-1.,0.,1.); vec3 b=c.rgb*em + max(c.rgb-uTh,0.)*.6; o=vec4(b,1.);}`;
const BLUR_FS=`#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D t; uniform vec2 uDir; out vec4 o;
void main(){ vec3 s=texture(t,vUv).rgb*.227; s+=texture(t,vUv+uDir*1.385).rgb*.316; s+=texture(t,vUv-uDir*1.385).rgb*.316; s+=texture(t,vUv+uDir*3.23).rgb*.07; s+=texture(t,vUv-uDir*3.23).rgb*.07; o=vec4(s,1.);}`;
const POST_FS=`#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D tC,tND,tB; uniform vec2 uRes;
uniform float uLevels,uDither,uOutMix,uSat,uVig,uExp,uBloom,uFlash,uOutTh,uGrain,uTime,uContrast; uniform vec3 uOutCol,uFlashCol,uTint,uBg,uSkyT,uSkyB;
out vec4 o;
float bayer(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int i=q.x+q.y*4; int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return float(m[i])/16.-.47; }
void main(){ vec2 px=1./uRes; vec4 c=texture(tC,vUv); vec3 col=c.rgb; vec4 nd=texture(tND,vUv);
 bool empty = nd.w==0.;
 if(empty) col += mix(uSkyB,uSkyT,smoothstep(.25,1.,vUv.y)) - uBg;
 // outline: depth + normal discontinuities (only drawn on the nearer side)
 float e=0.; if(!empty && nd.w>0.){ for(int k=0;k<4;k++){ vec2 off=k==0?vec2(px.x,0):k==1?vec2(-px.x,0):k==2?vec2(0,px.y):vec2(0,-px.y);
   vec4 q=texture(tND,vUv+off); if(q.w<0.) continue; float dz = q.w==0. ? 1e3 : q.w-nd.w; if(dz>uOutTh*nd.w) e=1.; if(q.w>0. && abs(dz)<uOutTh*nd.w && dot(q.xyz*2.-1.,nd.xyz*2.-1.)<.55) e=max(e,.6); } }
 col=mix(col,uOutCol,e*uOutMix);
 col+=texture(tB,vUv).rgb*uBloom;
 col*=uExp; col=(col-.5)*uContrast+.5; float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,uSat); col*=uTint;
 vec2 d=vUv-.5; col*=1.-dot(d,d)*uVig;
 col+= (fract(sin(dot(gl_FragCoord.xy+uTime*13.1,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;
 col=mix(col,uFlashCol,uFlash);
 col=floor(clamp(col,0.,1.)*uLevels + .5 + bayer(gl_FragCoord.xy)*uDither)/uLevels;
 o=vec4(col,1.); }`;

class PixelEngine {
  constructor(canvas,W=360,H=640){
    this.W=W;this.H=H;canvas.width=W;canvas.height=H;this.canvas=canvas;
    const gl=this.gl=canvas.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});
    if(!gl)throw new Error('WebGL2 unavailable');gl.getExtension('EXT_color_buffer_float');
    this.prog=this._prog(VS,FS);this.pBright=this._prog(QUAD_VS,BRIGHT_FS);this.pBlur=this._prog(QUAD_VS,BLUR_FS);this.pPost=this._prog(QUAD_VS,POST_FS);
    this.root=new Node(null);this.voxels=[];this.lines=[];this._vao=new Map();
    this.cube=this._upload(Geo.box(1,1,1));this.quad=this._upload(Geo.box(1,1,.001));this.oct=this._upload(Geo.sphere(.6,6,true));
    this.instBuf=gl.createBuffer();this.lineBuf=gl.createBuffer();
    this.camera={pos:[0,2,8],target:[0,0,0],fov:35,roll:0,near:.05,far:400,ortho:0,up:[0,1,0]};
    this.env={sky:'#5a6aa8',ground:'#22223a',key:'#ffffff',keyStrength:.75,light:[-.4,-.8,-.45],fog:'#1a1e3a',fogNear:30,fogFar:120,bg:'#151a35',rim:.25};
    this.clipPlane=null; // [nx,ny,nz,d]: discard where dot(p,n)>d for nodes with clip:true
    this.cutColor='#e9dcb5';
    this.post={levels:11,dither:1,outline:'#0b0e22',outlineMix:.92,outlineTh:.06,sat:1.05,vignette:.9,exposure:1,bloom:1.1,bloomTh:.92,flash:0,flashColor:'#fff6e0',tint:[1,1,1],grain:.012,contrast:1.02};
    this._mkTargets();this.time=0;this._shake=[0,0,0];this.lights=[]; /* point lights: {pos,color,intensity,radius} (max 4) */}
  _prog(vs,fs){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));p.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);p.u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name);}return p;}
  _tex(w,h,fmt,ifmt,type,filter){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,type,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;}
  _mkTargets(){const gl=this.gl,W=this.W,H=this.H;
    this.tC=this._tex(W,H,gl.RGBA,gl.RGBA8,gl.UNSIGNED_BYTE,gl.NEAREST);this.tND=this._tex(W,H,gl.RGBA,gl.RGBA16F,gl.HALF_FLOAT,gl.NEAREST);
    this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tC,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,this.tND,0);
    const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
    this.bw=W>>2;this.bh=H>>2;this.tB1=this._tex(this.bw,this.bh,gl.RGBA,gl.RGBA16F,gl.HALF_FLOAT,gl.LINEAR);this.tB2=this._tex(this.bw,this.bh,gl.RGBA,gl.RGBA16F,gl.HALF_FLOAT,gl.LINEAR);
    this.fb1=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb1);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tB1,0);
    this.fb2=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb2);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tB2,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);this.emptyVao=gl.createVertexArray();}
  _upload(g){const gl=this.gl;const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    for(const [loc,arr] of [[0,g.pos],[1,g.nor]]){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);}
    gl.vertexAttrib4f(2,0,0,0,1);gl.vertexAttrib4f(3,-1,-1,-1,-1);gl.bindVertexArray(null);return{vao,count:g.pos.length/3};}
  mesh(geo,opt={}){const n=new Node(geo,opt);if(geo&&!geo._gpu)geo._gpu=this._upload(geo);(opt.parent||this.root).add(n);return n;}
  group(opt={}){const n=new Node(null,opt);(opt.parent||this.root).add(n);return n;}
  addVoxels(n,opt={}){const v=new Voxels(n,opt);this.voxels.push(v);return v;}
  addLines(opt={}){const l=new Lines(opt);if(opt.parent)l.parent=opt.parent;this.lines.push(l);return l;}
  shake(a){this._shake=[(Math.random()-.5)*a,(Math.random()-.5)*a,(Math.random()-.5)*a];}
  viewProj(){const c=this.camera,asp=this.W/this.H;const pos=V3.add(c.pos,this._shake);
    const view=M4.lookAt(pos,V3.add(c.target,V3.mul(this._shake,.5)),c.up,c.roll);const proj=c.ortho?M4.ortho(c.ortho,asp,c.near,c.far):M4.persp(c.fov,asp,c.near,c.far);return{view,proj,pos};}
  // world → HUD pixel coords (HUD is 270x480 by default)
  project(p,hw=270,hh=480){const {view,proj}=this.viewProj();const c=M4.xform(M4.mul(proj,view),p);const vz=M4.xform(view,p)[2];return{x:(c[0]*.5+.5)*hw,y:(1-(c[1]*.5+.5))*hh,visible:vz<0&&Math.abs(c[0])<1.2&&Math.abs(c[1])<1.2};}
  _setCommon(p,view,proj,cam){const gl=this.gl,u=p.u,e=this.env;
    gl.uniformMatrix4fv(u.uView,false,view);gl.uniformMatrix4fv(u.uProj,false,proj);
    gl.uniform3fv(u.uLight,V3.norm(e.light));gl.uniform3fv(u.uKey,V3.mul(hex(e.key),e.keyStrength));gl.uniform3fv(u.uSky,hex(e.sky));gl.uniform3fv(u.uGround,hex(e.ground));
    gl.uniform3fv(u.uFog,hex(e.fog));gl.uniform1f(u.uFogN,e.fogNear);gl.uniform1f(u.uFogF,e.fogFar);gl.uniform3fv(u.uCam,cam);gl.uniform1f(u.uRim,e.rim);
    const cp=this.clipPlane||[0,0,1,1e9];gl.uniform4fv(u.uClip,cp);
    const pl=new Float32Array(16),pc=new Float32Array(12);(this.lights||[]).slice(0,4).forEach((l,i)=>{pl.set([...l.pos,l.radius||5],i*4);pc.set(V3.mul(hex(l.color||'#ffffff'),l.intensity??1),i*3);});
    gl.uniform4fv(u.uPL,pl);gl.uniform3fv(u.uPLc,pc);}
  render(){const gl=this.gl,W=this.W,H=this.H,p=this.prog;const {view,proj,pos}=this.viewProj();
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,W,H);
    gl.clearBufferfv(gl.COLOR,0,[...hex(this.env.bg),.5]);gl.clearBufferfv(gl.COLOR,1,[0,0,0,0]);gl.clearBufferfi(gl.DEPTH_STENCIL,0,1,0);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.useProgram(p);this._setCommon(p,view,proj,pos);const u=p.u;gl.uniform1i(u.uPass,0);
    const opaque=[],trans=[];const walk=(n,parentM)=>{if(!n.visible)return;const m=parentM?M4.mul(parentM,M4.trs(n.pos,n.rot,n.scale)):M4.trs(n.pos,n.rot,n.scale);
      if(n.geo){(n.alpha<.999?trans:opaque).push([n,m]);}for(const c of n.children)walk(c,m);};
    walk(this.root,null);
    const draw=(n,m)=>{let mm=m;if(n.billboard){mm=new Float32Array(m);const r=[view[0],view[4],view[8]],up=[view[1],view[5],view[9]],f=[view[2],view[6],view[10]];const s=n.scale;
        mm.set([r[0]*s[0],r[1]*s[0],r[2]*s[0],0,up[0]*s[1],up[1]*s[1],up[2]*s[1],0,f[0]*s[2],f[1]*s[2],f[2]*s[2],0],0);}
      gl.uniformMatrix4fv(u.uModel,false,mm);gl.uniformMatrix3fv(u.uNM,false,M4.normalMat(mm));gl.uniform1i(u.uInst,0);gl.uniform1i(u.uBill,0);
      gl.uniform3fv(u.uColor,n.color);gl.uniform1f(u.uEm,n.emissive);gl.uniform1f(u.uAlpha,n.alpha);gl.uniform1i(u.uUseClip,n.clip&&this.clipPlane?1:0);
      gl.uniform3fv(u.uCut,hex(n.cutColor||this.cutColor));gl.uniform1i(u.uUnlit,n.unlit?1:0);gl.uniform1i(u.uNoOutline,n.noOutline?1:0);gl.uniform1f(u.uSelf,n.self);
      gl.bindVertexArray(n.geo._gpu.vao);gl.drawArrays(gl.TRIANGLES,0,n.geo._gpu.count);};
    for(const [n,m] of opaque)draw(n,m);
    // voxels (opaque)
    for(const v of this.voxels){if(!v.visible||!v.count)continue;const g=v.shape==='oct'?this.oct:v.shape==='quad'?this.quad:this.cube;gl.bindVertexArray(g.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.instBuf);gl.bufferData(gl.ARRAY_BUFFER,v.data.subarray(0,v.count*8),gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,32,0);gl.vertexAttribDivisor(2,1);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,32,16);gl.vertexAttribDivisor(3,1);
      gl.uniform1i(u.uInst,1);gl.uniform1i(u.uBill,v.billboard?1:0);gl.uniform1f(u.uAlpha,1);gl.uniform1i(u.uUseClip,v.clip&&this.clipPlane?1:0);gl.uniform1i(u.uUnlit,0);gl.uniform1i(u.uNoOutline,1);gl.uniform1f(u.uSelf,v.self);
      gl.drawArraysInstanced(gl.TRIANGLES,0,g.count,v.count);gl.disableVertexAttribArray(2);gl.disableVertexAttribArray(3);gl.vertexAttribDivisor(2,0);gl.vertexAttribDivisor(3,0);gl.vertexAttrib4f(2,0,0,0,1);gl.vertexAttrib4f(3,-1,-1,-1,-1);}
    // lines + transparent (no depth write, blended, colour target only)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.uniform1i(u.uPass,1);
    if(!this._lineVao){this._lineVao=gl.createVertexArray();}
    for(const l of this.lines){if(!l.visible||!l.segs.length)continue;gl.bindVertexArray(this._lineVao);gl.bindBuffer(gl.ARRAY_BUFFER,this.lineBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(l.segs),gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.disableVertexAttribArray(1);gl.vertexAttrib3f(1,0,1,0);gl.vertexAttrib4f(3,-1,-1,-1,-1);
      const m=l.world();gl.uniformMatrix4fv(u.uModel,false,m);gl.uniformMatrix3fv(u.uNM,false,M4.normalMat(m));gl.uniform1i(u.uInst,0);gl.uniform3fv(u.uColor,l.color);gl.uniform1f(u.uEm,l.emissive);
      gl.uniform1f(u.uAlpha,l.alpha);gl.uniform1i(u.uUseClip,l.clip&&this.clipPlane?1:0);gl.uniform1i(u.uUnlit,1);gl.drawArrays(gl.LINES,0,l.segs.length/3);}
    trans.sort((a,b)=>V3.len(V3.sub([b[1][12],b[1][13],b[1][14]],pos))-V3.len(V3.sub([a[1][12],a[1][13],a[1][14]],pos)));
    for(const [n,m] of trans)draw(n,m);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    // bloom
    const q=(prog,fb,w,h,fn)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.useProgram(prog);fn(prog.u);gl.bindVertexArray(this.emptyVao);gl.drawArrays(gl.TRIANGLES,0,3);};
    const bind=(unit,tex,loc)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(loc,unit);};
    gl.disable(gl.DEPTH_TEST);const P=this.post;
    q(this.pBright,this.fb1,this.bw,this.bh,u=>{bind(0,this.tC,u.tC);gl.uniform1f(u.uTh,P.bloomTh);});
    for(let i=0;i<2;i++){q(this.pBlur,this.fb2,this.bw,this.bh,u=>{bind(0,this.tB1,u.t);gl.uniform2f(u.uDir,(1+i)/this.bw,0);});q(this.pBlur,this.fb1,this.bw,this.bh,u=>{bind(0,this.tB2,u.t);gl.uniform2f(u.uDir,0,(1+i)/this.bh);});}
    q(this.pPost,null,W,H,u=>{bind(0,this.tC,u.tC);bind(1,this.tND,u.tND);bind(2,this.tB1,u.tB);gl.uniform2f(u.uRes,W,H);
      gl.uniform1f(u.uLevels,P.levels);gl.uniform1f(u.uDither,P.dither);gl.uniform1f(u.uOutMix,P.outlineMix);gl.uniform1f(u.uOutTh,P.outlineTh);gl.uniform3fv(u.uOutCol,hex(P.outline));
      gl.uniform1f(u.uSat,P.sat);gl.uniform1f(u.uVig,P.vignette);gl.uniform1f(u.uExp,P.exposure);gl.uniform1f(u.uBloom,P.bloom);gl.uniform1f(u.uFlash,P.flash);gl.uniform3fv(u.uFlashCol,hex(P.flashColor));
      gl.uniform3fv(u.uTint,P.tint);gl.uniform1f(u.uGrain,P.grain);gl.uniform1f(u.uTime,this.time);gl.uniform1f(u.uContrast,P.contrast);gl.uniform3fv(u.uBg,hex(this.env.bg));gl.uniform3fv(u.uSkyT,hex(this.env.skyTop||this.env.bg));gl.uniform3fv(u.uSkyB,hex(this.env.skyBottom||this.env.bg));});
  }
}

// ---------------- Timeline helpers -----------------
const TL = {
  // camera keyframes: [{t, pos, target, fov, roll, ease}] ; ease of key k applies to segment (k-1 → k)
  cam(keys,t){if(t<=keys[0].t)return{...keys[0]};for(let i=1;i<keys.length;i++){const a=keys[i-1],b=keys[i];if(t<=b.t){const e=(Ease[b.ease||'inOut'])((t-a.t)/(b.t-a.t||1));
      return{pos:V3.lerp(a.pos,b.pos,e),target:V3.lerp(a.target,b.target,e),fov:(a.fov??35)+((b.fov??35)-(a.fov??35))*e,roll:(a.roll||0)+((b.roll||0)-(a.roll||0))*e};}}return{...keys[keys.length-1]};},
  // generic scalar keys [[t,v,ease?],...]
  val(keys,t){if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){const [t0,v0]=keys[i-1],[t1,v1,e]=keys[i];if(t<=t1){const k=(Ease[e||'inOut'])((t-t0)/(t1-t0||1));return v0+(v1-v0)*k;}}return keys[keys.length-1][1];},
  // time-warp: speed keys [[t, rate],...] (rate 1 = real time, 1/32 = slow-mo). Returns integrated sim time (piecewise-linear rate).
  sim(keys,t){let s=0;for(let i=0;i<keys.length;i++){const [t0,r0]=keys[i],[t1,r1]=keys[i+1]||[Infinity,r0];if(t<=t0)break;const te=Math.min(t,t1);const rt=r0+(r1-r0)*((te-t0)/(t1-t0||1));s+=(te-t0)*(r0+(isFinite(t1)?rt:r0))/2;if(t<=t1)break;}return s;},
  // point at distance d along a 3D polyline (clamped); returns null past the end when clampEnd=false
  along(path,d,clampEnd=true){if(d<0)d=0;for(let i=0;i<path.length-1;i++){const l=V3.len(V3.sub(path[i+1],path[i]));if(d<=l)return V3.lerp(path[i],path[i+1],d/l);d-=l;}return clampEnd?path[path.length-1].slice():null;},
  pathLen(path){let L=0;for(let i=0;i<path.length-1;i++)L+=V3.len(V3.sub(path[i+1],path[i]));return L;},
  orbit(target,radius,yawDeg,pitchDeg){const y=yawDeg*Math.PI/180,p=pitchDeg*Math.PI/180;return V3.add(target,[Math.sin(y)*Math.cos(p)*radius,Math.sin(p)*radius,Math.cos(y)*Math.cos(p)*radius]);},
  beat(t,bpm,offset=0){return (t-offset)*bpm/60;},
  pulse(t,t0,dur=.25){const k=(t-t0)/dur;return k<0||k>1?0:Math.pow(1-k,2);},
};
if(typeof window!=='undefined')Object.assign(window,{PixelEngine,Geo,Node,Voxels,Lines,V3,M4,Ease,TL,RNG,hash,hex,clamp,smooth});
