import {shiftUnit,localBounds} from './partEdit.js';
import {base,smoothPath} from './spatial.js';

const span=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const valid=points=>Array.isArray(points)&&points.length>=2&&points.every(
  p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
const indexOK=(nodes,i)=>Number.isInteger(i)&&i>=0&&i<nodes.length;
// Lift and drop carriages travel vertically. Their factory guide points
// intentionally overlap in plan view and stay rigid during a pencil edit.
const spaced=path=>path.every((p,i)=>i===0||span(p,path[i-1])>.025||
  (p.part?.machine&&path[i-1].part?.machine&&Math.abs(p[1]-path[i-1][1])>.025));
const ease=t=>t*t*(3-2*t);
function mileage(path){
  const d=[0];
  for(let i=1;i<path.length;i++)d.push(d[i-1]+span(path[i-1],path[i]));
  return d;
}

// Spread a small pointer-to-pin offset over a few samples. Snapping only
// the first sample can produce a tiny hairpin when starting behind a pin.
function snap(path,anchor,atEnd){
  const start=atEnd?path.length-1:0,step=atEnd?-1:1;
  const dx=anchor[0]-path[start][0],dz=anchor[2]-path[start][2];
  if(!dx&&!dz)return;
  const range=Math.min(2,Math.max(.8,Math.hypot(dx,dz)*2));
  let d=0;
  for(let i=start;i+step>=0&&i+step<path.length;i+=step){
    const w=1-ease(d/range);
    d+=span(path[i],path[i+step]);
    path[i][0]+=dx*w;
    path[i][2]+=dz*w;
    if(d>=range)break;
  }
}

function stroke(raw,start,end){
  if(!valid(raw))return null;
  const y=start?.[1]??base;
  const path=raw.map(([x,,z])=>[x,y,z]);
  if(start)snap(path,start,false);
  if(end)snap(path,end,true);
  const result=smoothPath(path);
  if(!result||!spaced(result))return null;
  return result.map(([x,,z])=>[x,y,z]);
}

export function drawPath(raw){
  return stroke(raw);
}

export function extendPath(nodes,raw,atStart=false){
  if(!valid(nodes))return null;
  const addition=stroke(raw,atStart?nodes[0]:nodes.at(-1));
  if(!addition)return null;
  const extra=addition.slice(1);
  return atStart?extra.reverse().concat(nodes):nodes.concat(extra);
}

export function replacePath(nodes,i,j,raw){
  if(!valid(nodes)||!valid(raw)||!indexOK(nodes,i)||!indexOK(nodes,j)||i===j)return null;
  if(nodes.slice(Math.min(i,j),Math.max(i,j)+1).some(p=>p.part))return null;
  if(i>j){
    [i,j]=[j,i];
    raw=raw.slice().reverse();
  }
  const patch=stroke(raw,nodes[i],nodes[j]);
  if(!patch)return null;

  // Transfer the old elevation profile by fraction of the distance traveled
  // on the paper, independent of drawing speed or direction.
  const old=mileage(nodes.slice(i,j+1)),fresh=mileage(patch);
  const scale=old.at(-1)/fresh.at(-1);
  let k=1;
  for(let n=1;n<patch.length-1;n++){
    const s=fresh[n]*scale;
    while(k<old.length-1&&old[k]<s)k++;
    const t=(s-old[k-1])/(old[k]-old[k-1]||1);
    patch[n][1]=nodes[i+k-1][1]*(1-t)+nodes[i+k][1]*t;
  }
  return nodes.slice(0,i+1).concat(patch.slice(1,-1),nodes.slice(j));
}

export function movePoint(nodes,index,dx,dz,radius=4){
  if(!valid(nodes)||!indexOK(nodes,index)||![dx,dz,radius].every(Number.isFinite)||radius<=0)return null;
  if(!dx&&!dz)return nodes;
  // Distance along the line keeps the other branch of a crossing still.
  // Shorten the brush on either side when a fixed endpoint is nearby.
  if(nodes[index].part)return shiftUnit(nodes,index,dx,0,dz);
  const [a,b]=localBounds(nodes,index);
  const d=mileage(nodes),center=d[index];
  const result=nodes.map((p,i)=>{
    if(i!==index&&(i<=a||i>=b))return p;
    const reach=Math.min(radius,i<index?center-d[a]:d[b]-center);
    const gap=Math.abs(d[i]-center);
    if(i!==index&&gap>=reach)return p;
    const w=i===index?1:1-ease(gap/reach);
    return [p[0]+dx*w,p[1],p[2]+dz*w];
  });
  return spaced(result)?result:null;
}
