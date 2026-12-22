import {pens} from './paint.js';
import {floorAt} from './paperSpace.js';
const {PI,hypot,min,max}=Math;
const teal='#105965',red='#b32e1b',cream='#fff4d5',ink='#433122',gold='#f9b42d';
export function editInk(view){
  const {ctx:c,project}=view;
  const pencil=document.querySelector('#rail canvas');
  function nib([x,y],source=pencil){
    c.save();
    c.translate(x,y);c.rotate(PI+.83);
    c.shadowColor='#35180866';c.shadowBlur=8;c.shadowOffsetY=6;
    c.drawImage(source,-174,-13.2,174,26.4);c.restore();
  }
  function line(path,color,size=2,dash=[]){
    c.beginPath();c.strokeStyle=color;c.lineWidth=size;c.setLineDash(dash);
    for(const [x,y] of path)c.lineTo(x,y);
    c.stroke();c.setLineDash([]);
  }
  function dot([x,y],color,r,border=cream,b=2){
    c.beginPath();c.arc(x,y,r,0,PI*2);
    c.fillStyle=color;c.fill();c.strokeStyle=border;c.lineWidth=b;c.stroke();
  }
  function label([x,y],text,color=teal,offset=42){
    const {w,h}=view.info;
    c.font='21px ink, serif';c.textAlign='center';c.textBaseline='middle';
    const width=c.measureText(text).width+20;
    const left=max(3,min(w-width-4,x-width/2)),top=y<100?y+20:min(h-40,y-offset-16);
    c.save();c.translate(left+width/2,top+15);c.rotate(-.035);
    c.shadowColor='#30190c69';c.shadowBlur=4;c.shadowOffsetY=2;
    c.fillStyle=cream;c.fillRect(-width/2,-15,width,30);c.shadowColor='transparent';
    c.fillStyle=color;c.fillText(text,0,1);c.restore();
  }
  function flag(p,isEnd,extend,dir){
    const [x,y]=p,col=isEnd?teal:red;
    c.save();c.translate(x,y);c.scale(dir,1);
    c.shadowColor='#38120066';c.shadowBlur=3;c.shadowOffsetY=2;
    line([[0,0],[0,-50]],ink,3.5);line([[0,0],[0,-50]],cream,1.6);
    const pts=[[0,-49],[59,-47],[51,-34],[59,-23],[0,-24],[0,-49]];
    line(pts,cream,1.6);c.fillStyle=col;c.fill();c.shadowColor='transparent';
    c.scale(dir,1);c.fillStyle=cream;c.font='20px ink,serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(isEnd?'终点':'起点',dir*25,-35);
    dot([0,0],col,extend?12:6);
    if(extend){line([[-5,0],[5,0]],cream,2);line([[0,-5],[0,5]],cream,2);}
    c.restore();
  }
  function paint(nodes,points,mode,hot,g,build,curve,lab,end){
    const {w,h}=view.info;
    c.clearRect(0,0,w,h);
    if(nodes?.fold){
      const {at,axis}=nodes.fold;
      const crease=axis==='x'?[[at,.05,-19],[at,.05,15]]:[[-23,.05,at],[23,.05,at]];
      line(crease.map(project),'#b62e22aa',1.85,[6,5]);
    }
    if(build&&curve&&!g?.raw){
      const {from,to,progress}=build;
      const start=min(1,max(0,from+(to-from)*max(0,(progress-.23)/.77)));
      const trace=[];
      const n=max(2,Math.ceil(Math.abs(to-start)*curve.getLength()*4));
      for(let i=0;i<=n;i++){
        const p=curve.getPointAt(min(1,max(0,start+(to-start)*(i/n))));
        trace.push(project([p.x,.04+floorAt(nodes,p.x,p.z),p.z]));
      }
      line(trace,'#a042267a',2.2,[5,5]);
      const tip=curve.getPointAt(start);
      if(progress>.23){
        const pin=project(tip.toArray());
        line([trace[0],pin],teal,1.4,[2,4]);dot(pin,gold,5,cream);
      }
      return;
    }
    const edit=g?.preview;
    const pts=edit?edit.map(project):points;
    if(edit){
      const floor=edit.map(([x,,z])=>project([x,floorAt(nodes,x,z),z]));
      const indices=edit.map((p,i)=>p!==nodes[i]?i:-1).filter(i=>i>=0);
      if(indices.length){
        const a=max(0,indices[0]-1),b=min(pts.length,indices.at(-1)+2);
        line(floor.slice(a,b),teal,1.6,[4,5]);
        for(let i=a;i<b;i+=5)line([floor[i],pts[i]],'#20636db3',1.6);
        line(pts.slice(a,b),cream,8);line(pts.slice(a,b),teal,4);
      }
    }
    if(points.length&&g?.type!=='draw'){
      if(['move','height','patch'].includes(mode)&&!g?.raw){
        let last=pts[0];
        for(let i=1;i<pts.length-1;i++){
          const p=pts[i];
          if(hypot(p[0]-last[0],p[1]-last[1])<86)continue;
          if(hypot(p[0]-pts.at(-1)[0],p[1]-pts.at(-1)[1])<35)continue;
          dot(p,cream,4.2,teal,1.6);last=p;
        }
      }
      const a=pts[0],b=pts.at(-1),near=hypot(a[0]-b[0],a[1]-b[1])<130;
      flag(a,false,mode==='extend',near?(a[0]<b[0]?-1:1):a[0]>w-75?-1:1);
      flag(b,true,mode==='extend',near?(a[0]<b[0]?1:-1):b[0]<75?1:-1);
    }
    if(lab.page==='search'&&lab.preview&&lab.original?.length===nodes.length){
      let peak=0,index=0;
      const original=lab.original.map((p,i)=>{
        const delta=Math.abs(p[1]-nodes[i][1]);
        if(delta>peak){peak=delta;index=i;}
        return project(p);
      });
      if(peak>.1){
        line(original,'#43190696',1.7,[5,5]);
        line([original[index],points[index]],teal,2.1,[2,3]);
        dot(original[index],cream,4.5,teal);
        label(original[index],'原坡高 '+lab.original[index][1].toFixed(1)+' m',teal,32);
      }
    }
    if(end&&end.outcome!=='complete'&&!edit&&!g&&curve){
      const u=(end.s-max(0,end.car-1)*2)/curve.getLength();
      const pos=project(curve.getPointAt(min(1,max(0,u))).toArray());
      const [x,y]=pos;
      c.save();c.translate(x,y);c.rotate(-.24);
      c.beginPath();c.ellipse(0,0,18,13,0,0,PI*2);c.strokeStyle=red;c.lineWidth=2.3;c.stroke();
      c.beginPath();c.ellipse(.5,-1,20,12,.16,.25,PI*1.24);c.stroke();c.restore();
    }
    if(mode==='color'){
      const i=g?.type==='color'?g.end:hot;
      if(i<0||!pts[i])return;
      const {from,to}=lab.band(g?.from??i,g?.to??i);
      const col=pens[lab.pen].color,size=(to-from)*curve.getLength();
      const n=Math.ceil(size*4);
      const strip=Array.from({length:n+1},(_,j)=>project(curve.getPointAt(from+(to-from)*j/n).toArray()));
      line(strip,cream,11);line(strip,col,7);
      dot(strip[0],col,4);dot(strip.at(-1),col,4);
      const pen=document.querySelector('[data-pen="'+lab.pen+'"] canvas');
      label(pts[i],pens[lab.pen].label+' '+size.toFixed(1)+' m',col,47);
      if(pen)nib(pts[i],pen);
      return;
    }
    if(g?.raw){
      const patch=g.type==='patch',stroke=g.path;
      if(patch&&g.end>=0){
        const a=min(g.i,g.end),b=max(g.i,g.end);
        line(points.slice(a,b+1),'#64201387',12);line(points.slice(a,b+1),cream,2,[4,6]);
      }
      line(stroke,cream,7);line(stroke,red,3.3);
      dot(stroke[0],red,6);
      if(patch&&g.end>=0){
        const p=points[g.end];line([stroke.at(-1),p],teal,2,[3,3]);
        dot(p,teal,10);label(p,'松手接回',teal,50);
      }else {
        dot(stroke.at(-1),gold,5,red);
        nib(stroke.at(-1));
      }
      return;
    }
    const i=edit?g.i:hot;
    if(i<0||!pts[i])return;
    const p=(edit||nodes)[i],xy=pts[i];
    const type=edit?g.type:mode;
    if(type==='extend'){dot(xy,'#00000000',16,teal);return;}
    const foot=project([p[0],floorAt(nodes,p[0],p[2]),p[2]]);
    line([foot,xy],teal,1.8,[4,4]);dot(xy,red,8);
    if(type==='height'){
      const [x,y]=xy;line([[x-5,y-17],[x,y-23],[x+5,y-17]],teal,2.6);
      label(xy,'高 '+p[1].toFixed(1)+' m',teal,48);
    }else if(type==='patch')label(xy,'从这里重画');
    else if(edit)label(xy,'X '+p[0].toFixed(1)+'   Z '+p[2].toFixed(1));
    else{
      const [x,y]=xy;
      for(const s of [-1,1]){
        line([[x+s*13,y-4],[x+s*18,y],[x+s*13,y+4]],teal,2.2);
        line([[x-4,y+s*13],[x,y+s*18],[x+4,y+s*13]],teal,2.2);
      }
    }
  }
  return paint;
}
