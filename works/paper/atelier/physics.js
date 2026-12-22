import * as T from 'three';
import {curveOf} from './spatial.js';
import {addFrames,partNames} from './frames.js';
import {prepareDevices,applyDevices} from './devices.js';
import {floorAt} from './paperSpace.js';
export {example,challenge,valley} from './spatial.js';
const {abs,sqrt,min,max,floor,asin}=Math;
const {clamp}=T.MathUtils;
export const G=9.81, STEP=1/120, PITCH=2;
export const limits={top:4, bottom:-1.5, side:2.1};
export const standard={mass:720,chain:4.5,roll:.010,limit:10};
// Equivalent stroke of the station's arrestor. At 9.8 m/s² it can absorb a
// 10.5 m/s arrival. Faster trains leave the station with residual kinetic energy.
export const station={stroke:5.625,brake:9.8};

const lerp=(a,b,u)=>a+(b-a)*u;

// Conservative centreline test on 30 cm samples. Ignore neighbours along
// the same rail, animated machinery and the seam of a tangent return. A 3D
// spatial hash keeps grade-separated crossings cheap even on long drawings.
function crossing({profile,curve,length,tangent}){
  const bins=new Map(),width=1.35;
  const key=(x,y,z)=>x+4096*y+16777216*z;
  const closed=curve.getPoint(0).distanceTo(curve.getPoint(1))<1.1 &&
    tangent(0).dot(tangent(length))>.8;
  let first=null;
  for(const b of profile){
    if(curve.gapAt?.(b.s/length))continue;
    const x=floor(b.x/width),y=floor(b.y/width),z=floor(b.z/width);
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
      const adjacent=bins.get(key(i,j,k));
      if(!adjacent)continue;
      for(const a of adjacent){
        if(b.s-a.s<5||closed&&length-b.s+a.s<5)continue;
        if(first&&a.s>first.s+width)break;
        const distance=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
        if(distance>=width*width)continue;
        if(!first||a.s<first.s-width||distance<first.clearance**2){
          first={s:a.s,other:b.s,clearance:sqrt(distance)};
        }
      }
    }
    const h=key(x,y,z);
    if(!bins.has(h))bins.set(h,[]);
    bins.get(h).push(b);
  }
  return first;
}

// One displacement coordinate for a three-car train. Project gravity onto each
// car's own tangent, keeping both orthogonal components of curvature for loads.
export function makeCourse(stroke){
  const curve=addFrames(curveOf(stroke),stroke),length=curve.getLength();
  if(stroke.fold||stroke.outside)curve.floorAt=(x,z)=>floorAt(stroke,x,z);
  const N=Math.ceil(length/.05),ds=length/N;
  const first=curve.getPointAt(0),last=curve.getPointAt(1);
  const startDir=curve.getTangentAt(0),endDir=curve.getTangentAt(1);
  const tangent=s=>curve.getTangentAt(clamp(s/length,0,1));
  // Outside the itinerary only the rear bogies and camera look-ahead
  // need a tangent extension. The passenger never loops to another path.
  const at=s=>s<0?first.clone().addScaledVector(startDir,s):
    s>length?last.clone().addScaledVector(endDir,s-length):curve.getPointAt(s/length);
  const frame=s=>curve.frameAt(s/length);
  const nodes=[];
  function point(s){
    const center=at(s),{dir,side,normal,kind}=frame(s);
    const delta=tangent(s+.7).sub(tangent(s-.7)).multiplyScalar(1/1.4);
    return {dy:dir.y,y:center.y,ny:normal.y,sy:side.y,kind,kv:delta.dot(normal),kx:delta.dot(side),x:center.x,z:center.z};
  }
  // Index from -4 m, so no interpolation at the closure between trailing cars.
  const pre=Math.ceil((PITCH*2+.3)/ds);
  for(let i=-pre;i<=N+1;i++)nodes.push(point(i*ds));
  const spacing=PITCH/ds;
  function collect(i,a){
    const j=floor(i),l=nodes[j],r=nodes[j+1],f=i-j;
    a.dy=lerp(l.dy,r.dy,f);a.y=lerp(l.y,r.y,f);
    a.kv=lerp(l.kv,r.kv,f);a.kx=lerp(l.kx,r.kx,f);
    a.x=lerp(l.x,r.x,f);a.z=lerp(l.z,r.z,f);
    a.ny=lerp(l.ny,r.ny,f);a.sy=lerp(l.sy,r.sy,f);
    a.kind=f<.5?l.kind:r.kind;
  }
  const cars=[{},{},{}];
  function read(s){
    const i=s/ds+pre;
    for(let k=0;k<3;k++)collect(i-k*spacing,cars[k]);
    return cars;
  }
  const meanHeight=[],profile=[];
  let peak=null,highest=-Infinity,peakIndex=0;
  for(let j=0;j<=N;j++){
    const s=j*ds,[a,b,c]=read(s);
    const y=(a.y+b.y+c.y)/3;
    meanHeight.push(y);
    // The first significant high point releases the train, never the tallest
    // point in a later hill. Ignore tiny ripples in the station approach.
    if(peak===null && s<=36){
      if(y>highest){highest=y;peakIndex=j;}
      if(peakIndex*ds>=5&&highest-y>.17)peak=peakIndex*ds;
    }

    if(j%6===0||j===N)profile.push({s,y:a.y,x:a.x,z:a.z});
  }
  const firstPart=stroke.findIndex(p=>p.part);
  const poweredStart=firstPart<0?length:Math.max(1,curve.nodeU(firstPart)*length);
  const release=min(length,poweredStart,peak??(highest-meanHeight[0]>.4?clamp(peakIndex*ds,6,36):8));
  const road=prepareDevices({curve,length,at,tangent,frame,read,release,profile,nodes:stroke});
  road.collision=crossing(road);
  return road;
}

export function initial(){return {s:0,v:0,t:0,outcome:'running',car:0,peakG:-Infinity,lowG:Infinity,sideG:0,peakSpeed:0};}
function fields(){return {normal:[0,0,0],side:[0,0,0]};}
export function forces(road,cfg,p,brake=false,out=fields()){
  const cars=road.read(p.s),lead=cars[0],v=p.v,v2=v*v,m=cfg.mass;
  const slope=(cars[0].dy+cars[1].dy+cars[2].dy)/3;
  const gravity=-m*G*slope;
  // Rolling resistance is a simple game coefficient. Aerodynamic drag uses
  // 0.5 * rho * CdA = 0.72 kg/m. Lift has a finite force and speed set point.
  const rolling=m*G*cfg.roll,air=.72*v2;
  const free=gravity-rolling-air;
  // The optional drive on the three special pieces is a powered rail.
  // It supplies or removes real force, never teleports the train or sets v.
  const kind=lead.kind||cars[1].kind||cars[2].kind;
  const assist=!!kind&&cfg.assist!==false&&!brake;
  const lift=p.s<road.release&&!brake;
  const target=assist?min(cfg.limit,clamp(cfg.chain+1.5,4,7)):cfg.chain;
  const chain=assist||lift?clamp(m*min(3.6,(target-v)/STEP)-free,0,assist?14500:9300):0;
  const trim=clamp(free+chain-m*((assist?target:cfg.limit)-v)/STEP,0,(assist?14:7)*m);
  const manual=brake?m*9.6:0;
  const stopping=max(trim,manual),total=free+chain-stopping;
  let high=-Infinity,low=Infinity,side=0,worst=0,ratio=-1;
  for(let i=0;i<3;i++){
    const car=cars[i];
    const gy=(car.kind?car.ny:sqrt(max(0,1-car.dy**2)))+v2*car.kv/G;
    const gx=car.sy+v2*car.kx/G;
    out.normal[i]=gy;out.side[i]=gx;
    high=max(high,gy);low=min(low,gy);side=max(side,abs(gx));
    const r=max(gy/limits.top,gy/limits.bottom,abs(gx)/limits.side);
    if(r>ratio){ratio=r;worst=i;}
  }
  Object.assign(out,{s:p.s,v,t:p.t,angle:asin(clamp(lead.dy,-1,1)),curvature:lead.kv,
    normalG:out.normal[0],normalY:lead.ny,sideY:lead.sy,kind:lead.kind,assist,driveG:total/(m*G)+lead.dy,braking:stopping>.1,
    x:lead.x,z:lead.z,height:lead.y,gravity,rolling,air,chain,stopping,total,accel:total/m,
    high,low,sideG:side,ratio,worst,phase:brake?'手动制动':assist?partNames[kind]+(trim>.1?' · 控速':' · 助力'):trim>.1?'限速制动':lift?'链条牵引':slope<-.018?'下坡滑行':slope>.018?'惯性爬升':'自由滑行'});
  return applyDevices(road,cfg,p,brake,out);
}
function judge(p,f,brake,road){
  // Keep the applicable limit with each peak, even after the train has
  // left a magnetic strip. The lateral and vertical peaks may be on different cars.
  if(f.low<p.lowG&&(f.magnet||p.lowCap))p.lowCap=f.magnet&(1<<f.normal.indexOf(f.low))?-3:limits.bottom;
  if(f.sideG>p.sideG&&(f.magnet||p.sideCap))p.sideCap=f.magnet&(1<<f.side.findIndex(v=>abs(v)===f.sideG))?3.7:limits.side;
  p.peakG=max(p.peakG,f.high);p.lowG=min(p.lowG,f.low);p.sideG=max(p.sideG,f.sideG);
  p.peakSpeed=max(p.peakSpeed,p.v);
  if(f.miss){p.outcome='gap';p.car=1;}
  else if(road.collision && p.s>=road.collision.s){p.outcome='collision';p.car=1;}
  else if(f.ratio>1){
    p.car=f.worst+1;
    const gy=f.normal[f.worst],gx=abs(f.side[f.worst]),mag=f.magnet&(1<<f.worst);
    p.outcome=gx/(mag?3.7:limits.side)>=max(gy/limits.top,gy/(mag?-3:limits.bottom))?'side':gy>limits.top?'high':'low';
  }else if(p.s>=road.length){
    const stop=p.v*p.v/(2*station.brake);
    p.outcome=stop>station.stroke?'overshoot':'complete';
    if(p.outcome==='overshoot')p.stopDistance=stop;
  }
  else if(p.v<.0001&&f.accel<=0)p.outcome=brake?'braked':'stalled';
  else if(p.t>=90)p.outcome='timeout';
}
// Both the forward projection and the actual train use this exact step and
// the same trigger order, including the final fraction of a step at the line.
export function advance(road,cfg,p,brake=false,f=fields()){
  if(p.outcome!=='running')return forces(road,cfg,p,brake,f);
  forces(road,cfg,p,brake,f);
  const a=f.accel;
  let dt=a<0?min(STEP,p.v/-a):STEP;
  let ds=max(0,p.v*dt+.5*a*dt*dt);
  const target=road.collision?.s??road.length;
  if(p.s+ds>=target){
    ds=max(0,target-p.s);
    dt=ds>0?2*ds/(p.v+sqrt(max(0,p.v*p.v+2*a*ds))):0;
    p.s=target;
  }else p.s+=ds;
  p.v=max(0,p.v+a*dt);p.t+=dt;
  forces(road,cfg,p,brake,f);judge(p,f,brake,road);
  return f;
}
function log(p,f){return {s:p.s,v:p.v,y:f.height,t:p.t,high:f.high,low:f.low,side:f.sideG};}
export function forecast(road,cfg,now=initial(),brake=false){
  const p={...now},f=forces(road,cfg,p,brake),line=[log(p,f)];
  while(p.outcome==='running'){
    advance(road,cfg,p,brake,f);
    if(p.outcome!=='running'||p.s-line.at(-1).s>=.35)line.push(log(p,f));
  }
  return {end:p,line,final:f};
}
export function createRun(road,cfg){
  const p=initial(),f=forces(road,cfg,p),trail=[log(p,f)];
  let future=forecast(road,cfg,p),braking=false,lastPrediction=0;
  function step(b){
    if(p.outcome!=='running')return;
    advance(road,cfg,p,b,f);
    if(p.s-trail.at(-1).s>.28||p.outcome!=='running')trail.push(log(p,f));
    if(p.outcome!=='running'||braking!==b||p.t-lastPrediction>.24){
      future=forecast(road,cfg,p,b);
      lastPrediction=p.t;
    }
    braking=b;
  }
  return {p,f,trail,road,cfg,step,get future(){return future;},get braking(){return braking;}};
}
