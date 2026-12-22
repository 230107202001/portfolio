import * as T from 'three';
import {warpPoint} from './paperSpace.js';

// Coordinates on the printed sheet are the same (x,z) metres as the track.
// The original z extent is asymmetric, so the centre of the pad is z = -2.
const W=46.8,D=34.8,centre=-2;
function graphPaper(){
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(W*48);canvas.height=Math.round(D*48);
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(canvas.width/W,canvas.height/D);c.translate(W/2,D/2-centre);
  const fill=col=>{c.fillStyle=col;c.fillRect(-W/2,centre-D/2,W,D);};
  let seed=106;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const wash=c.createRadialGradient(-4,-4,1,0,-2,29);
  wash.addColorStop(0,'#f0e9d7');wash.addColorStop(.78,'#ece3cf');wash.addColorStop(1,'#dcc7a5');
  fill(wash);
  // Reuse a small fibrous grain tile rather than processing the whole map.
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const fibre=tile.getContext('2d');
  for(let i=0;i<8500;i++){
    const x=rand()*256,y=rand()*256;
    fibre.fillStyle=i%2?'#fffdeb71':'#8d641c2b';
    fibre.fillRect(x,y,.5+rand()*3,.45+rand()*1.6);
  }
  for(let i=0;i<540;i++){
    const x=rand()*256,y=rand()*256;
    fibre.strokeStyle=i%2?'#fffce4a0':'#8c673a2c';fibre.lineWidth=.4+rand();
    fibre.beginPath();fibre.moveTo(x,y);
    fibre.quadraticCurveTo(x+3,y-1,x+rand()*10,y+rand()*5-2.5);fibre.stroke();
  }
  c.save();c.resetTransform();c.fillStyle=c.createPattern(tile,'repeat');
  c.fillRect(0,0,canvas.width,canvas.height);c.restore();
  function line(x,z,u,v,col,width){
    c.strokeStyle=col;c.lineWidth=width;c.beginPath();
    c.moveTo(x,z);c.lineTo(u,v);c.stroke();
  }
  const blue='#295968',red='#ac3d2b';
  for(let x=-22;x<=22;x++){
    line(x,-18,x,14,x%5?'#33779355':'#32698282',x%5?.029:.052);
  }
  for(let z=-18;z<=14;z++){
    line(-22,z,22,z,z%5?'#33779355':'#32698282',z%5?.029:.052);
  }
  c.strokeStyle='#36687cba';c.lineWidth=.065;c.strokeRect(-22,-18,44,32);
  c.textAlign='center';c.textBaseline='middle';c.font='bold .54px "Courier New",monospace';
  // Read the opposite scale from the other side of the drawing table.
  function scale(start,end,a,b){
    for(const side of [-1,1])for(let i=start*2;i<=end*2;i++){
      const x=i/2,z=side<0?a:b,major=i%10===0;
      const col=i===0?red:blue;
      line(x,z,x,z+side*(major?.4:i%2?.11:.24),col,major?.067:.035);
      if(!major)continue;
      c.save();c.translate(x,z+side*.8);if(side<0)c.rotate(Math.PI);
      c.fillStyle=col;c.fillText(String(x),0,0);c.restore();
    }
  }
  scale(-22,22,-18,14);
  c.save();c.rotate(Math.PI/2);scale(-18,14,-22,22);c.restore();
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=sx*22,z=centre+sz*16;
    line(x+.17*sx,z,x+.88*sx,z,blue,.045);
    line(x,z+.17*sz,x,z+.88*sz,blue,.045);
    line(x+.52*sx,z+.78*sz,x+1.04*sx,z+.78*sz,red,.1);
  }
  // A small register mark and two orthogonal direction arrows at (0,0).
  c.strokeStyle=red;c.lineWidth=.06;
  c.beginPath();c.arc(0,0,.24,0,Math.PI*2);c.stroke();
  c.fillStyle=red;
  for(const axis of ['X','Z']){
    c.save();if(axis==='Z')c.rotate(Math.PI/2);
    line(-.46,0,1.47,0,red,.054);
    c.beginPath();c.moveTo(1.75,0);c.lineTo(1.33,.145);c.lineTo(1.33,-.145);c.fill();
    c.translate(1.49,-.42);if(axis==='Z')c.rotate(-Math.PI/2);
    c.fillText(axis,0,0);c.restore();
  }
  // Faint rubbed areas and short graphite flecks, mostly at the margins.
  for(let i=0;i<88;i++){
    const x=rand()*46-23,z=rand()*34-19;
    c.save();c.translate(x,z);c.rotate(rand()-.5);c.scale(.45+rand()*2,.2+rand());
    const smudge=c.createRadialGradient(0,0,0,0,0,1);
    smudge.addColorStop(0,i%3?'#ffffef44':'#6d4c2415');smudge.addColorStop(1,'#fffdef00');
    c.fillStyle=smudge;c.fillRect(-1,-1,2,2);c.restore();
  }
  for(let i=0;i<440;i++){
    const x=rand()*W-W/2,z=rand()*D-D/2+centre;
    if(Math.abs(x)<18&&Math.abs(z-centre)<13&&i%4)continue;
    line(x,z,x+rand()*.18,z+rand()*.12-.06,'#693f2537',.012+rand()*.032);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

export function makeDraftingBoard(){
  const pad=new T.Group();pad.name='方格绘图板';
  function mesh(geometry,material,y){
    const o=new T.Mesh(geometry,material);o.position.set(0,y,centre);
    o.receiveShadow=true;pad.add(o);return o;
  }
  // Thin layered wooden lip with rounded corners. The paper itself is at y=0.
  function veneer(width,depth,bottom,h,color){
    const a=width/2,b=depth/2,r=.42;
    const shape=new T.Shape();
    shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
    shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);
    shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r);
    shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:5});
    geo.rotateX(-Math.PI/2);
    mesh(geo,new T.MeshLambertMaterial({color}),bottom).castShadow=true;
  }
  veneer(48.1,36.1,-.48,.26,0x62351f);
  veneer(48.1,36.1,-.22,.068,0xd39c5e);
  veneer(48,36,-.152,.084,0x714328);
  veneer(47.78,35.78,-.068,.032,0x305958);
  const edge=mesh(new T.BoxGeometry(W,.036,D),new T.MeshLambertMaterial({color:0xd8b88f}),-.019);
  const paper=mesh(new T.PlaneGeometry(W,D),new T.MeshLambertMaterial({
    map:graphPaper(),polygonOffset:true,polygonOffsetUnits:-2
  }),0);
  paper.rotation.x=-Math.PI/2;
  pad.userData.foldPage=f=>{
    const key=JSON.stringify(f||null);
    if(pad.userData.key===key)return;
    pad.userData.key=key;
    edge.visible=!f;
    paper.castShadow=!!f;
    paper.material.side=T.DoubleSide;
    paper.geometry.dispose();
    paper.geometry=pageGeometry(f);
  };
  return pad;
}

// Uniform UV coordinates keep the grid printed on the page as it bends.
export function pageGeometry(f){
  const geo=new T.PlaneGeometry(W,D,f?.axis==='x'?160:1,f?.axis==='z'?128:1);
  if(f){
    const pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++){
      const [x,h,z]=warpPoint([pos.getX(j),0,centre-pos.getY(j)],f);
      pos.setXYZ(j,x,centre-z,h);
    }
    geo.computeVertexNormals();
  }
  return geo;
}
export function ridePage(f){
  const page=new T.Mesh(pageGeometry(f),new T.MeshLambertMaterial({map:graphPaper(),side:T.DoubleSide}));
  page.position.z=centre;page.rotation.x=-Math.PI/2;
  page.receiveShadow=page.castShadow=true;
  return page;
}
