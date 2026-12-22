import {floorAt} from './paperSpace.js';
import * as T from 'three';
import {shiftUnit,localBounds} from './partEdit.js';
const {hypot,ceil,floor,min,max,exp,sqrt}=Math;
const {clamp}=T.MathUtils;
// The paper is a calibrated perspective view of the ride. All strokes are
// picked on the 1.8 m plane. Heights can then change without moving x or z.
export const base=1.8, width=1586, height=992;
const X=width/2,Y=483,F=1590,D=52,S=.513,C=sqrt(1-S*S);
let deskZoom=1;
const V=p=>new T.Vector3(...p);
export function paperCamera(){
  const cam=new T.PerspectiveCamera(2*Math.atan(height/2/F)*180/Math.PI,width/height,.1,150);
  cam.position.set(0,base+D*S,D*C);
  cam.lookAt(0,base,0);cam.setViewOffset(width,height,0,height/2-Y,width,height);
  cam.updateMatrixWorld();
  return cam;
}
export function project({x,y,z}){
  const dy=y-base,k=deskZoom*F/(D-z*C-dy*S);
  return [X+x*k,Y+(z*S-dy*C)*k,k];
}
// Newly drawn desk ink always uses its original scale. Wider or taller
// models from the 3D board are framed on return, without changing their XYZ.
export function fitDesk(camera,nodes){
  deskZoom=1;
  let zoom=1;
  for(const node of nodes||[]){
    const [x,y]=project(V(node));
    zoom=min(zoom,(X-115)/Math.abs(x-X),y<Y?(Y-172)/(Y-y):(732-Y)/(y-Y));
  }
  deskZoom=zoom;
  if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
}
export function unproject([x,y]){
  const z=(y-Y)*D/(F*S+(y-Y)*C);
  return [(x-X)*(D-z*C)/F,base,z];
}
export function curveOf(nodes){
  const curve=new T.CatmullRomCurve3(nodes.map(V),false,'centripetal');
  curve.arcLengthDivisions=max(500,nodes.length*9);
  return curve;
}
// Resample in order of travel (including strokes going left or folding back).
// Pin both ends and smooth only local pen jitter. No station or return is added.
function even(path,step=.43){
  const dist=[0];
  for(let i=1;i<path.length;i++)dist.push(dist.at(-1)+hypot(...path[i].map((v,k)=>v-path[i-1][k])));
  const len=dist.at(-1),n=min(1800,max(4,ceil(len/step)));
  if(!Number.isFinite(len)||len<1.1)return null;
  let j=1;
  const out=[path[0]];
  for(let i=1;i<n;i++){
    const s=len*i/n;
    while(dist[j]<s)j++;
    const t=(s-dist[j-1])/(dist[j]-dist[j-1]);
    out.push(path[j].map((x,k)=>x*t+path[j-1][k]*(1-t)));
  }
  out.push(path.at(-1));
  return out;
}
export function inkPath(ink){
  return smoothPath(ink.map(unproject));
}
export function smoothPath(raw){
  let path=even(raw);
  if(!path)return null;
  for(let pass=0;pass<6;pass++){
    const prev=path;
    path=path.map((p,i)=>i===0||i===path.length-1?p:p.map((a,k)=>(2*a+prev[i-1][k]+prev[i+1][k])*.25));
  }
  return even(path);
}
export function raise(nodes,index,offset,limitPage=true){
  if(nodes[index].part)return shiftUnit(nodes,index,0,offset,0);
  const [start,end]=localBounds(nodes,index);
  const result=nodes.slice();
  const ceil=nodes.fold||nodes.outside?18.5:12.5;
  const change=clamp(offset,-nodes[index][1]+floorAt(nodes,nodes[index][0],nodes[index][2])+1.15,ceil-nodes[index][1]);
  for(const sign of [1,-1]){
    let d=0;
    for(let i=index;i>=start&&i<=end;i+=sign){
      const [x,y,z]=nodes[i];
      if(i!==index){
        const q=nodes[i-sign];
        d+=hypot(x-q[0],z-q[2]);
      }
      if(d>16)break;
      // Clamp to the top of the usable page in perspective.
      const maxY=base+(F*z*S+(Y-157)*(D-z*C))/(F*C+(Y-157)*S);
      // Interior edits taper to zero at the two pencil marks.
      const edge=sign<0?i-start:end-i,span=sign<0?index-start:end-index;
      const u=span?min(1,edge/min(span,14)):1;
      const h=clamp(y+change*exp(-d*d/32)*u*u*(3-2*u),floorAt(nodes,x,z)+1.15,limitPage?min(ceil,max(y,maxY)):ceil);
      result[i]=[x,h,z];
    }
  }
  return result;
}
export function closest(nodes,point){
  let best=Infinity,index=0;
  nodes.forEach((p,i)=>{
    const [x,y]=project(V(p)),d=hypot(x-point[0],y-point[1]);
    if(d<best){best=d;index=i;}
  });
  return {index,distance:best};
}
function preset(keys){
  const curve=curveOf(keys);
  return curve.getSpacedPoints(ceil(curve.getLength()/.42)).map(p=>p.toArray());
}
export const example=preset([
  [-15.4,1.8,10.4],[-12,2.7,8.8],[-6,7.6,4.6],[-2.8,8.35,4.2],
  [1.2,6.9,6.5],[6.4,2.75,10.1],[11.2,1.95,10.1],[15.6,2.15,6.7],
  [16.2,2.65,1.5],[12.2,3.65,-3.5],[6.2,3.35,-3.6],
  [-4.6,1.75,4.25],[-10,1.8,4.1],[-16.8,2.2,-.5],[-17.5,2.65,-7],
  [-12,3,-12],[-4,2.4,-13],[4.5,1.8,-9.4]
]);
export const challenge=preset([
  [-14,1.8,10],[-10,3.7,6.7],[-7,4.3,2],[-5,2.3,-2],[-.5,1.8,-4],
  [4,4,-2],[8.5,7.9,4],[13,8.1,6],[17,4,1],[18,1.8,-7]
]);
export const valley=preset([
  [-15,1.8,10],[-12,3.7,6],[-7,8.3,2],[-3,9.1,1],
  [1,7,2],[6,2,4],[8.3,1.8,5],[10.5,3.15,5.7],[14,4.55,5.5],
  [18,3.4,1],[17.5,2.5,-6],[12.5,1.8,-10]
]);
