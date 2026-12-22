import * as T from 'three';

const tau=2*Math.PI,{sin,cos,sqrt}=Math;
function ink(w,h,paint,rand,grain=24){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.save();paint(c,w,h,rand);c.restore();
  // The bright and dark fibres of the paper are baked only once.
  const img=c.getImageData(0,0,w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){
    const delta=(rand()-.5)*grain;
    d[i]+=delta;d[i+1]+=delta;d[i+2]+=delta;
  }
  c.putImageData(img,0,0);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

function pond(c,w,h,rand){
  c.translate(w/2,h/2);c.scale(w/2,h/2);
  c.fillStyle='#b5e9cb';c.fillRect(-1,-1,2,2);
  // Paint nested hand-cut sheets. Their outer edge follows the exact physics
  // ellipse. Only the inner contour gets the slight irregularity of scissors.
  for(const [r,light,dark] of [[.978,'#8ddfcb','#60c9c9'],[.915,'#67d2c7','#37b1c3'],
    [.79,'#4dbec2','#2198b6'],[.60,'#42b6b9','#158ba8']]){
    const g=c.createLinearGradient(-.29,-r,.32,r);
    g.addColorStop(0,dark);g.addColorStop(1,light);
    c.beginPath();
    for(let i=0;i<=240;i++){
      const a=tau*i/240;
      const curve=r+(1-r)*(.13*sin(5*a+r*33)+.055*cos(9*a-r*7)+.045*sin(3*a)+.019*rand());
      c.lineTo(cos(a)*curve,sin(a)*curve);
    }
    c.closePath();
    c.lineWidth=.014;c.strokeStyle='#16567b30';c.stroke();
    c.lineWidth=.004;c.strokeStyle='#fffee9ad';c.stroke();
    c.fillStyle=g;c.fill();
  }
  c.lineCap='round';
  for(let i=0;i<3200;i++){
    const x=rand()*2-1,y=rand()*2-1;
    if(x*x+y*y>.98)continue;
    const len=.004+rand()**2*.069;
    c.lineWidth=.00065+rand()*.0026;
    c.strokeStyle=i%4?'#ebfff422':'#11698621';
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+len*.39,y+.004*rand(),x+len,y-.0027);c.stroke();
  }
  // Pencil marks along the waterline, like little patches of foam.
  for(let i=0;i<210;i++){
    const a=rand()*tau,r=.939+rand()*.06;
    c.strokeStyle='#ffffeec2';c.lineWidth=.0012+rand()*.002;
    c.beginPath();c.arc(0,0,r,a,a+.005+rand()*.068);c.stroke();
  }
}

function bank(c,w,h,rand){
  c.fillStyle='#f6e9cc';c.fillRect(0,0,w,h);
  c.scale(w/96,h/68);c.translate(48,34);
  c.strokeStyle='#6d8c920f';c.lineWidth=.035;
  c.beginPath();
  for(let i=-47;i<48;i++){c.moveTo(i,-34);c.lineTo(i,34);}
  for(let j=-33;j<34;j++){c.moveTo(-48,j);c.lineTo(48,j);}
  c.stroke();
  for(const [rx,rz,stroke,line] of [[30.4,20.4,'#9c795583',.042],[30.6,20.6,'#fff8dc',.165],
      [30.4,20.4,'#e5c696',.11],[29.8,19.8,'#edcf9b',.82],[29.35,19.36,'#c08b5d',.64]]){
    c.beginPath();
    for(let i=0;i<=260;i++){
      const a=tau*i/260,r=.11*sin(7*a)+.12*sin(12*a)+.05*rand();
      c.lineTo((rx+r)*cos(a),(rz+r)*sin(a));
    }
    c.closePath();c.lineWidth=line;c.strokeStyle=stroke;c.stroke();
  }
  for(let i=0;i<390;i++){
    const a=rand()*tau, r=rand()**2*1.8;
    const x=(29.27+r)*cos(a),y=(19.27+r)*sin(a);
    c.fillStyle=i%3?'#c39b6488':'#fffcda';
    c.beginPath();c.ellipse(x,y,.036+.16*rand(),.023+.069*rand(),rand()*tau,0,tau);c.fill();
  }
  // Soft grass strokes on the land, outside the navigable area.
  c.lineWidth=.052;c.lineCap='round';
  for(let i=0;i<170;i++){
    const a=tau*rand(),r=2.6+rand()*8.8;
    const x=(29+r)*cos(a),y=(19+r)*sin(a);
    c.strokeStyle=i%3?'#5b926b69':'#a7914358';
    for(let j=-1;j<=1;j++){
      c.beginPath();c.moveTo(x+.12*j,y);
      c.quadraticCurveTo(x+.13*j,y-.18,x+.23*j+.04,y-.22-rand()*.24);c.stroke();
    }
  }
}

function ripples(group,rand){
  // Each wavelet is a pair of little paper curves. Their phases are independent;
  // the centre stays clear for the boat and the wake.
  const n=157,mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xfff9dc,transparent:true,opacity:.82,depthWrite:false}),n*3);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const spots=Array.from({length:n},()=>{
    const a=tau*rand(),r=.94*sqrt(rand());
    return {x:29*r*cos(a),z:19*r*sin(a),p:rand()*tau,s:.50+.95*rand(),f:.76+rand()*.67};
  });
  const mark=new T.Object3D();
  group.add(mesh);
  return t=>{
    for(let i=0;i<n;i++){
      const {x,z,p,s,f}=spots[i],w=t*f+p;
      const scale=(.5+.5*cos(w))**2*s;
      const px=x+.22*sin(w*.71),pz=z+.16*cos(w*.82);
      for(let j=0;j<3;j++){
        mark.position.set(px+(j-1)*.24*scale,.018,pz+(j===1?0:-.033*scale));
        mark.scale.set(scale*.27,1,(j===1?.099:.081)*scale);
        mark.rotation.y=.045*sin(p)+(j-1)*.23*scale;
        mark.updateMatrix();mesh.setMatrixAt(3*i+j,mark.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}
export function makeLake(scene){
  let seed=6037;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const root=new T.Group();root.name='叠纸湖畔';scene.add(root);
  function sheet(g,color,y,name,map){
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color,map:map||null}));
    m.name=name;m.rotation.x=-Math.PI/2;m.position.y=y;
    m.receiveShadow=true;root.add(m);return m;
  }
  sheet(new T.PlaneGeometry(122,91),0xc4a67f,-.56,'暖木底板').position.z=6.5;
  for(let i=0;i<4;i++){
    const w=96+i*.12,h=68+i*.12;
    sheet(new T.BoxGeometry(w,h,.1),[0xe5c797,0xfcf4df,0xbe9c71,0xf6dfbb][i],-.187-i*.1,'纸页');
  }
  sheet(new T.PlaneGeometry(96,68),0xffffff,-.12,'岸边铅笔画',ink(1536,1088,bank,rand,18));
  const lake=sheet(new T.CircleGeometry(1,192),0xffffff,0,'纸湖',ink(1536,1024,pond,rand));
  lake.scale.set(29,19,1);
  const lip=new T.Mesh(new T.CylinderGeometry(1,1,.12,192,1,true),new T.MeshLambertMaterial({color:0x409398}));
  lip.scale.set(29,1,19);lip.position.y=-.06;root.add(lip);
  const update=ripples(root,rand);update(0);
  return update;
}
