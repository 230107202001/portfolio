import * as T from 'three';
import {deckFrame,mechanism} from './devices.js';

const {PI,cos,sin,min,max}=Math,{clamp}=T.MathUtils;
const {travel,span,half,reach,runup,grade}=mechanism;
const tau=2*PI,signs=[-1,1],v=(...a)=>new T.Vector3(...a),up=v(0,1,0);
const red=0xbc3020,amber=0xffac22,brass=0xe1a249,cream=0xffe9ac;
const blue=0x145269,ink=0x223e44,green=0x218177,silver=0xbcbcb4,black=0x282622;
const unit=t=>clamp(t,0,1);
const ease=t=>t*t*(3-2*t);

// Batch a complete articulated part by shape. A rivet or cog tooth gets one
// matrix, not a draw call. Motion changes only its parent Object3D.
function assembly(parent,x=0,y=0,z=0){
  const group=new T.Group();parent.add(group);group.position.set(x,y,z);
  const cubes=[],cylinders=[];
  function add(list,position,rotation,scale,colour){
    list.push([new T.Matrix4().compose(position,rotation,scale),new T.Color(colour)]);
  }
  function block(x,y,z,w,h,d,col,pitch=0,yaw=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,pitch,'YXZ'));
    add(cubes,v(x,y,z),q,v(w,h,d),col);
  }
  function rod(a,b,r,col){
    const p=v(...a),q=v(...b),delta=q.clone().sub(p);
    const h=delta.length();
    if(h<1e-4)return;
    const rot=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    add(cylinders,p.lerp(q,.5),rot,v(r,h,r),col);
  }
  const disk=(x,y,z,r,depth,col)=>rod([x,y,z-depth/2],[x,y,z+depth/2],r,col);
  const foot=(x,y,z,r,h,col)=>rod([x,y-h/2,z],[x,y+h/2,z],r,col);
  function finish(){
    for(const batch of [cubes,cylinders]){
      if(!batch.length)continue;
      const mesh=new T.InstancedMesh(batch===cubes?new T.BoxGeometry():new T.CylinderGeometry(1,1,1,18),
        new T.MeshPhongMaterial({specular:0x6f583e,shininess:42}),batch.length);
      batch.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.castShadow=mesh.receiveShadow=true;
      group.add(mesh);
    }
    return group;
  }
  return {group,block,rod,foot,disk,finish};
}

function gear(root,x,y,z,r,c){
  const {block,disk,finish}=assembly(root,x,y,z);
  disk(0,0,0,r,.16,c);
  disk(0,0,0,r*.77,.18,ink);
  for(let j=0;j<16;j++){
    const t=tau*j/16;
    block(cos(t)*r,sin(t)*r,0,r*.23,r*.19,.135,c,t);
    if(j%2===0)block(.46*r*cos(t),.46*r*sin(t),0,r*.79,r*.14,.204,c,t);
  }
  disk(0,0,0,r*.31,.235,brass);
  disk(0,0,0,r*.16,.246,cream);
  return finish();
}

function deck(root){
  const {block,rod,disk,finish}=assembly(root);
  for(let i=0;i<=10;i++){
    const x=(i/10-.5)*(span-.28);
    block(x,-.215,0,.175,.15,1.9,i%2?cream:amber);
  }
  for(const s of signs){
    rod([-half,-.087,.61*s],[half,-.087,.61*s],.092,red);
    block(0,-.49,.93*s,span,.44,.16,blue);
    block(0,-.645,s,span,.08,.1,brass);
    block(0,-.28,s,span,.08,.1,brass);
    for(let i=-5;i<=5;i++){
      block(i*.545,-.46,1.034*s,.29,.092,.038,cream,i%2?-.81:.81);
      disk(i*.545,-.635,1.045*s,.037,.052,silver);
      disk(i*.545,-.28,1.045*s,.037,.052,silver);
    }
    for(const t of signs)block(2.99*t,-.46,.96*s,.21,.41,.21,red);
  }
  block(0,-.47,0,span,.19,1.75,ink);
  return finish();
}

function liftKit(kit,m,floor){
  const {group,block,rod,foot,disk}=kit;
  const lifting=m.kind==='lift',top=lifting?travel:0,bottom=top-travel;
  const high=top+2.48,accent=lifting?green:red;
  const wheels=[],weight=assembly(group);
  for(const x of [.3,span-.3]){
    block(x,high,0,.36,.36,3.3,blue);
    block(x,high-.18,0,.41,.085,3,amber);
    for(let j=-4;j<=4;j++)block(x-.183,high,.29*j,.04,.23,.119,j%2?cream:accent);
    for(const s of signs){
      const z=1.36*s,h=high-floor(x,z);
      const low=high-h;
      block(x,low+h/2,z,.235,h,.235,accent);
      block(x,low+h/2,z+s*.13,.12,h,.052,brass);
      block(x,low+.13,z,.54,.26,.54,ink);
      block(x,low+.33,z,.38,.22,.37,amber);
      for(let j=0;j<11;j++)block(x,bottom+j*travel/10,z+s*.17,j%5?.11:.25,.056,.036,cream);
      rod([x,bottom-.45,s*1.14],[x,high,s*1.14],.047,silver);
      rod([x,bottom-.45,s*1.81],[x,high,s*1.81],.03,black);
      disk(x,high,z,.305,.54,brass);disk(x,high,s*1.66,.146,.11,red);
      weight.block(x,0,s*1.81,.42,.66,.32,blue);
      for(const t of signs)weight.block(x,.22*t,s*1.81,.46,.09,.34,amber);
    }
  }
  for(const s of signs){
    const z=s*1.4;
    block(half,high,z,span,.31,.24,green);
    block(half,bottom-.66,z,span,.27,.24,blue);
    for(let i=0;i<4;i++){
      const x=.3+i*1.4;
      rod([x,high-.13,z],[x+.7,high-.79,z],.065,brass);
      rod([x+.7,high-.79,z],[x+1.4,high-.13,z],.065,brass);
    }
    block(half,high-.8,z,5.64,.09,.11,blue);
    wheels.push(gear(group,half,high,z+.19*s,.57,amber));
    if(!lifting){
      for(const x of [.35,span-.35]){
        const clearance=bottom-.79-floor(x,z);
        if(clearance>.06)foot(x,bottom-.76-clearance*.5,z,.15,clearance,silver);
      }
    }
  }
  const counter=weight.finish();
  return u=>{
    counter.position.y=bottom+travel*(lifting?1-u:u);
    for(const wheel of wheels)wheel.rotation.z=(lifting?1:-1)*u*tau*1.45;
  };
}

function turnKit(kit,m,floor){
  const {group,foot,block}=kit,low=floor(half,0);
  const wheel=assembly(group,half,0,0);
  foot(half,(low-.96)/2,0,1.5,max(.16,-low-.96),blue);
  foot(half,-.915,0,3.28,.22,ink);
  foot(half,-.785,0,3.18,.13,brass);
  wheel.foot(0,-.67,0,3.12,.17,green);
  wheel.foot(0,-.572,0,2.16,.057,blue);
  for(let i=0;i<40;i++){
    const a=i*tau/40;
    block(half+cos(a)*3.24,-.87,sin(a)*3.24,.26,.16,.215,amber,0,-a);
    wheel.block(cos(a)*2.91,-.56,sin(a)*2.91,i%5?.22:.5,.057,.075,cream,0,-a);
    if(i%5===0)wheel.foot(cos(a)*2.42,-.56,sin(a)*2.42,.111,.073,brass);
    if(i%5===0)wheel.block(cos(a)*1.49,-.53,sin(a)*1.49,1.2,.065,.1,brass,0,-a);
  }
  const plate=wheel.finish();
  return u=>plate.rotation.y=-m.hand*PI*.5*u;
}
function tiltKit(kit,m,floor){
  const {group,block,rod,disk}=kit,wheels=[];
  for(const s of signs){
    const z=1.27*s;
    for(const t of signs){
      const x=half+t*1.9,low=floor(x,z);
      rod([x,low,z],[half,-.12,z],.17,green);
      block(x,low+.16,z,.87,.31,.69,ink);
      block(x,low+.34,z,.68,.11,.51,amber);
      rod([x,low+.2,z],[half,low+1.13,z],.09,brass);
    }
    disk(half,0,s*1.23,.285,.54,blue);
    wheels.push(gear(group,half,0,s*1.55,.68,amber));
  }
  return u=>{for(const wheel of wheels)wheel.rotation.z=tiltAngle(u);};
}
const tiltAngle=u=>mechanism.tilt*u;

function launcher(kit,m){
  const {group,block,rod}=kit;
  const slider=assembly(group),spring=new T.Group();
  group.add(spring);
  for(const s of signs){
    rod([0,-.16,1.235*s],[5.95,-.16,1.235*s],.086,silver);
    block(2.975,-.58,1.235*s,6.28,.32,.55,blue);
    for(let j=0;j<10;j++)block(.31+.58*j,-.58,1.514*s,.127,.253,.051,amber,-.56);
    for(const x of [0,5.95])block(x,-.17,1.235*s,.34,.69,.61,red);
    class Coil extends T.Curve{
      getPoint(t,out=v()){return out.set(t*5.55,-.16+.217*sin(13*tau*t),1.235*s+.217*cos(13*tau*t));}
    }
    const coil=new T.Mesh(new T.TubeGeometry(new Coil(),184,.057,6,false),
      new T.MeshPhongMaterial({color:brass,specular:0xe7c681,shininess:42}));
    coil.castShadow=true;spring.add(coil);
    slider.block(0,-.107,1.235*s,.31,.79,.61,green);
    slider.block(.028,.27,1.235*s,.43,.16,.7,cream);
  }
  const shoe=slider.finish();
  return s=>{
    const a=s-m.gate;
    const extension=a<0?5.55-4.42*ease(unit(1+a/2.5)):1.13+4.42*unit(a/4.4);
    shoe.position.x=extension;spring.scale.x=extension/5.55;
  };
}
function switchKit(kit,m,floor){
  const {group,block,rod,foot}=kit,side=-m.hand,z=side*3.15;
  // The unused turnout ends at a red stop. Its rails are visual siding, never
  // a second simulation curve that could silently take control of the ride.
  const curve=t=>[8.5*t,z*t*t*(3-2*t)];
  for(const k of signs){
    let prev;
    for(let j=0;j<=27;j++){
      const t=j/27,[x,w]=curve(t),a=Math.atan(z*6*t*(1-t)/8.5);
      const pt=[x-.61*k*sin(a),-.087,w+.61*k*cos(a)];
      if(prev)rod(prev,pt,.076,silver);
      if(j%2===1&&k>0)block(x,-.25,w,.19,.135,1.86,j%4===1?cream:brass,0,-a);
      prev=pt;
    }
    for(const j of [10,20,26]){
      const [x,w]=curve(j/27),low=floor(x,w);
      rod([x,low,w+.69*k],[x,-.29,w+.59*k],.099,blue);
      foot(x,low+.09,w+.69*k,.16,.179,brass);
    }
    block(8.35,.21,z+.68*k,.15,1.06,.14,red);
  }
  for(let j=-3;j<=3;j++)block(8.35,.62,z+j*.29,.17,.293,.293,j%2?red:cream);
  const lever=assembly(group,.4,-.31,side*1.41);
  block(.4,-.46,side*1.41,.63,.3,.52,ink);
  lever.block(0,.72,0,.11,1.45,.11,brass);
  lever.disk(0,1.51,0,.253,.19,red);
  lever.disk(0,1.51,0,.172,.207,cream);
  const handle=lever.finish();
  return s=>{handle.rotation.z=m.hand*(.62-1.24*ease(unit((s-m.gate+2.2)/1.8)));};
}
function jumpKit(kit,m,floor){
  const {group,block,foot,rod}=kit,high=grade*runup/2;
  const flags=[];
  for(const s of signs)for(const t of signs){
    const x=runup+(t===1?reach:0),z=1.24*s,low=floor(x,z),a=high-.37;
    foot(x,low+(a-low)/2,z,.152,a-low,blue);
    foot(x,low+.13,z,.311,.26,amber);
    block(x,a,z,.47,.38,.49,amber);
    rod([x,a,z],[x,high+1.67,z],.05,brass);
    foot(x,high+1.65,z,.099,.162,red);
    const flag=assembly(group,x,high+1.39,z);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      flag.block((i+.5)*.19,-j*.19,0,.192,.197,.038,(i+j)%2?red:cream);
    }
    flags.push(flag.finish());
    const peak=t===1?0:1;
    for(let i=0;i<7;i++){
      const u=.13*i+.05,x0=x+t*u*runup,h=high*(1-u)**2;
      const angle=-t*Math.atan(grade*(1-u));
      block(x0,h-.36,z*.8,.59,.25,.19,(i+peak)%2?amber:ink,angle);
    }
  }
  return s=>{
    const wave=unit((s-m.pivot+2)/(m.release-m.pivot+5));
    flags.forEach((flag,j)=>{flag.rotation.y=.17+.31*sin(wave*21+j)*sin(wave*PI);});
  };
}

export function machineScene(parent,road){
  const group=new T.Group(),steps=[],mounts=[];
  group.name='机械零件盒';parent.add(group);
  for(const m of road.machines||[]){
    const kit=assembly(group),{kind,hand,origin,axis,side}=m;
    kit.group.position.copy(origin);kit.group.name=kind;
    kit.group.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,up,side));
    const floor=(x,z)=>(road.curve.floorAt?.(origin.x+x*axis.x+z*side.x,origin.z+x*axis.z+z*side.z)??-.12)-origin.y;
    if(m.mobile){
      const platform=deck(kit.group);
      const update=kind==='turn'?turnKit(kit,m,floor):kind==='tilt'?tiltKit(kit,m,floor):liftKit(kit,m,floor);
      steps.push(s=>{
        const u=unit((s-m.pivot)/(m.release-m.pivot));
        const frame=deckFrame(kind,hand,u);
        platform.position.set(frame.x,frame.y,frame.z);
        platform.rotation.set(0,-frame.yaw,frame.pitch,'YXZ');
        update(u);
      });
    }else steps.push(kind==='launch'?launcher(kit,m):kind==='switch'?switchKit(kit,m,floor):jumpKit(kit,m,floor));
    kit.finish();
    mounts.push({m,unit:kit.group,foot:floor(half,0)});
  }
  const tick=s=>{for(const step of steps)step(s);};
  // The editor and the ride may both reference the same curve. Register one
  // listener per scene and remove it when the scene changes to a new route.
  function assemble(progress,from,to){
    for(const {m,unit:model,foot} of mounts){
      const x=(from<to?m.gate:m.release)/road.length;
      const u=(x-from)/(to-from);
      const t=progress>=1||u<0||u>1?1:unit((progress-.75*u-.017)/.196);
      const rise=t<.8?ease(t/.8):1+.043*sin(PI*(t-.8)/.2);
      model.visible=t>0;
      model.scale.y=max(.001,rise);
      model.position.y=m.origin.y+foot*(1-rise);
    }
  }
  if(mounts.length)(road.curve.machineAssemblies??=new Set()).add(assemble);
  tick(0);
  return {group,tick,dispose(){
    road.curve.machineAssemblies?.delete(assemble);
    group.removeFromParent();
    group.traverse(o=>{
      if(!o.isMesh)return;
      o.dispose?.();o.geometry.dispose();o.material.dispose();
    });
  }};
}
