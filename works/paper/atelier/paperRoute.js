import * as T from 'three';
import {project} from './spatial.js';
const {PI,max,min}=Math;
const point=node=>new T.Vector3(...node);
const ink='#3a2a23',red='#ad2919',cream='#ffefcb',teal='#115261';
const clamp=T.MathUtils.clamp;
export function paperRoute(marks){
  const m=marks.getContext('2d');
  m.setTransform(2,0,0,2,0,0);m.lineCap=m.lineJoin='round';
  function path(ctx,ps,color,w,dash=[]){
    ctx.beginPath();ps.forEach(([x,y])=>ctx.lineTo(x,y));
    ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();ctx.setLineDash([]);
  }
  function flag(p,end,side=1){
    const [x,y,k]=project(p);
    m.save();m.translate(x,y);m.scale(clamp(k/31,.81,1.12),clamp(k/31,.81,1.12));
    m.rotate(end?.04:-.045);
    m.shadowColor='#372a2044';m.shadowBlur=4;m.shadowOffsetY=3;
    path(m,[[0,1],[0,-72]],ink,4.2);path(m,[[0,1],[0,-72]],cream,1.7);
    m.beginPath();m.arc(0,-1,7,0,2*PI);m.fillStyle=end?teal:red;m.fill();m.lineWidth=2.4;m.strokeStyle=cream;m.stroke();
    m.scale(side,1);
    m.beginPath();m.moveTo(0,-70);m.quadraticCurveTo(25,-74,84,-67);
    m.lineTo(73,-52);m.lineTo(84,-34);m.quadraticCurveTo(52,-39,0,-35);
    m.closePath();m.fillStyle=end?teal:red;m.fill();m.strokeStyle=ink;m.lineWidth=1.2;m.stroke();
    m.shadowColor='transparent';m.strokeStyle=cream;m.lineWidth=.8;m.stroke();
    m.scale(side,1);
    m.font='26px ink';m.textAlign='center';m.fillStyle='#fff3d3';m.fillText(end?'终点':'起点',38*side,-46);
    m.restore();
  }
  const clear=()=>m.clearRect(0,0,1586,992);
  function annotate(nodes,edit,selected=-1,dragging=false){
    clear();if(!nodes)return;
    const pts=nodes.map(point),dots=pts.map(project);
    if(dragging){
      const floor=pts.map(p=>project({...p,y:0}));
      path(m,floor,'#7846299e',2,[3,7]);
      for(let i=0;i<pts.length;i+=6){
        path(m,[floor[i],dots[i]],'#72482894',2.4);
      }
      path(m,dots,ink,13);path(m,dots,cream,10);path(m,dots,red,5);
    }
    const a=dots[0],b=dots.at(-1);
    const near=Math.hypot(a[0]-b[0],a[1]-b[1])<170;
    flag(pts[0],false,near?(a[0]<b[0]?-1:1):a[0]>1310?-1:1);
    flag(pts.at(-1),true,near?(a[0]<b[0]?1:-1):b[0]<235?1:-1);
    if(!edit)return;
    for(let i=0;i<dots.length;i+=11){
      const [x,y]=dots[i];
      m.beginPath();m.arc(x,y,7.4,0,PI*2);m.fillStyle=cream;m.fill();
      m.lineWidth=2.1;m.strokeStyle=teal;m.stroke();
      m.beginPath();m.arc(x,y,3.7,0,PI*2);m.fillStyle='#d99920';m.fill();
    }
    if(selected<0)return;
    const p=pts[selected],[x,y]=dots[selected],under=project({...p,y:0});
    path(m,[under,[x,y-40]],teal,2,[4,4]);
    m.beginPath();m.arc(x,y,11,0,2*PI);m.fillStyle=red;m.fill();m.lineWidth=3;m.strokeStyle=cream;m.stroke();
    path(m,[[x-7,y-30],[x,y-39],[x+7,y-30]],teal,3.5);
    m.save();m.translate(x+17,y-66);m.rotate(-.055);
    m.shadowColor='#362a1955';m.shadowBlur=4;m.shadowOffsetY=2;
    m.fillStyle=cream;m.fillRect(0,0,97,37);
    m.shadowColor='transparent';m.fillStyle=teal;m.font='26px ink';m.fillText(p.y.toFixed(1)+' 米',9,27);m.restore();
  }
  return {clear,annotate};
}

// Use the very same paper projection for the route slip in the 3D ride.
export function routeSlip(canvas){
  const ctx=canvas.getContext('2d');
  let road,points,xy;
  function line(pts,count,color,w){
    ctx.beginPath();for(let i=0;i<count;i++)ctx.lineTo(...pts[i]);
    ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function dot(p,color,r){
    ctx.beginPath();ctx.arc(...p,r,0,2*PI);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle=cream;ctx.lineWidth=3;ctx.stroke();
  }
  return run=>{
    if(run.road!==road){
      road=run.road;
      const paper=road.profile.map(project),xs=paper.map(p=>p[0]),ys=paper.map(p=>p[1]);
      const x=(min(...xs)+max(...xs))/2,y=(min(...ys)+max(...ys))/2;
      const k=min(275/max(1,max(...xs)-min(...xs)),103/max(1,max(...ys)-min(...ys)));
      xy=([a,b])=>[156+(a-x)*k,64+(b-y)*k];points=paper.map(xy);
    }
    ctx.clearRect(0,0,312,128);
    line(points,points.length,teal,5);
    const j=road.profile.findIndex(a=>a.s>run.p.s);
    line(points,j===-1?points.length:j,red,6);
    dot(points[0],red,6);dot(points.at(-1),teal,8);
    dot(xy(project(run.road.at(run.p.s))),'#e0401e',10.5);
  };
}
