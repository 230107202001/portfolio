import {addFrames} from './frames.js';
import {curveOf} from './spatial.js';
import {invalidTerrain,terrainHeight,warpPoint} from './paperSpace.js';
const {min,max,ceil}=Math;
export {pens} from './paint.js';
export function paintBand(nodes,kind,from,to){
  const zones=[];
  for(const z of nodes.zones||[]){
    if(z.to<=from||z.from>=to)zones.push(z);
    else{
      if(z.from<from)zones.push({...z,to:from});
      if(z.to>to)zones.push({...z,from:to});
    }
  }
  if(kind!=='erase')zones.push({kind,from,to});
  zones.sort((a,b)=>a.from-b.from);
  const merged=[];
  for(const z of zones){
    const last=merged.at(-1);
    if(last&&last.kind===z.kind&&z.from-last.to<1e-6)last.to=z.to;
    else if(z.to>z.from+1e-6)merged.push({...z});
  }
  return Object.assign(nodes.slice(),{zones:merged,fold:nodes.fold,outside:nodes.outside});
}
// Re-anchor the paint by control points, not percentage of the new route.
// Splices preserve both ends and interpolate only inside the replaced span.
export function carry(old,next,props={}){
  if(!old||!next||old===next)return next;
  const line=Object.assign(next,{outside:old.outside,fold:old.fold},props);
  if(!old.zones?.length)return line;
  const src=addFrames(curveOf(old),old),dst=addFrames(curveOf(next),next);
  const jump=next.length-old.length;
  let a=0,b=0;
  while(a<old.length&&old[a]===next[a])a++;
  while(b<old.length-a&&old.at(-1-b)===next.at(-1-b))b++;
  const map=u=>{
    if(jump&&a===old.length)return u*dst.nodeU(old.length-1);
    if(jump&&b===old.length)return dst.nodeU(jump)+(1-dst.nodeU(jump))*u;
    const i=src.getUtoTmapping(u)*(old.length-1);
    if(!jump||i<a-1)return dst.nodeU(i);
    if(i>=old.length-b)return dst.nodeU(i+jump);
    const start=max(0,a-1),stop=min(old.length-1,old.length-b);
    const f=(u-src.nodeU(start))/(src.nodeU(stop)-src.nodeU(start)||1);
    return dst.nodeU(start)+(dst.nodeU(stop+jump)-dst.nodeU(start))*f;
  };
  line.zones=old.zones.map(z=>({...z,from:max(0,map(z.from)),to:min(1,map(z.to))}));
  return line;
}
export function folded(line,f){
  if(!line)return {error:'请先画一条轨道'};
  if(line.outside)return {error:'先收起木桌，再折画纸'};
  const next=line.map(p=>warpPoint(warpPoint(p,line.fold,true),f));
  if(line.some((p,i)=>p.part&&p!==next[i]))return {error:'折线经过刚性结构，请换一个方向或移动折痕'};
  carry(line,next,{fold:f.angle?{...f}:null});
  return {nodes:next,error:invalidTerrain(next)};
}
export function across(line,raw,type,atStart){
  if(type==='draw'){
    const nodes=raw.map(([x,y,z])=>[x,y+terrainHeight(x,z),z]);
    nodes.outside=true;
    return nodes;
  }
  const start=line.at(atStart?0:-1),h0=terrainHeight(start[0],start[2]);
  for(let j=0;j<raw.length;j++){
    if(atStart?j>=raw.length-line.length:j<line.length)continue;
    const [x,y,z]=raw[j],h=terrainHeight(x,z);
    const t=min(1,Math.hypot(x-start[0],z-start[2])/5);
    const lift=max(0,1.8+h0-y)*t*t*(3-2*t);
    raw[j]=[x,y-h0+h+lift,z];
  }
  return raw;
}
export function routeFrom(keys,step=.38){
  const curve=curveOf(keys);
  return curve.getSpacedPoints(ceil(curve.getLength()/step)).map(p=>p.toArray());
}
export function shelfRide(){
  // Climb the left ruler, ride across two book spines and the cotton reels,
  // then drop back onto the right side of the sheet.
  const line=routeFrom([[-14,2.3,-6],[-21,4,-4],[-25,6.2,1],[-24,9.6,9],
    [-21,10.4,18],[-17,9.8,24.4],[-9,9.1,24],[-2,8.5,22],[5,8.25,23],
    [15,8.6,25.2],[21,8.2,23.4],[24,7.95,17],[27,6.1,8],[26,4.2,1],
    [20,3.25,-4],[12,2.3,-5],[5,2,-2]]);
  line.outside=true;
  line.zones=[{kind:'brake',from:.80,to:.88}];
  return line;
}
export function incidentRide(kind){
  if(kind==='collision')return routeFrom([[-16,1.8,8],[0,1.8,-2],[9,1.8,-9],
    [15,1.8,-6],[14,1.8,1],[9,1.8,4],[0,1.8,-2],[-13,1.8,-12]]);
  if(kind==='overshoot')return routeFrom([[-19,3,-8],[-12,8,-8],[-7,10,-8],[0,8,-8],[10,3,-8],[19,2,-8]]);
}
