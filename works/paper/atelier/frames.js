// One local frame for the railheads, seats, ride camera and telemetry.
// A loop cannot use tangent × world-up at vertical tangents. Project the
// entry axle onto the tangent's normal plane through the whole inversion.
import {tinter} from './paint.js';
import * as T from 'three';
const up=new T.Vector3(0,1,0);
const {min,max,floor,PI}=Math;
export const partNames={loop:'立式回环',helix:'螺旋线',roll:'桶滚翻转'};

export function addFrames(curve,nodes){
  const special=nodes.some(p=>p.part);
  curve.hasParts=special;
  if(nodes.zones?.length)curve.tint=tinter(nodes.zones);
  const count=nodes.length-1;
  curve.frameAt=u=>{
    u=max(0,min(1,u));
    const t=curve.getUtoTmapping(u),dir=curve.getTangent(t);
    const side=dir.clone().cross(up);
    let kind=null,roll=0,heading;
    if(special){
      const f=t*count,i=min(count-1,floor(f)),r=f-i;
      const a=nodes[i].part,b=nodes[i+1].part,part=r<.5?a:b;
      if(part){
        kind=part.kind;
        if(kind==='loop'){
          heading=part.side;
          side.fromArray(heading);
          side.addScaledVector(dir,-dir.dot(side));
        }
        if(kind==='roll'){
          // At the exit 2π and 0 coincide. Never interpolate backwards
          // through a full turn between two consecutive roll pieces.
          roll=part.roll;
          if(a?.kind===kind&&b?.kind===kind&&Math.abs(b.roll-a.roll)<PI)roll=a.roll+(b.roll-a.roll)*r;
        }
      }
    }
    if(side.lengthSq()<1e-10){
      side.set(1,0,0);
      if(Math.abs(dir.x)>.95)side.set(0,0,1);
      side.addScaledVector(dir,-side.dot(dir));
    }
    side.normalize();
    if(roll)side.applyAxisAngle(dir,roll);
    const normal=side.clone().cross(dir).normalize();
    return {dir,normal,side,kind,heading,roll};
  };
  // Inverse of getUtoTmapping: a control point's fraction of the rail's
  // true 3D arc length. Required to reveal only an edited segment.
  const lengths=curve.getLengths();
  curve.nodeU=i=>{
    const f=max(0,min(1,i/count))*(lengths.length-1),a=floor(f);
    return (lengths[a]+(f-a)*((lengths[a+1]??lengths[a])-lengths[a]))/lengths.at(-1);
  };
  return curve;
}
