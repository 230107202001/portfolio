// Treat a connected set of manufactured pieces as a rigid unit. The ordinary
// pencil sections at each end absorb a dragged displacement smoothly.
import {bench,sheet} from './paperSpace.js';
export function shiftUnit(nodes,index,dx,dy,dz){
  const [x0,x1,z0,z1]=nodes.outside?bench:sheet;
  const ceiling=nodes.outside||nodes.fold?18.5:12.5;
  let a=index,b=index;
  while(nodes[a-1]?.part)a--;
  while(nodes[b+1]?.part)b++;
  for(let i=a;i<=b;i++){
    const [x,y,z]=nodes[i];
    dx=Math.max(x0-x,Math.min(x1-x,dx));
    dy=Math.max(1.15-y,Math.min(ceiling-y,dy));
    dz=Math.max(z0-z,Math.min(z1-z,dz));
  }
  const out=nodes.slice();
  function shift(i,f){
    const [x,y,z]=nodes[i];
    const p=[x+dx*f,y+dy*f,z+dz*f];
    if(nodes[i].part)p.part=nodes[i].part;
    out[i]=p;
  }
  for(let i=a;i<=b;i++)shift(i,1);
  for(const step of [-1,1]){
    const end=step===1?b:a;
    let i=end,d=0;
    const offsets=[];
    while(d<6&&nodes[i+step]&&!nodes[i+step].part){
      const p=nodes[i],q=nodes[i+step];
      d+=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
      offsets.push(d);i+=step;
    }
    offsets.forEach((distance,j)=>{
      const u=Math.min(1,distance/Math.min(6,d));
      if(u<1)shift(end+step*(j+1),1-u*u*(3-2*u));
    });
  }
  for(let i=1;i<out.length;i++){
    const [x,y,z]=out[i],p=out[i-1];
    if(y<1.149||y>ceiling+.001||x<x0-.001||x>x1+.001||z<z0-.001||z>z1+.001||
        Math.hypot(x-p[0],y-p[1],z-p[2])<.015)return nodes;
  }
  return out;
}

export function localBounds(nodes,i){
  let a=i,b=i;
  while(a>0&&!nodes[a-1].part)a--;
  while(b<nodes.length-1&&!nodes[b+1].part)b++;
  return [a,b];
}
