import * as T from 'three';

const {sin,cos,PI}=Math;
let state=953;
const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);

// Wavy fibres bend around individual knots. Keep a common source for
// the tiled drawing-table view and the full slab seen from the ride.
let walnut;
function makeWood(){
  const canvas=document.createElement('canvas'),n=1536;
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d',{alpha:false});
  const colors=['#915433','#ac6f44','#9e603e','#996038','#ad7046','#995f38','#ab6c40','#9a5c3c'];
  const h=n/colors.length;
  colors.forEach((color,i)=>{
    c.save();c.translate(0,h*i);c.beginPath();c.rect(0,0,n,h);c.clip();
    c.fillStyle=color;c.fillRect(0,0,n,h);
    const knotX=130+rnd()*(n-260),knotY=rnd()*h,spread=130+rnd()*170;
    const p=rnd()*25;
    function slope(x,y){
      const d=y-knotY;
      return y+sin(.009*x+p)*5+sin(.015*x+y*.028)*3+sin(.0035*x+p)*9
        +d*1.35*Math.exp(-(((x-knotX)/spread)**2+(d/45)**2));
    }
    for(let j=0;j<510;j++){
      const y=rnd()*(h+48)-24,x0=rnd()*n*.67-250,w=rnd()*1400+40;
      c.strokeStyle=j%3?'#3c120e18':'#ffcb822d';c.lineWidth=.48+rnd()**3*3.5;
      c.beginPath();
      for(let x=x0;x<x0+w;x+=10)c.lineTo(x,slope(x,y)+rnd()*.59);
      c.stroke();
    }
    for(let j=0;j<11;j++){
      c.beginPath();c.strokeStyle=j%3?'#451b1369':'#ffbd6e40';
      c.lineWidth=.48+rnd()*1.35;
      c.ellipse(knotX-j*2,slope(knotX,knotY),9+j*6.75,1+j*1.54,.014,0,2*PI);c.stroke();
    }
    for(let j=0;j<4750;j++){
      c.fillStyle=j%3?'#1f100e26':'#ffe4a849';
      c.fillRect(rnd()*n,rnd()*h,.74+rnd()*6,.32+rnd()*.82);
    }
    c.fillStyle='#39190fd9';c.fillRect(0,0,n,1.86);
    c.fillStyle='#f4c79791';c.fillRect(0,2,n,1.1);
    c.fillStyle='#3413094b';c.fillRect(0,h-1.2,n,1.2);c.restore();
  });
  // A few work marks cut diagonally across the grain.
  for(let i=0;i<185;i++){
    const x=rnd()*n,y=rnd()*n,d=8+rnd()**3*95;
    c.lineWidth=.4+rnd()*.66;c.strokeStyle=i%4?'#f9d1a147':'#4e210e64';
    c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(i)*d,y+sin(i)*d);c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return map;
}
export function benchTexture(){
  walnut??=makeWood();
  return walnut.clone();
}

// A soft occlusion layer under tools prevents floating objects in the
// shadow of the window. This does not darken the drawing paper above.
export function benchShadows(parent){
  const canvas=document.createElement('canvas'),n=1024;
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d');
  c.setTransform(n/88,0,0,n/68,n/2,n/2);
  function shadow(x,z,rx,rz=rx,angle=0,round=true){
    c.save();c.translate(x,z);c.rotate(angle);c.scale(rx,rz);
    for(const [k,color] of [[1.05,'#1e0b04aa'],[1.32,'#210d044d'],[1.72,'#200d042e']]){
      c.fillStyle=color;
      c.filter='blur('+((k-1)*20+2)+'px)';
      if(round){c.beginPath();c.ellipse(0,0,k,k,0,0,2*PI);c.fill();}
      else c.fillRect(-k,-k,2*k,2*k);
    }
    c.restore();
  }
  for(const [x,z,r] of [[-35,-10,3],[33,16,3.8],[-31,17,3.25],[30,-17,3.25],[22,-24,4.1],[-8,23,3.1],[5,23,3.1],
    [-26.35,-6.52,1.5],[-29.6,-4.6,1.3],[-25.37,-3.52,.98],[26,-2,1.62],[29.92,12,1.48]])shadow(x,z,r);
  shadow(-33,-2,.65,4.72,.18);shadow(31,0,1.12,4.25,-.46);
  shadow(-30.3,4.52,.78,6.44,-.09,false);shadow(-25.85,4.96,.62,6.33,-.12,false);
  shadow(27.8,5.1,.79,6.52,-.28,false);
  for(const x of [-17,15])shadow(x,25,7.1,4.5,0,false);
  for(const [x,w] of [[-25,9.6],[34,7]])shadow(x,-29,w,4.4,0,false);
  for(let i=0;i<5;i++)shadow(-12+i*3.4,-31.4,1.55);
  const plane=new T.Mesh(new T.PlaneGeometry(88,68),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.86}));
  plane.rotation.x=-Math.PI/2;plane.position.y=-.06;plane.name='工具投影';parent.add(plane);
}

export function paintGrain(c,n){
  c.fillStyle='#e9eaec';c.fillRect(0,0,n,n);
  for(let i=0;i<3000;i++){
    c.fillStyle=i%3?'#4e474211':'#ffffff3f';
    c.fillRect(rnd()*n,rnd()*n,4+rnd()*40,.3+rnd()*2.3);
  }
  for(let i=0;i<300;i++){
    c.fillStyle=i%2?'#56453455':'#fff7e4a0';
    const edge=rnd()**4*47;
    c.fillRect(rnd()*n,i%3?edge:n-edge,1+rnd()*13,1+rnd()*4);
  }
  const g=c.createLinearGradient(0,0,0,n);
  for(const [t,col] of [[0,'#ffffff8f'],[.06,'#fff7dd0c'],[.8,'#24160100'],[1,'#240c0060']])g.addColorStop(t,col);
  c.fillStyle=g;c.fillRect(0,0,n,n);
}

export function endpaper(c,n){
  c.fillStyle='#fff7e9';c.fillRect(0,0,n,n);
  for(let i=0;i<240;i++){
    c.fillStyle=i%3?'#7b451a35':'#4c240d3b';
    c.fillRect(0,rnd()*n,n,.7+rnd()*2.5);
  }
}
