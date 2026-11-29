// Mech — kinematics + coherence helpers so machines are *mechanically true*:
// parts are driven by constraints (never by independent sin() curves), fluids follow ducts, and a checker
// measures interpenetration / joint gaps on every frame (report → check.json).
'use strict';
const Mech = {
  // ---- slider-crank (piston engines, compressors, pumps). theta=0 → TDC. Cylinder axis = +Y, crank centre at origin.
  sliderCrank(theta, R, L){ const cp=[-R*Math.sin(theta), R*Math.cos(theta)]; const pinY=R*Math.cos(theta)+Math.sqrt(L*L-Math.pow(R*Math.sin(theta),2));
    const dx=0-cp[0], dy=pinY-cp[1]; return { pin:[0,pinY], crankPin:cp, rodAngle:Math.atan2(-dx,dy), rodMid:[cp[0]/2,(cp[1]+pinY)/2], rodLen:Math.hypot(dx,dy),
      volFrac:(R+L-pinY)/(2*R) }; },       // volFrac: 0 at TDC … 1 at BDC (swept volume fraction)
  // ---- four-stroke bookkeeping from crank revolutions (2 revs = 1 cycle). stroke: 0 intake,1 compression,2 power,3 exhaust
  fourStroke(revs){ const h=revs*2, f=Math.floor(h); return { stroke:((f%4)+4)%4, p:h-f, cycle:Math.floor(h/4), half:f }; },
  // ---- cam + flat follower. One function defines BOTH the lobe shape and the lift → contact is exact by construction.
  cam(rb=.13, lift=.2, halfWidthDeg=55){ const hw=halfWidthDeg*Math.PI/180;
    const bump=psi=>{ let a=Math.atan2(Math.sin(psi),Math.cos(psi)); return Math.abs(a)>=hw?0:Math.pow(Math.cos(a/hw*Math.PI/2),2); };
    return { rb, lift, bump, radius:psi=>rb+lift*bump(psi),
      // lobe outline (XY polygon, nose along +X) → Geo.extrude(shape, depth)
      shape(n=40){ const s=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, r=rb+lift*bump(a); s.push([Math.cos(a)*r,Math.sin(a)*r]); } return s; },
      // lift for cam rotation `ang` (nose direction angle) when the follower sits in direction `dirAng` from the cam centre
      liftAt(ang, dirAng){ return lift*bump(dirAng-ang); } }; },
  // ---- gears: angle of a driven gear meshing with a driver (external mesh → opposite direction)
  gearAngle(driverAngle, teethDriver, teethDriven, phase=0){ return -driverAngle*teethDriver/teethDriven+phase; },
  // ---- polyline path with arc length (ducts, hoses, rails, trajectories)
  path(pts){ const cum=[0]; for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+V3.len(V3.sub(pts[i],pts[i-1]))); const L=cum[cum.length-1];
    return { pts, length:L, at(s){ s=Math.max(0,Math.min(L,s)); let i=1; while(i<pts.length-1&&cum[i]<s)i++; const k=(s-cum[i-1])/((cum[i]-cum[i-1])||1);
        const p=V3.lerp(pts[i-1],pts[i],k), t=V3.norm(V3.sub(pts[i],pts[i-1])); const n=V3.norm(V3.cross([0,0,1],t)); return {p,t,n}; },
      // point inside a round duct: s along, (u,w)∈[-1,1]² lateral (u in-plane, w depth), r = usable radius
      inDuct(s,u,w,r){ const f=this.at(s); return [f.p[0]+f.n[0]*u*r, f.p[1]+f.n[1]*u*r, f.p[2]+w*r]; } }; },
  // ---- ballistic helpers
  ballistic(p0,v0,g,t){ return [p0[0]+v0[0]*t, p0[1]+v0[1]*t-.5*g*t*t, p0[2]+v0[2]*t]; },
  // closest distance between segments p1-q1 and p2-q2
  segDist(p1,q1,p2,q2){ const d1=V3.sub(q1,p1),d2=V3.sub(q2,p2),r=V3.sub(p1,p2); const a=V3.dot(d1,d1),e=V3.dot(d2,d2),f=V3.dot(d2,r); let s,t;
    if(a<=1e-9&&e<=1e-9) return V3.len(r); if(a<=1e-9){ s=0; t=clamp(f/e); } else { const c=V3.dot(d1,r); if(e<=1e-9){ t=0; s=clamp(-c/a); } else { const b=V3.dot(d1,d2), den=a*e-b*b;
      s=den>1e-9?clamp((b*f-c*e)/den):0; t=(b*s+f)/e; if(t<0){t=0;s=clamp(-c/a);} else if(t>1){t=1;s=clamp((b-c)/a);} } }
    return V3.len(V3.sub(V3.add(p1,V3.mul(d1,s)),V3.add(p2,V3.mul(d2,t)))); },
};

// Stateful particle sim with colliders (debris, sparks, droplets). Deterministic because frames render in order.
class Sim {
  constructor(seed=1){ this.p=[]; this.rng=RNG(seed); this.g=9.8; this.drag=.4; this.ground=null; this.rest=.35; this.fric=.6; this.time=null; }
  emit(pos,vel,o={}){ this.p.push({x:pos.slice(),v:vel.slice(),age:0,life:o.life??2,size:o.size??.2,ramp:o.ramp||['#ffffff'],em:o.em??1,grav:o.grav??1,hot:1,rest:false,drag:o.drag}); }
  burst(pos,n,speed,o={}){ for(let i=0;i<n;i++){ const d=V3.norm([this.rng()-.5,this.rng()-.5,this.rng()-.5]); const s=speed*(.35+this.rng()*.65);
      this.emit(pos,V3.add(V3.mul(d,s),o.bias||[0,0,0]),{...o,life:(o.life??2)*(.6+this.rng()*.6),size:(o.size??.2)*(.6+this.rng()*.7)}); } }
  step(t){ if(this.time===null){this.time=t;return;} let dt=t-this.time; this.time=t; if(dt<=0)return; const sub=Math.max(1,Math.ceil(dt/.02)); dt/=sub;
    for(let k=0;k<sub;k++) for(const q of this.p){ if(q.rest){ q.age+=dt; continue; } q.age+=dt; const dr=Math.exp(-(q.drag??this.drag)*dt);
        q.v=[q.v[0]*dr,q.v[1]*dr-this.g*q.grav*dt,q.v[2]*dr]; q.x=V3.add(q.x,V3.mul(q.v,dt));
        if(this.ground!==null && q.x[1]<this.ground+q.size/2){ q.x[1]=this.ground+q.size/2; if(Math.abs(q.v[1])<1.2){ q.v=[0,0,0]; q.rest=true; } else { q.v=[q.v[0]*this.fric,-q.v[1]*this.rest,q.v[2]*this.fric]; q.bounced=true; } } }
    this.p=this.p.filter(q=>q.age<q.life); }
  draw(vox){ for(const q of this.p){ const k=q.age/q.life, r=q.ramp; const col=r[Math.min(r.length-1,Math.floor(k*r.length))]; vox.push(q.x,q.size*(1-k*.6),col,q.em*(1-k)); } }
}

// Coherence checker. Scenes register collision proxies (capsules) per frame + rules; violations are accumulated.
class MechCheck {
  constructor(){ this.shapes={}; this.rules=[]; this.rep={}; this.frames=0; }
  capsule(name,a,b,r){ (this.shapes[name]||(this.shapes[name]=[])).push([a.length<3?[a[0],a[1],0]:a, b.length<3?[b[0],b[1],0]:b, r]); }
  sphere(name,c,r){ this.capsule(name,c,c,r); }
  forbid(a,b,tol=0){ if(!this.rules.some(r=>r[0]===a&&r[1]===b)) this.rules.push([a,b,tol]); }       // a and b must never overlap
  _rec(key,val,t,kind){ const r=this.rep[key]||(this.rep[key]={kind,max:-Infinity,t:0,bad:0}); if(val>r.max){r.max=val;r.t=t;} if(val>1e-3)r.bad++; }
  joint(name,pA,pB,tol=.02){ const g=V3.len(V3.sub(pA.length<3?[pA[0],pA[1],0]:pA,pB.length<3?[pB[0],pB[1],0]:pB)); this._rec('joint:'+name,g-tol,this._t,'joint gap'); }   // two points that must coincide
  contain(name,violation){ this._rec('contain:'+name,violation,this._t,'outside container'); }            // violation>0 = how far outside
  begin(t){ this._t=t; this.shapes={}; }
  end(t){ this.frames++; for(const [a,b,tol] of this.rules){ const A=this.shapes[a],B=this.shapes[b]; if(!A||!B)continue; let pen=-Infinity;
      for(const s of A)for(const q of B){ pen=Math.max(pen, s[2]+q[2]-Mech.segDist(s[0],s[1],q[0],q[1])); } this._rec('overlap:'+a+'×'+b,pen-tol,t,'penetration'); } }
  report(){ const out=[]; for(const k in this.rep){ const r=this.rep[k]; out.push({rule:k,kind:r.kind,worst:+r.max.toFixed(4),at:+r.t.toFixed(2),badFrames:r.bad,ok:r.max<=1e-3}); } return {frames:this.frames,rules:out,ok:out.every(o=>o.ok)}; }
}
if(typeof window!=='undefined') Object.assign(window,{Mech,Sim,MechCheck});
