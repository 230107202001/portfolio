export const machines=[
  {kind:'launch',name:'弹簧发射',tip:'铜簧在车尾蓄力，松脱后加速至 9.3 m/s。'},
  {kind:'lift',name:'垂直升降',tip:'整列车驶进吊笼，绞盘将它升高 4.2 米。'},
  {kind:'drop',name:'坠落轨',tip:'锁销退开，整段轨道下坠 4.2 米，底部缓冲。'},
  {kind:'turn',name:'旋转轨',tip:'转盘载着三节车厢转过直角，接入横向轨道。',mirror:true},
  {kind:'switch',name:'分岔道',tip:'换向选择左线或右线，另一股道会封闭。',mirror:true},
  {kind:'tilt',name:'跷跷板',tip:'车头压下杠杆，倾斜桥面与下坡轨道接合。'},
  {kind:'jump',name:'断轨飞跃',tip:'起跳至少 8.7 m/s。试试把限速降到 7 m/s。'}
];
import * as T from 'three';
import {bench,sheet} from './paperSpace.js';

const {PI,cos,sin,hypot,max,min,abs,ceil,sqrt}=Math,{clamp}=T.MathUtils;
const V=(...v)=>new T.Vector3(...v);
const smooth=t=>t*t*(3-2*t);
const g=9.81,travel=4.2,tilt=-PI/7,span=6.2,half=span/2,arm=2;
const throwSpeed=9.1,grade=.43,runup=4.65;
const reach=throwSpeed**2*2*grade/(g*(1+grade**2));
const lifts=new Set(['lift','drop']),moving=new Set(['lift','drop','tilt','turn']);
export const mechanism={travel,span,half,arm,reach,runup,tilt,grade};
const labels=Object.fromEntries(machines.map(x=>[x.kind,x.name]));

// Coordinates in the moving deck's rest frame. A positive yaw tips the nose
// towards +Z. The exact same transform is used by the deck and all three seats.
export function deckFrame(kind,hand,u){
  const yaw=kind==='turn'?hand*u*PI/2:0,pitch=kind==='tilt'?tilt*u:0;
  const y=lifts.has(kind)?(kind==='lift'?1:-1)*u*travel:0;
  return {yaw,pitch,x:half,y,z:0};
}
function onDeck(frame,a){
  const {yaw,pitch,x,y,z}=frame;
  return [x+a*cos(yaw)*cos(pitch),y+a*sin(pitch),z+a*sin(yaw)*cos(pitch)];
}

// Special sections are rigid, but all points remain normal editor XYZ nodes.
// The role flags survive drags; no world-space machine coordinates are saved.
export function attachMachine(nodes,kind,{mirror=false}={}){
  if(!nodes||nodes.length<2)return {error:'先画一条轨道，或试试单件样轨'};
  if(!Object.hasOwn(labels,kind))return {error:'请选择一种机械件'};
  const a=nodes.at(-1),b=nodes.at(-2),dx=a[0]-b[0],dz=a[2]-b[2],r=hypot(dx,dz);
  const slope=(a[1]-b[1])/r;
  if(!Number.isFinite(slope)||abs(slope)>1.12)return {error:'接点太陡，试着在终点续画一小段平轨'};
  const hand=mirror?-1:1,fx=dx/r,fz=dz/r,additions=[];
  const level=max(kind==='drop'?5.95:kind==='tilt'?3.55:1.22,a[1]+slope*1.2);
  const lead=max(2.45+abs(slope)*2.2,sqrt(17*abs(level-a[1]))+abs(slope)*2.2);
  function add(x,y,z){
    const p=[a[0]+fx*(x+lead)-fz*z,level+y,a[2]+fz*(x+lead)+fx*z];
    p.part={machine:kind,kind:null,side:[-fz,0,fx],hand};
    additions.push(p);
  }
  function section(distance,fn,mark,step=.27){
    const n=max(2,ceil(distance/step));
    for(let i=1;i<=n;i++)add(...fn(i/n));
    if(mark)additions.at(-1).part.role=mark;
  }
  section(lead,t=>[lead*(t-1),(a[1]-level)*(1-smooth(t))+slope*lead*t*(1-t)**2,0],'gate');
  additions[0].part.first=true;
  if(moving.has(kind)){
    section(half+arm,t=>[(half+arm)*t,0,0],'pivot');
    section(lifts.has(kind)?travel:kind==='turn'?PI:1,t=>onDeck(deckFrame(kind,hand,t),arm),'release',.13);
    const f=deckFrame(kind,hand,1);
    section(half-arm,t=>onDeck(f,arm+(half-arm)*t),'lip');
    const [x,y,z]=onDeck(f,half);
    if(kind==='tilt'){
      section(2.45,t=>[x+t*2.45,y+Math.tan(tilt)*2.45*t*(1-t/2),0]);
      section(2.25,t=>[x+2.45+t*2.25,y+Math.tan(tilt)*2.45/2,0]);
    }else{
      const runout=kind==='drop'?3.9:4.6;
      section(runout,t=>onDeck(f,half+t*runout));
    }
  }else if(kind==='jump'){
    const h=grade*runup/2;
    section(runup,t=>[runup*t,h*t*t,0],'pivot');
    section(reach,t=>[runup+reach*t,h+grade*reach*t*(1-t),0],'release',.14);
    section(runup,t=>[runup+reach+runup*t,h*(1-t)**2,0]);
    section(.7,t=>[runup*2+reach+.7*t,0,0]);
  }else if(kind==='switch'){
    section(8.5,t=>[8.5*t,0,hand*3.15*smooth(t)],'release');
    section(2,t=>[8.5+t*2,0,hand*3.15]);
  }else{
    section(6.2,t=>[t*6.2,0,0],'release');
    section(1.85,t=>[6.2+t*1.85,0,0]);
  }
  additions.at(-1).part.last=true;
  const ceiling=nodes.outside||nodes.fold?18.5:12.5;
  if(additions.some(([,y])=>y<1.15||y>ceiling))return {error:'高度超出范围，先调整终点高度'};
  const [x0,x1,z0,z1]=nodes.outside?bench:sheet;
  const fits=([x,,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
  if(!additions.every(fits))return {error:'终点前方不够长，换方向或试试单件样轨'};
  return {nodes:nodes.concat(additions),start:nodes.length,end:nodes.length+additions.length-1};
}
export function sampleMachine(kind,opts={}){
  const base=Array.from({length:21},(_,i)=>[-17+i*.4,1.85,0]);
  const {nodes,error}=attachMachine(base,kind,opts);
  if(error)throw new Error(error);
  const [x,y,z]=nodes.at(-1),[x0,,z0]=nodes.at(-2),len=hypot(x-x0,z-z0);
  for(let j=1;j<=15;j++)nodes.push([x+(x-x0)*j*.4/len,y,z+(z-z0)*j*.4/len]);
  for(const i of [0,2]){
    const list=nodes.map(p=>p[i]),mid=(min(...list)+max(...list))/2;
    for(const p of nodes)p[i]-=mid+(i===2?2:0);
  }
  return nodes;
}

export function prepareDevices(road){
  const {curve,length,nodes}=road,list=road.machines=[];
  let piece;
  nodes.forEach((node,i)=>{
    const part=node.part;
    if(!part?.machine)return;
    const d=curve.nodeU(i)*length;
    if(part.first)piece={kind:part.machine,start:d,hand:part.hand,mobile:moving.has(part.machine)};
    if(!piece)return;
    if(part.role)piece[part.role]=d;
    if(part.role==='gate'){
      piece.origin=V(...node);
      piece.side=V(...part.side);
      piece.axis=V(part.side[2],0,-part.side[0]);
    }
    if(part.last){
      piece.end=d;
      if(piece.origin&&piece.release)list.push(piece);
      piece=null;
    }
  });
  if(list.length){
    curve.hasParts=nodes.some(n=>n.part?.kind);
    const gaps=list.filter(m=>m.mobile||m.kind==='jump')
      .map(m=>m.mobile?[m.gate/length,m.lip/length]:[m.pivot/length,m.release/length]);
    if(gaps.length)curve.gapAt=u=>gaps.some(([a,b])=>u>=a&&u<=b);
  }
  return road;
}

export function devicePose(road,s,head){
  for(const m of road.machines||[]){
    if(!m.mobile||head<m.pivot-3||head>m.lip+4)continue;
    const shift=head<m.pivot?head-m.pivot:head>m.release?head-m.release:0;
    const a=arm+shift+(s-head);
    if(a< -half||a>half&&!(s>head&&head<=m.lip))continue;
    const f=deckFrame(m.kind,m.hand,clamp((head-m.pivot)/(m.release-m.pivot),0,1));
    const [x,y,z]=onDeck(f,a);
    const position=m.origin.clone().addScaledVector(m.axis,x).addScaledVector(m.side,z);
    position.y+=y;
    const side=m.side.clone().multiplyScalar(cos(f.yaw)).addScaledVector(m.axis,-sin(f.yaw));
    const dir=m.axis.clone().multiplyScalar(cos(f.yaw)*cos(f.pitch)).addScaledVector(m.side,sin(f.yaw)*cos(f.pitch));
    dir.y=sin(f.pitch);
    // Fade the seat camera's virtual sight line back to the real descent
    // after the seesaw latches. This prevents a one-frame pitch change.
    if(a>half&&head>m.release){
      const u=smooth(clamp((head-m.release)/(m.lip-m.release),0,1));
      position.lerp(road.at(s),u);
      dir.lerp(road.frame(s).dir,u).normalize();
    }
    return {position,side,dir,normal:side.clone().cross(dir)};
  }
  return {position:road.at(s),...road.frame(s)};
}

// Resolve a commanded traction motor as a force. A speed command acts only
// through acceleration, keeping the normal 120 Hz integrator in charge.
function motor(out,cfg,accel,phase){
  const mass=cfg.mass;
  const drive=mass*accel-out.gravity+out.rolling+out.air;
  out.accel=accel;out.total=mass*accel;
  out.chain=max(0,drive);out.stopping=max(0,-drive);out.braking=out.stopping>.1;
  out.driveG=accel/g+sin(out.angle);out.assist=true;out.phase=phase;
}
function govern(out,cfg,v,target,power,damping,label){
  motor(out,cfg,clamp((min(cfg.limit,target)-v)*120,-damping,power),label);
}
function machineDrive(m,cfg,s,v,brake,out){
  const {kind,gate,pivot,release,hand}=m;
  if(kind==='jump'&&s>=pivot&&s<release){
    // Ballistic span. Resolve a launch speed from conserved energy along the
    // design parabola. A short flight falls through the gap before touchdown.
    const dx=(out.x-m.origin.x)*m.axis.x+(out.z-m.origin.z)*m.axis.z-runup;
    const dy=grade*dx*(1-dx/reach);
    const vLaunch2=v*v+2*g*dy;
    const f=clamp((s-pivot)/(release-pivot),0,1);
    out.airborne=true;
    out.miss=vLaunch2<8.699**2&&f>=max(.04,vLaunch2/throwSpeed**2-.015);
    out.rolling=out.air=0;
    out.angle=Math.atan(grade*(1-2*dx/reach));
    // Midpoint slope keeps the energy loss of a 120 Hz integration step
    // below the launch tolerance at the far lip.
    const middle=dx+v*cos(out.angle)/240;
    out.gravity=-cfg.mass*g*sin(Math.atan(grade*(1-2*middle/reach)));
    motor(out,cfg,out.gravity/cfg.mass,'飞跃 · 腾空');
    out.assist=false;
    out.normal[0]=0;out.side[0]=0;
    return;
  }
  if(m.mobile&&s>=pivot-1.0&&s<=release+4.85){
    const onboard=s>=pivot&&s<release;
    const u=clamp((s-pivot)/(release-pivot),0,1);
    const pitch=kind==='tilt'?u*tilt:0;
    // During transfer s tracks the path of the nose. All three cars ride the
    // same rigid cassette, so they do not climb the vertical shaft in series.
    if(s<=release+.9){
      out.angle=pitch;out.normalY=cos(pitch);out.sideY=0;out.curvature=0;
    }
    if(onboard){
      const sign=kind==='lift'?1:kind==='drop'?-1:0;
      const accel=sign<0?8.2:sign>0?4.1:kind==='turn'?3.25:1.72;
      const stop=sign<0?12:accel;
      const cap=sign<0?7:sign>0?2.9:kind==='turn'?2.6:1.1;
      const target=min(cap,sqrt(.16+2*stop*(release-s)));
      out.gravity=-cfg.mass*g*sign;out.rolling=0;
      govern(out,cfg,v,target,accel,stop+.7,sign<0&&v>target?'坠落 · 液压缓冲':labels[kind]+' · 转运');
      if(sign)out.driveG=out.accel/g+sign;
    }
    for(let i=0;i<3;i++){
      // Ease the tail cars off a pitching deck onto the exit slope.
      if((s>release&&s-2*i>=release+.88)||s<pivot&&s-2*i<gate)continue;
      const lever=1-i;
      const rad=v*v/arm/g;
      out.normal[i]=kind==='tilt'?cos(pitch)-(onboard?lever*out.accel/g:0):
        1+(onboard&&lifts.has(kind)?(kind==='lift'?1:-1)*out.accel/g:0);
      out.side[i]=onboard&&kind==='turn'?hand*lever*out.accel/g:0;
      if(onboard&&kind==='turn'&&!i)out.driveG=-rad;
    }
    if(onboard)return;
    if(s>release&&s<release+.92){
      out.gravity=-cfg.mass*g*sin(out.angle);
      // Only release the handbrake interlock once the deck is latched.
      // Recompute the force on the horizontal exit instead of retaining
      // the raw vertical guide's projection from the trailing bogies.
      if(brake){
        motor(out,cfg,(out.gravity-out.rolling-out.air)/cfg.mass-9.6,'手动制动');
        out.assist=false;
      }
    }
  }
  if(brake)return;
  if(kind==='launch'){
    if(s<gate)govern(out,cfg,v,3.4,3.7,7,'发射 · 压簧');
    else if(s<=release)govern(out,cfg,v,9.3,12.8,7,'弹簧发射');
    return;
  }
  if(kind==='switch'){
    govern(out,cfg,v,5.7,4.1,9.2,hand>0?'道岔 · 右线':'道岔 · 左线');
    return;
  }
  if(kind==='jump'){
    if(s<pivot)govern(out,cfg,v,throwSpeed,8.5,8.5,'飞跃 · 弹射');
    else govern(out,cfg,v,7.4,4.8,6.4,'飞跃 · 落地');
    return;
  }
  const target=s<pivot?min(4.8,sqrt(.15+11*(pivot-s))):5.15;
  govern(out,cfg,v,target,4.3,12,s<pivot?labels[kind]+' · 进台':labels[kind]+' · 驶离');
}
function paintDrive(zone,cfg,along,v,out){
  const cap=cfg.limit;
  if(zone.kind==='boost'&&v<cap){
    motor(out,cfg,min((cap-v)*120,out.accel+5.5),'彩铅 · 加速');
  }else if(zone.kind==='brake'&&v>2.2){
    motor(out,cfg,max((2.2-v)*120,min(0,out.accel)-6.5),'彩铅 · 制动');
  }else if(zone.kind==='spring'&&along<=1.4&&v<cap){
    motor(out,cfg,min((cap-v)*120,out.accel+14),'彩铅 · 弹射');
  }
}

export function applyDevices(road,cfg,p,brake,out){
  const {s,v}=p,zones=road.nodes?.zones,list=road.machines;
  out.airborne=out.miss=false;out.magnet=0;
  if(!list?.length&&!zones?.length)return out;
  const m=list?.find(m=>s>=m.start&&s<=m.end);
  if(m)machineDrive(m,cfg,s,v,brake,out);
  if(zones?.length){
    // A motor under the nose must not disable a magnetic clamp under the tail.
    let driveApplied=false;
    for(let i=zones.length-1;i>=0;i--){
      const z=zones[i],a=z.from*road.length,b=z.to*road.length;
      if(z.kind==='magnet'){
        for(let car=0;car<3;car++){
          if(s-car*2>=a&&s-car*2<=b)out.magnet|=1<<car;
        }
      }
      if(!driveApplied&&s>=a&&s<=b&&!brake&&!out.airborne&&!(m?.mobile&&s>=m.pivot-.8&&s<=m.release)){
        paintDrive(z,cfg,s-a,v,out);
        driveApplied=true;
      }
    }
    if((out.magnet&1)&&!brake)out.phase='彩铅 · 磁吸';
  }
  if(!m&&!out.magnet)return out;
  out.high=-Infinity;out.low=Infinity;out.sideG=0;out.ratio=-1;
  out.normalG=out.normal[0];
  for(let i=0;i<3;i++){
    const gy=out.normal[i],gx=abs(out.side[i]),mag=out.magnet&(1<<i);
    const ratio=max(gy/4,gy/(mag?-3:-1.5),gx/(mag?3.7:2.1));
    out.high=max(out.high,gy);out.low=min(out.low,gy);out.sideG=max(out.sideG,gx);
    if(ratio>out.ratio){out.worst=i;out.ratio=ratio;}
  }
  return out;
}
