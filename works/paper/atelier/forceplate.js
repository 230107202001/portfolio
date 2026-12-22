// Side elevation in the local vertical plane. Forces use a shared pixels/g
// scale. Broken leaders point to tips; they are not part of the vectors.
const W=308,H=145,X=154,Y=69,stock='#fff3d9',ink='#393a38';
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));

function chassis(c){
  const shape=(s,fill,stroke=ink,w=1.1)=>{
    const p=new Path2D(s);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
  };
  function dot(x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  // Rubber running wheels, clamping rollers and the slotted bolster beneath.
  shape('M-40 4H39L35 10H-36Z','#474443');
  for(const x of [-27,27]){
    c.save();c.translate(x,0);
    shape('M-10 9 L-6 25 H6 L10 9Z','#b6a991');
    for(const [a,b,r] of [[-5,13,4.9],[5,13,4.9],[0,24,3.8]]){
      dot(a,b,r,ink);dot(a,b,r*.62,stock);dot(a,b,r*.27,'#746454');
    }
    shape('M-5 13H5L0 24Z','#d2b889',ink,.9);
    for(const [a,b] of [[-5,13],[5,13],[0,24]])dot(a,b,1.28,ink);
    c.restore();
  }
  // High upholstered bucket seats, lap bar and paper-thin brass handles.
  for(const offset of [-32,1]){
    c.save();c.translate(offset,0);
    shape('M2 0L-7-28Q-8-34-2-34H2L10-9L24-8L26 1Z','#174350');
    shape('M-6-28Q-5-32-2-32L2-32 5-24 0-21Z','#60848a',stock,.8);
    shape('M1-19L7-4 23-5',null,'#b9cbbf',1.5);
    shape('M24-1L23-14Q22-19 19-18L9-13',null,ink,3.9);
    shape('M24-1L23-14Q22-19 19-18L9-13',null,'#eda739',1.8);
    shape('M8-13L13-15',null,'#303235',4.6);
    c.restore();
  }
  shape('M-46-9L-41-12L-31-10L-25-4L-10-4L-7-9L0-9L5-4L22-4L28-10Q41-15 47-5L43 6L34 9L-38 9Z','#bf4029');
  shape('M-42-7L-35-7L-29 1L27 1L34-6L43-7L40-2L35-2L29 4L-32 4Z','#f8c44f','#ffe6a2',.75);
  shape('M-38 7H34L41 4',null,'#64291d',1.6);
  shape('M-45-8L-39-9L-36-9 M30-9L36-11L43-8',null,stock,1.2);
  for(const x of [-36,-8,7,36])dot(x,4,1.1,'#fff3b7');
}

function rails(c,curvature){
  // Height is measured from the contact chord joining the two wheel assemblies.
  const k=clamp(curvature,-.5,.5)/50;
  const y=x=>19+(27*27-x*x)*k/2;
  const f=c.createLinearGradient(-140,0,140,0);
  for(const [s,alpha] of [[0,0],[.14,.33],[.32,.88],[.68,.88],[.86,.33],[1,0]])f.addColorStop(s,'rgba(45,49,56,'+alpha+')');
  c.strokeStyle=f;
  for(const [off,w] of [[-1.3,1.45],[1.1,.9],[10,1.25],[12,.7]]){
    c.lineWidth=w;c.beginPath();
    for(let x=-140;x<=140;x+=4)c.lineTo(x,y(x)+off);
    c.stroke();
  }
  c.lineWidth=.8;c.beginPath();
  for(let x=-138;x<138;x+=15){
    const d=x*k*9;
    c.moveTo(x,y(x)+1.4);c.lineTo(x+d,y(x+d)+10);c.lineTo(x+15,y(x+15)+1.4);
  }
  c.stroke();
}

export function drawPlate(canvas,sample){
  if(canvas.width!==2*W)canvas.width=2*W;
  if(canvas.height!==2*H)canvas.height=2*H;
  const c=canvas.getContext('2d');
  c.save();c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H);
  c.lineCap='round';c.lineJoin='round';
  // In a loop the train travels backwards at the top. During a roll,
  // project the local upright axis onto the vertical plane of travel.
  const climb=sample.angle||0;
  const a=sample.kind==='loop'?Math.atan2(Math.sin(climb),sample.normalY):climb;
  const bank=sample.kind==='roll'?clamp(sample.normalY/Math.max(.01,Math.cos(a)),-1,1):1;
  const s=Math.sin(a),q=Math.cos(a);
  const n=sample.normalG??1,d=sample.driveG||0;
  c.save();
  c.translate(X,Y);c.rotate(-a);
  c.scale(1,bank);
  rails(c,sample.curvature||0);
  chassis(c);
  c.restore();
  // Give each force the same origin. A negative normal represents the keeper
  // wheels holding the train against the track at a crest.
  const normalSide=-1,weightSide=1;
  const vectors=[{x:0,y:1,name:'重力',hue:'#b43923',sx:weightSide,ly:124}];
  if(Math.abs(n*bank)>.001)vectors.push({x:-s*n*bank,y:-q*n*bank,name:'法向',hue:'#146552',sx:normalSide,ly:q*n*bank>0?15:124});
  if(d!==0)vectors.push({x:d*q,y:-d*s,name:'沿轨',
    hue:'#234d84',sx:Math.sign(d),ly:clamp(69-47*s*Math.sign(d),37,102)});
  const scale=Math.min(52,...vectors.map(v=>Math.min(59/Math.abs(v.y),87/Math.abs(v.x))));
  const overlap=q*n*bank<0&&Math.abs(s)<.13;
  vectors.sort((a,b)=>Math.hypot(b.x,b.y)-Math.hypot(a.x,a.y));
  const broadForce=overlap?vectors.find(v=>v.name==='法向'||v.name==='重力'):null;
  for(const v of vectors){
    const m=Math.hypot(v.x,v.y);
    const len=m*scale,dx=v.x/m,dy=v.y/m;
    v.len=len;v.angle=Math.atan2(dy,dx);v.px=X+len*dx;v.py=Y+len*dy;
    const side=v.sx,mark=X+side*99;
    c.save();
    c.beginPath();c.moveTo(v.px,v.py);
    if(v.name==='法向'&&v.x>0)c.lineTo(v.px+2,v.ly);
    c.lineTo(mark-side*12,v.ly);c.lineTo(mark,v.ly);
    c.strokeStyle=stock;c.lineWidth=2.4;c.stroke();
    c.lineWidth=1;c.setLineDash([3,2]);c.strokeStyle=v.hue;c.stroke();
    c.font='600 13px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textBaseline='middle';c.textAlign=side>0?'left':'right';
    c.lineWidth=3;c.setLineDash([]);c.strokeStyle=stock;
    c.strokeText(v.name,mark+side*5,v.ly+.5);
    c.fillStyle=v.hue;c.fillText(v.name,mark+side*5,v.ly+.5);
    c.restore();
  }
  for(const v of vectors){
    c.save();c.translate(X,Y);c.rotate(v.angle);
    const broad=v===broadForce;
    const l=v.len,h=Math.min(broad?10:8,l*.65),wing=(broad?.72:.52)*h;
    const w=broad?6.4:2.45;
    c.beginPath();c.moveTo(0,0);c.lineTo(l-h*.83,0);
    c.lineWidth=w+2;c.strokeStyle=stock;c.stroke();
    c.lineWidth=w;c.strokeStyle=v.hue;c.stroke();
    c.beginPath();c.moveTo(l,0);c.lineTo(l-h,-wing);c.lineTo(l-h,wing);c.closePath();
    c.lineWidth=1.4;c.strokeStyle=stock;c.stroke();c.fillStyle=v.hue;c.fill();
    c.restore();
  }
  c.beginPath();c.arc(X,Y,2.6,0,2*Math.PI);
  c.fillStyle=ink;c.fill();c.strokeStyle=stock;c.lineWidth=1.2;c.stroke();
  c.restore();
}
