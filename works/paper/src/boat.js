import * as T from 'three';
const {min,max,sin,cos,PI,atan2,exp,hypot}=Math;
const {clamp}=T.MathUtils;
export const spawn={x:0,z:10,length:1,width:1};
export function fromInk(stroke){
  const xs=stroke.map(p=>p[0]),zs=stroke.map(p=>p[1]);
  const x=(min(...xs)+max(...xs))/2,z=(min(...zs)+max(...zs))/2;
  const long=max(...xs)-min(...xs), short=max(...zs)-min(...zs);
  if(hypot(x/26,z/16)>1)return {error:'落点太靠岸，请在蓝色湖面里画。'};
  if(long+short<1.9)return {error:'船太小了，试着画一个更大的轮廓。'};
  const length=clamp(.75+max(long,short)*.036,.8,1.38);
  const width=clamp(.66+min(long,short)/max(long,short)*.84,.74,1.38);
  return {x,z,length,width};
}
export function boatWorld(scene,boat){
  const pos=new T.Vector3(),vel=new T.Vector3(),fwd=new T.Vector3(),tail=new T.Vector3();
  const wind=new T.Vector3(),dummy=new T.Object3D();
  const wake=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffffe3,transparent:true,opacity:.72,depthWrite:false}),90);
  wake.frustumCulled=false;scene.add(wake);
  const strokes=Array.from({length:90},()=>({age:5}));
  let angle,omega,counter,ink,size,clock;
  function reset(place=spawn){
    ink=place;
    pos.set(place.x,0,place.z);vel.setScalar(0);
    angle=atan2(8-place.x,22.5+place.z);omega=0;counter=clock=0;
    size=clamp(place.width/place.length,.58,1.55);
    boat.scale.set(place.width,1,place.length);
    for(const w of strokes)w.age=5;
    pose(0);trail(0);
  }
  function pose(t){
    fwd.set(sin(angle),0,-cos(angle));
    boat.position.copy(pos);boat.position.y=.03*sin(t*1.8+pos.z*.32)+.012;
    boat.rotation.set(.021*sin(t*2.5+pos.x*.4),-angle,.025*sin(t*1.96)-.022*omega,'YXZ');
  }
  function trail(dt){
    clock+=dt;
    if(clock>.054&&vel.lengthSq()>.09){
      clock=0;
      tail.copy(pos).addScaledVector(fwd,-ink.length*1.29);
      for(const sign of [-1,1]){
        Object.assign(strokes[counter++%strokes.length],{x:tail.x,z:tail.z,a:angle,sign,age:0});
      }
    }
    let n=0;
    for(const w of strokes){
      w.age+=dt;
      if(w.age>=1.66)continue;
      const u=w.age/1.66,lateral=w.sign*(ink.width*.46+1.35*u);
      dummy.position.set(w.x+cos(w.a)*lateral,.038,w.z+sin(w.a)*lateral);
      dummy.scale.set(.067*(1-u),1,.52*(1-u*.44));
      dummy.rotation.y=-w.a+w.sign*.18;
      dummy.updateMatrix();wake.setMatrixAt(n++,dummy.matrix);
    }
    wake.count=n;wake.instanceMatrix.needsUpdate=true;
  }
  function advance(dt,throttle,steer){
    omega+=(steer*1.13*size-omega)*(1-exp(-dt*4));
    angle+=omega*dt;
    fwd.set(sin(angle),0,-cos(angle));
    vel.addScaledVector(fwd,throttle*3.96*dt/ink.length).addScaledVector(wind,dt);
    const side=vel.x*cos(angle)+vel.z*sin(angle);
    vel.x-=dt*side*cos(angle)*1.52;
    vel.z-=dt*side*sin(angle)*1.52;
    vel.multiplyScalar(exp(-dt*(.29*size+.072*vel.length())));
    pos.addScaledVector(vel,dt);
    const margin=2.12*ink.length,rx=29-margin,rz=19-margin;
    const edge=hypot(pos.x/rx,pos.z/rz);
    if(edge>1){
      pos.multiplyScalar(1/edge);
      const nx=pos.x/(rx*rx),nz=pos.z/(rz*rz);
      const projection=max(0,(vel.x*nx+vel.z*nz)/(nx*nx+nz*nz));
      vel.x-=1.25*nx*projection;vel.z-=1.25*nz*projection;
    }
    trail(dt);
  }
  reset();
  return {reset,wind,advance,pose,pos,fwd,wake,get speed(){return vel.length();},get angle(){return angle;}};
}
