import * as T from 'three';

const {sin,cos,PI}=Math, tau=2*PI;
const gold=0xffb934, red=0xf24221, ivory=0xffefbf, ink=0x1e465a;
export const marks=[[2,4],[5,-4],[8,-13]];
const halo=()=>new T.TorusGeometry(.39,.088,7,36).rotateX(-PI/2).translate(0,.113,0);

// Combine the coloured strips of card. Each folded buoy needs just one draw.
function buoy(){
  const vertices=[],tones=[],glowing=[],color=new T.Color();
  function insert(g,paint,lit=paint){
    const {position}=g.attributes,index=g.index;
    for(let i=0;i<(index?.count??position.count);i++){
      const j=index?index.getX(i):i;
      vertices.push(position.getX(j),position.getY(j),position.getZ(j));
      for(const [pigment,arr] of [[paint,tones],[lit,glowing]]){
        color.setHex(typeof pigment==='function'?pigment(i):pigment);
        arr.push(color.r,color.g,color.b);
      }
    }
    g.dispose();
  }
  function disk(r,h,y,c,glow){
    insert(new T.CylinderGeometry(r,r,h,24).translate(0,y,0),c,glow);
  }
  function ring(r,t,y,c){
    insert(new T.TorusGeometry(r,t,5,24).rotateX(-PI/2).translate(0,y,0),c);
  }
  disk(.36,.195,.096,ink,gold);
  const stripe=i=>Math.floor(i/18)%2;
  insert(halo(),i=>stripe(i)?red:ivory,i=>stripe(i)?gold:ivory);
  ring(.385,.013,.2,ink);
  disk(.31,.053,.21,ivory);disk(.228,.012,.247,gold);
  const arch=[];
  for(let j=0;j<=18;j++){
    const a=j*PI/18;
    arch.push(new T.Vector3(.4*cos(a),.92+.377*sin(a),0));
  }
  insert(new T.TubeGeometry(new T.CatmullRomCurve3(arch),20,.036,7),ink,ivory);
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const x=s*.399,y=.26+.121*j;
      insert(new T.CylinderGeometry(.032,.032,.122,8).translate(x,y,0),j%2?red:ivory,j%2?gold:ivory);
    }
    insert(new T.CylinderGeometry(.069,.069,.107,8).translate(s*.399,.224,0),gold);
    insert(new T.SphereGeometry(.057,8,6).translate(s*.4,.917,0),gold);
  }
  const shape=[[.269,.535],[.305,.555],[.299,.606],[.237,.67],[.213,.837],
    [.197,.909],[.147,.969],[.093,.997],[.012,1.008]];
  insert(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),20),red,gold);
  ring(.297,.024,.578,gold);ring(.249,.012,.669,ivory);ring(.215,.013,.81,gold);
  disk(.27,.014,.537,ink);disk(.018,.126,.5,gold);
  insert(new T.SphereGeometry(.065,10,7).translate(0,.444,0),gold);
  insert(new T.TorusGeometry(.089,.025,6,18).translate(0,1.092,0),gold);
  disk(.027,.135,1.226,gold);
  // A little folded gold star atop the arch reads at a distance.
  for(let i=0;i<10;i++){
    const points=[[0,1.363,.058]];
    for(const j of [i,i+1]){
      const r=j%2?.077:.176;
      points.push([sin(j*PI/5)*r,1.363+cos(j*PI/5)*r,0]);
    }
    vertices.push(...points.flat());
    for(const y of [tones,glowing]){
      color.setHex(i%2?gold:0xffdd6f);
      for(let j=0;j<3;j++)y.push(color.r,color.g,color.b);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.computeVertexNormals();
  const lit=g.clone();lit.setAttribute('color',new T.Float32BufferAttribute(glowing,3));
  return [g,lit];
}

export function makeBells(scene){
  const group=new T.Group();group.name='湖上三枚风铃';scene.add(group);
  const [body,lit]=buoy();
  const plain=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
  const shining=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const bells=marks.map(([x,z],i)=>{
    const m=new T.Mesh(body,plain);m.position.set(x,0,z);m.rotation.y=-.29;
    m.name='风铃 '+(i+1);m.castShadow=true;group.add(m);
    return {x,z,m,at:null};
  });
  const sparkle=new T.Shape();
  for(let i=0;i<8;i++){
    const r=i%2?.32:1;
    sparkle[i?'lineTo':'moveTo'](sin(i*PI/4)*r,cos(i*PI/4)*r);
  }
  const n=18,dot=new T.Object3D();
  const particles=new T.InstancedMesh(new T.ShapeGeometry(sparkle),
    new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),n*bells.length);
  particles.visible=particles.frustumCulled=false;particles.name='星光';group.add(particles);
  particles.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<n*bells.length;i++)particles.setColorAt(i,new T.Color(i%2?0xffd24e:0xfffed5));
  let score=0;
  function reset(){
    score=0;particles.visible=false;
    for(const item of bells){
      item.at=null;item.m.geometry=body;item.m.material=plain;item.m.visible=true;
      item.m.position.y=0;item.m.scale.setScalar(1);item.m.rotation.z=0;
    }
  }
  function update(t,boatPos){
    let count=0;
    for(let i=0;i<bells.length;i++){
      const item=bells[i],{m,x,z}=item;
      if(item.at===null&&boatPos&&Math.hypot(boatPos.x-x,boatPos.z-z)<=2.6){
        item.at=t;score++;m.geometry=lit;m.material=shining;
      }
      const a=t*2.67+i*2;
      if(item.at===null){
        m.position.y=.035*sin(a);m.rotation.z=.073*cos(a*.8);continue;
      }
      const elapsed=Math.max(0,t-item.at);
      const fold=T.MathUtils.smoothstep(elapsed,.045,.38);
      m.visible=fold<1;m.position.y=.035*sin(a)-.24*fold;
      m.scale.set(1-.55*fold,1-.92*fold,1-.55*fold);
      m.rotation.z=.073*cos(a*.8)+.27*sin(15*elapsed);
      if(elapsed>=1.32)continue;
      for(let j=0;j<n;j++){
        const p=elapsed/(.76+(j%5)*.14);
        if(p>1)continue;
        const angle=j*2.4,r=.12+(.83+(j%3)*.42)*(2*p-p*p);
        dot.position.set(x+r*cos(angle),.79+(.43+j%4*.42)*p+3.2*p*(1-p),z+r*sin(angle));
        const size=(.081+j%3*.025)*sin(PI*Math.sqrt(p));
        dot.scale.set(size*.72,size,1);dot.rotation.set(0,t+j,.23+2*p+j);
        dot.updateMatrix();particles.setMatrixAt(count++,dot.matrix);
      }
    }
    particles.visible=count>0;particles.count=count;
    if(count)particles.instanceMatrix.needsUpdate=true;
  }
  return {group,reset,update,lit:i=>bells[i].at!==null,get score(){return score;}};
}
