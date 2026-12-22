// Metres on the flat sheet, the curled sheet and the tabletop. A circular
// bend joins a flat section to a tilted one without a kink at the crease.
const {min,max,hypot,sin,cos,asin,abs}=Math;
const R=5;
export const sheet=[-22,22,-18,14],bench=[-39,39,-19,31];
export const indexOfAxis=f=>f.axis==='x'?0:2;
export const books=[-17,15],spools=[-8,5];
function bend(q,f,back=false){
  if(q<=0||!f.angle)return [q,0];
  const a=f.angle*Math.PI/180, arc=back?R*sin(a):R*a;
  const t=q<arc?(back?asin(q/R):q/R):a;
  const rest=max(0,q-arc)/(back?cos(a):1);
  return [(back?R*t:R*sin(t))+rest*(back?1:cos(t)), R*(1-cos(t))+rest*sin(t)];
}
export function warpPoint(p,fold,back=false){
  if(!fold?.angle)return p;
  const i=indexOfAxis(fold),side=fold.sign;
  const q=side*(p[i]-fold.at);
  if(q<=0)return p;
  const [d,h]=bend(q,fold,back);
  const v=p.slice();
  v[i]=fold.at+side*d;v[1]+=back?-h:h;
  return v;
}
function boxDistance(x,z,cx,cz,rx,rz){
  return hypot(max(0,abs(x-cx)-rx),max(0,abs(z-cz)-rz));
}
export function floorAt(nodes,x,z){
  if(nodes?.fold)return warpPoint([x,0,z],nodes.fold,true)[1]*-1;
  if(!nodes?.outside)return 0;
  for(const u of books)if(!boxDistance(x,z,u,25,7.12,4.55))return 6.21;
  for(const u of spools)if(hypot(x-u,z-23)<3.1)return 6.08;
  if(x< -24&&x> -31.5&&z> -2&&z<12)return .94;
  if(x>24&&x<31&&z> -3&&z<14)return .72;
  return abs(x)<=23.4&&z>=-19.4&&z<=15.4?0:-.1;
}
// Tangent ramps begin before the prop. Pillars end on its actual top.
export function terrainHeight(x,z){
  const ramp=(d,r)=>{const t=min(1,max(0,(d-1.4)/r));return 1-t*t*(3-2*t);};
  const d=min(...books.map(u=>boxDistance(x,z,u,25,7.45,4.95)),...spools.map(u=>hypot(x-u,z-23)-3.1));
  const tools=min(boxDistance(x,z,-29,1,4.8,11),boxDistance(x,z,28,0,4.6,14));
  return max(6.25*ramp(d,9.3),2.12*ramp(tools,5.7));
}
export function blocked(x,z){
  if(hypot(x-30,z+17)<6.6||hypot(x+31,z-17)<6.6)return '绕开装满铅笔的笔筒';
  if(hypot(x+35,z+10)<4.35||hypot(x-33,z-16)<5.15)return '请从颜料罐旁绕过去';
  return '';
}
export function invalidTerrain(line){
  if(!line?.outside&&!line?.fold)return '';
  for(const [x,y,z] of line){
    if(line.outside){
      const why=blocked(x,z);
      if(why)return why;
      if(abs(x)>39.001||z< -19.001||z>31.001)return '已到木桌边缘';
    }
    if(y>18.501)return '高度超过 18.5 米，请调低坡度或折角';
    if(y<floorAt(line,x,z)+1.149)return '离纸面或道具太近，请先抬高这一段';
  }
  return '';
}
