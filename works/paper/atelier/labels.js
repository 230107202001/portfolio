import * as T from 'three';

const {PI,sin,cos}=Math;
const wraps=i=>[4+(i%2)*512,4+Math.floor(i/2)*212,504,204];
const tags=i=>[4+(i%3)*340,640+Math.floor(i/3)*96,332,88];

function atlas(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const p=canvas.getContext('2d',{alpha:false});
  const fill=(color,x,y,w,h)=>{p.fillStyle=color;p.fillRect(x,y,w,h);};
  const border=(color,x,y,w,h,d)=>{p.lineWidth=d;p.strokeStyle=color;p.strokeRect(x,y,w,h);};
  function circle(x,y,r,color,stroke=0){
    p.beginPath();p.arc(x,y,r,0,2*PI);
    if(stroke){p.strokeStyle=color;p.lineWidth=stroke;p.stroke();}
    else{p.fillStyle=color;p.fill();}
  }
  function text(s,x,y,size,color){
    p.font='bold '+size+'px Georgia,serif';p.textAlign='center';p.fillStyle=color;p.fillText(s,x,y);
  }
  let seed=32;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function card([x,y,w,h],bg,paint){
    p.save();p.translate(x,y);p.beginPath();p.rect(-3,-3,w+6,h+6);p.clip();
    fill(bg,-3,-3,w+6,h+6);paint(w,h);
    for(let i=0;i<w*h*.019;i++)fill(i%4?'#4e311725':'#fff5d05c',noise()*w,noise()*h,noise()*4+1,noise()*1.7+.4);
    p.restore();
  }
  fill('#dbb476',0,0,1024,1024);
  ['INK','OIL','WAX','PAINT','OCHRE','PENCILS'].forEach((s,i)=>{
    const color=['#253f4c','#8f3922','#8c622d','#275649','#9d481e','#205055'][i];
    const paper='#f4deb2';
    card(wraps(i),paper,(w,h)=>{
      border(color,8,8,w-16,h-16,5);border(color,16,16,w-32,h-32,2);
      for(const x of [16,w-16])for(const y of [16,h-16]){
        circle(x,y,11,color);circle(x,y,5,paper);
      }
      for(const x of [51,453]){
        circle(x,102,20,color,3);circle(x,102,14,color,2);
        p.save();p.translate(x,102);p.rotate(PI/4);fill(color,-6,-6,12,12);p.restore();
      }
      for(const y of [45,159])for(const x of [58,336])fill(color,x,y,110,3);
      text('ATELIER',252,56,29,color);
      text(s,252,132,s.length>6?66:s.length>4?74:84,color);
      text('Nº  0'+(i+1),252,175,29,color);
    });
  });
  const brass=p.createLinearGradient(0,0,0,88);
  ['#684024','#edb267','#e5a356','#945527','#63391e'].forEach((c,i)=>brass.addColorStop(i/4,c));
  for(let i=0;i<12;i++)card(tags(i),brass,(w,h)=>{
    const ink='#47311f';
    border('#e9b66c',4,4,w-8,h-9,2);
    fill('#68411f',37,9,w-74,h-18);fill('#ebce97',41,14,w-82,h-27);
    for(const x of [19,w-19]){
      circle(x,45,10,'#724722');circle(x,43,8,'#ffce80');fill('#6e421c',x-6,42,12,3);
    }
    text(String(i+1).padStart(2,'0'),211,65,59,ink);fill('#976335',143,23,2,42);
    p.save();p.translate(94,44);
    if(i%3===0){
      circle(0,0,16,ink,7);circle(0,0,6,ink);
      for(let j=0;j<10;j++){fill(ink,-4,-24,8,7);p.rotate(PI/5);}
    }else if(i%3===1){
      p.rotate(-.52);fill(ink,-27,-15,10,30);fill(ink,-18,-7,46,14);
      for(let j=0;j<5;j++)fill(ink,-6+7*j,-10,4,20);
    }else{
      p.beginPath();
      for(let j=0;j<=6;j++)p.lineTo(cos(PI*j/3)*24,sin(PI*j/3)*24);
      p.fillStyle=ink;p.fill();circle(0,0,10,'#ebce97');
    }
    p.restore();
  });
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function makeLabels(parent,cans,drawers){
  if(!cans.length&&!drawers.length)return;
  const positions=[],normals=[],uv=[],indices=[];
  function strip([u,v,w,h],steps,y,height,point){
    for(let i=0;i<=steps;i++){
      const [x,z,nx,nz]=point(i);
      const a=positions.length/3;
      positions.push(x,y,z,x,y+height,z);
      normals.push(nx,0,nz,nx,0,nz);
      const s=(u+w*i/steps)/1024;
      uv.push(s,1-(v+h)/1024,s,1-v/1024);
      if(i)indices.push(a-2,a,a+1,a-2,a+1,a-1);
    }
  }
  // Align the wrap to the actual 24-sided shell, including at grazing angles.
  const step=PI/12;
  cans.forEach(({x,y,z,r,h,tone,cup},i)=>{
    const angle=r>2?Math.round(Math.atan2(-x,-z)/step):0;
    const design=cup?5:r>2?(tone===0xaa2f1f?1:3):i%5;
    strip(wraps(design),10,y+h*.22,h*.53,j=>{
      const a=(angle+j-5)*step,nx=sin(a),nz=cos(a);
      return [x+nx*r*1.012,z+nz*r*1.012,nx,nz];
    });
  });
  for(const {x,y,z,w,h,i} of drawers){
    const width=w*.23,height=Math.min(width*.27,h*.43);
    strip(tags(i%12),1,y-height*.5,height,j=>[x-w*.304+(j-.5)*width,z+.036,0,1]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({map:atlas()}));
  mesh.name='印花罐标与零件铭牌';mesh.receiveShadow=true;parent.add(mesh);
}
