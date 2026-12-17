import * as THREE from 'three';

const vec = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const quat = () => new THREE.Quaternion();
const TAU = Math.PI*2;
const clamp = THREE.MathUtils.clamp;
const dishY = .82;
const golden = Math.PI*(3-Math.sqrt(5));

function glazeMap() {
  const tile=document.createElement('canvas'); tile.width=tile.height=512;
  const ctx=tile.getContext('2d'), pixels=ctx.createImageData(512,512);
  let seed=271127;
  function random() {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<512*512;i++) {
    const x=i%512-256,y=(i>>9)-256;
    const radial=Math.hypot(x,y), angle=Math.atan2(y,x);
    const wash=2*Math.sin(5*angle+.038*radial)+1.6*Math.sin(radial*.36+.45*Math.cos(3*angle));
    const v=clamp(249+wash+(random()-.55)*7-(random()<.006?random()*40:0),185,255);
    pixels.data.set([v,v,v,255],4*i);
  }
  ctx.putImageData(pixels,0,0);
  // Wheel-thrown rings sit beneath a translucent, lightly crazed glaze.
  ctx.translate(256,256);
  for(const [r,stroke,line] of [[232,'#b1c5b9',1.2],[229,'#d2dfd6',1.2],[207,'#d8e3d8',.9],[90,'#d7e2d8',1.1]]) {
    ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  }
  for(let i=0;i<24;i++){
    ctx.save();ctx.rotate(i*TAU/24);
    ctx.strokeStyle='rgba(84,118,103,.22)';ctx.lineWidth=.9;
    ctx.beginPath();ctx.moveTo(195,-7);ctx.quadraticCurveTo(208,1,221,2);ctx.stroke();
    ctx.restore();
  }
  const map=new THREE.CanvasTexture(tile);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

function ceramic() {
  // Turned foot, curved lip, rolled rim and concave interior, running from underside to well.
  const profile=[
    [.001,-.170,'#715f49'],[.34,-.170,'#8d7b62'],[.36,-.197,'#776d57'],[.43,-.197,'#8c8067'],
    [.45,-.166,'#638f83'],[.47,-.133,'#548276'],[.59,-.104,'#57867c'],[.73,-.061,'#6e9d92'],
    [.86,.005,'#81a99b'],[.96,.080,'#83afa2'],[.990,.112,'#729b8e'],[1,.139,'#92b4a1'],
    [.993,.154,'#dfd1a7'],[.978,.156,'#eee2bd'],[.962,.141,'#6f9d91'],[.934,.111,'#80aaa2'],
    [.865,.057,'#91b8ac'],[.77,.013,'#96b9aa'],[.65,-.014,'#95b8a9'],[.50,-.027,'#97b9aa'],
    [.35,-.029,'#99bcad'],[.12,-.029,'#9abdae'],[.001,-.029,'#9abdae']
  ];
  const segments=128, pos=[],col=[],uv=[],ix=[], tint=new THREE.Color();
  for(let i=0;i<profile.length;i++){
    const [r,z,color]=profile[i];tint.set(color);
    for(let j=0;j<segments;j++){
      const a=j*TAU/segments,lip=Math.pow(r,5);
      const lobes=.012*Math.cos(a*10-.31)+.004*Math.cos(a*5+.8);
      const px=r*(1+lip*lobes)*Math.cos(a), py=r*(1+lip*lobes)*Math.sin(a);
      pos.push(px,py*dishY,z+.007*lip*Math.cos(a*10-.31));
      const tone=1+.019*Math.sin(10*a+.4)*r+.011*Math.sin(3*a-.5);
      col.push(tint.r*tone,tint.g*tone,tint.b*tone);uv.push(.5+px*.486,.5+py*.486);
      if(i+1<profile.length){const k=i*segments+j,n=i*segments+(j+1)%segments;ix.push(k,n,k+segments,n,n+segments,k+segments);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(ix);geometry.computeVertexNormals();
  const map=glazeMap();
  const material=new THREE.MeshPhysicalMaterial({vertexColors:true,map,roughness:.29,metalness:0,
    ior:1.48,clearcoat:.74,clearcoatRoughness:.20,emissive:0x285f51,emissiveIntensity:0});
  const bowl=new THREE.Mesh(geometry,material);
  bowl.name='青瓷葵口承花盘';bowl.receiveShadow=true;
  const rimPoints=[];
  for(let j=0;j<128;j++){
    const a=j*TAU/128, r=.981*(1+.011*Math.cos(10*a-.31));
    rimPoints.push(vec(r*Math.cos(a),r*Math.sin(a)*dishY,.165+.006*Math.cos(10*a-.31)));
  }
  const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rimPoints),
    new THREE.LineBasicMaterial({color:0xb6f7c8,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
  bowl.add(rim);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.28,.57),
    new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 p; void main(){float d=dot(p,p);float a=exp(-3.5*d)*(1.-smoothstep(.62,1.,d));gl_FragColor=vec4(.23,.23,.16,a*.22);\n#include <colorspace_fragment>\n}'}));
  shadow.name='盘底投影';shadow.position.set(.045,-.215,-.32);
  return {bowl,rim,shadow,map};
}

function makePetal(original) {
  const geometry=original.geometry.clone();geometry.computeBoundingBox();
  const center=geometry.boundingBox.getCenter(vec());geometry.translate(-center.x,-center.y,-center.z);
  const pos=geometry.attributes.position,uv=geometry.attributes.uv,offset=new Float32Array(pos.count*3);
  const relaxed=new Float32Array(pos.count*3);
  const base=vec(),tip=vec(),left=vec(),right=vec(),p=vec();
  let nb=0,nt=0,nl=0,nr=0;
  for (let i=0;i<pos.count;i++) {
    p.fromBufferAttribute(pos,i);
    const u=uv?.getX(i)??.5, v=uv?.getY(i)??.5;
    if(v<.13){base.add(p);nb++;} if(v>.85 && u>.24 && u<.76){tip.add(p);nt++;}
    if(v>.44 && v<.82){if(u<.12){left.add(p);nl++;}if(u>.88){right.add(p);nr++;}}
  }
  const along=nt&&nb ? tip.divideScalar(nt).sub(base.divideScalar(nb)).normalize() : vec(0,1,0);
  const across=nl&&nr ? right.divideScalar(nr).sub(left.divideScalar(nl)).normalize() : vec(1,0,0);
  across.addScaledVector(along,-across.dot(along)).normalize();
  if(across.lengthSq()<.1)across.set(1,0,0);
  const normal=vec().crossVectors(across,along).normalize();
  if(normal.z<0){normal.negate();across.negate();}
  const flatten=quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across,along,normal)).invert();
  const flatBox=new THREE.Box3();
  for(let i=0;i<pos.count;i++)flatBox.expandByPoint(p.fromBufferAttribute(pos,i).applyQuaternion(flatten));
  const size=flatBox.getSize(vec()),span=Math.max(.08,size.x,size.y);
  // A slight elastic curl raises the outside margins whilst the petal is suspended.
  for(let i=0;i<pos.count;i++){
    const u=uv?.getX(i)??.5,v=uv?.getY(i)??.5;
    const bend=span*(.092*Math.pow(Math.abs(2*u-1),1.65)*Math.sin(v*Math.PI*.85)-.045*(1-v)*(1-v));
    offset.set([normal.x*bend,normal.y*bend,normal.z*bend],3*i);
    // The sides of an inner, tightly cupped petal ease outward as it rests on porcelain.
    const compression=-.56*p.fromBufferAttribute(pos,i).dot(normal);
    relaxed.set([normal.x*compression,normal.y*compression,normal.z*compression],3*i);
  }
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=[new THREE.BufferAttribute(offset,3),new THREE.BufferAttribute(relaxed,3)];
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const mesh=new THREE.Mesh(geometry,original.material);
  mesh.name='摘下的'+original.name;mesh.castShadow=mesh.receiveShadow=true;
  return {original,mesh,center,flatten,span,bottom:flatBox.min.z*.44};
}

const blankPose=()=>({p:vec(),q:quat(),s:vec(1,1,1)});
function snapshot(mesh){return {p:mesh.position.clone(),q:mesh.quaternion.clone(),s:mesh.scale.clone()};}
function pose(mesh,t){mesh.position.copy(t.p);mesh.quaternion.copy(t.q);mesh.scale.copy(t.s);}
function affixOriginal(record,transform) {
  const mesh=record.original;mesh.updateWorldMatrix(true,false);
  mesh.matrixWorld.decompose(transform.p,transform.q,transform.s);
  transform.p.copy(record.center).applyMatrix4(mesh.matrixWorld);return transform;
}

export function createHarvest({scene,model,camera,onChange=()=>{}}) {
  const root=new THREE.Group(),dishMount=new THREE.Group(),dishAxes=new THREE.Group();
  root.name='摘瓣与收集';const {bowl,rim,shadow,map}=ceramic();
  root.add(dishMount);dishMount.add(dishAxes,shadow);dishAxes.add(bowl);scene.add(root);
  dishAxes.rotation.x=-Math.PI*.333;
  const byId=new Map(),meshIds=new Map(),records=new Map(),items=new Map(),transitions=new Map();
  model.petals.forEach((mesh,index)=>{const id=mesh.userData.petalIndex??index;byId.set(id,mesh);meshIds.set(mesh,id);});
  const cast=new THREE.Raycaster(),pointer=new THREE.Vector2(),dropPlane=new THREE.Plane(),viewPlane=new THREE.Plane();
  const direction=vec(),tmp=vec(),up=vec(),destination=blankPose(),turn=quat();
  const zAxis=vec(0,0,1),eef=new THREE.Euler();
  let active=null,candidate=null,highlight=0,disposed=false,pxWidth=0,configured=false,layout=null;
  function notify(kind,extra={}) {onChange({kind,count:items.size,active:!!active,overDish:!!candidate,...extra});}
  function getRecord(id){
    if(records.has(id))return records.get(id);
    const record=makePetal(byId.get(id));record.id=id;record.mesh.userData.harvestId=id;
    record.sourceWasVisible=record.original.visible;record.original.visible=false;root.add(record.mesh);
    records.set(id,record);pose(record.mesh,affixOriginal(record,destination));return record;
  }
  function removeRecord(record) {
    record.original.visible=record.sourceWasVisible;record.mesh.removeFromParent();record.mesh.geometry.dispose();
    records.delete(record.id);transitions.delete(record.id);
  }
  function rayTo(screenX,screenY,plane,out){
    pointer.set(screenX*2-1,1-screenY*2);cast.setFromCamera(pointer,camera);
    return cast.ray.intersectPlane(plane,out);
  }
  function settledPose(record,slot,out){
    const {x,y,angle}=slot;
    const spread=.73/record.span;
    const order=Array.from(items.keys()).indexOf(record.id);
    const r=Math.hypot(x,y);
    const z=-.022+.065*Math.pow(r,3)-record.bottom*spread+.010+.009*Math.max(0,order);
    out.p.set(x,y*dishY,z).applyMatrix4(dishAxes.matrixWorld);
    dishAxes.getWorldQuaternion(out.q);
    out.q.multiply(turn.setFromAxisAngle(zAxis,angle)).multiply(record.flatten);
    dishAxes.getWorldScale(out.s).multiplyScalar(spread);
    return out;
  }
  function setLayout(spec) {
    if(disposed || !spec || !(spec.width>0) || !(spec.height>0))return;
    layout=spec;configured=true;
    const {x,y,width,height}=layout;
    pxWidth=width<630?clamp(width*.36,114,164):clamp(width*.205,165,295);
    camera.updateWorldMatrix(true,false);camera.getWorldDirection(direction);
    viewPlane.setFromNormalAndCoplanarPoint(direction,vec(0,0,.18));
    rayTo(x,y,viewPlane,dishMount.position);
    const outer=rayTo(x+pxWidth*.5/width,y,viewPlane,tmp);
    dishMount.scale.setScalar(outer.distanceTo(dishMount.position));camera.getWorldQuaternion(dishMount.quaternion);
    dishMount.updateWorldMatrix(true,true);
    dishAxes.getWorldQuaternion(turn);
    dropPlane.setFromNormalAndCoplanarPoint(vec(0,0,1).applyQuaternion(turn),dishAxes.localToWorld(vec(0,0,.125)));
    for(const [id,slot] of items){
      const r=records.get(id);
      if(r!==active?.record && !transitions.has(id))pose(r.mesh,settledPose(r,slot,destination));
    }
    if(active)drag(active.target,active.sx,active.sy);
  }
  function inDish(sx,sy) {
    if(!configured||sx<0||sx>1||sy<0||sy>1 || !rayTo(sx,sy,dropPlane,tmp))return null;
    dishAxes.worldToLocal(tmp);
    const x=tmp.x, y=tmp.y/dishY, r=Math.hypot(x,y);
    if(r>1.025)return null;
    const fit=r>.61?.61/r:1;
    return {x:x*fit,y:y*fit};
  }
  function slotFor(id,location) {
    const old=items.get(id);
    // Keep deliberate placement; resolve nearly coincident centers in the unoccupied interior.
    const close=(p)=>Array.from(items).some(([other,s])=>other!==id && Math.hypot(s.x-p.x,s.y-p.y)<.235);
    let best=location;
    if(close(best)){
      for(let i=1;i<=26;i++){
        const a=golden*(i+Number(id)),r=.09*Math.sqrt(i);
        const v={x:location.x+Math.cos(a)*r,y:location.y+Math.sin(a)*r};
        if(Math.hypot(v.x,v.y)<.64 && !close(v)){best=v;break;}
      }
    }
    return {id,x:best.x,y:best.y,angle:old?.angle??((Number(id)*1.37+Math.atan2(best.y,best.x)*.5)%TAU)};
  }
  function hitTest(raycaster) {
    if(!root.visible || !configured)return null;
    const eligible=[];
    for(const [id] of items)if(active?.record.id!==id)eligible.push(records.get(id).mesh);
    root.updateWorldMatrix(true,true);
    return raycaster.intersectObjects(eligible,false)[0]??null;
  }
  function begin(hit){
    if(disposed||!root.visible||!configured||active||!hit?.point||!hit.object)return false;
    const id=meshIds.get(hit.object)??hit.object.userData.harvestId;
    if(!byId.has(id))return false;
    if(meshIds.has(hit.object) && records.has(id))return false;
    if(!meshIds.has(hit.object) && (records.get(id)?.mesh!==hit.object || !items.has(id)))return false;
    const record=getRecord(id),mesh=record.mesh;
    transitions.delete(id);mesh.updateWorldMatrix(true,false);
    const screen=hit.point.clone().project(camera);
    active={record,sx:(screen.x+1)/2,sy:(1-screen.y)/2,time:0,tx:0,ty:0,
      target:hit.point.clone(),anchor:mesh.worldToLocal(hit.point.clone()),initial:snapshot(mesh)};
    candidate=items.has(id)?inDish(active.sx,active.sy):null;
    notify('grabbed',{id,fromDish:items.has(id)});return true;
  }
  function drag(worldPos,sx,sy){
    if(!active||!worldPos?.isVector3||!Number.isFinite(sx)||!Number.isFinite(sy))return;
    active.tx=clamp(active.tx+(sx-active.sx)*4,-.48,.48);
    active.ty=clamp(active.ty+(sy-active.sy)*3,-.40,.40);
    active.sx=sx;active.sy=sy;active.target.copy(worldPos);
    const previous=!!candidate;candidate=inDish(sx,sy);
    if(previous!==!!candidate)notify('hover');
  }
  function release({cancel=false}={}){
    if(!active)return false;
    const {record}=active, id=record.id, old=items.get(id);
    const accepted=!!candidate && !cancel, mesh=record.mesh;
    if(accepted)items.set(id,slotFor(id,candidate));
    const toPlate=items.has(id);
    transitions.set(id,{record,toPlate,from:snapshot(mesh),time:0,duration:toPlate ? .51 : .69,flex:mesh.morphTargetInfluences[0],relaxed:mesh.morphTargetInfluences[1]});
    active=null;candidate=null;
    notify(accepted?'placed':'returned',{id,cancelled:cancel,fromDish:!!old});return accepted;
  }
  function updateHeld(dt) {
    const held=active, record=held.record,mesh=record.mesh;
    held.time+=dt;held.tx*=Math.exp(-5*dt);held.ty*=Math.exp(-5*dt);
    const raised=1-Math.exp(-9*held.time);
    camera.getWorldDirection(direction);
    const hoverDepth=held.target.clone().addScaledVector(direction,-.105*raised);
    viewPlane.setFromNormalAndCoplanarPoint(direction,hoverDepth);
    const aimed=rayTo(held.sx,held.sy,viewPlane,tmp) || hoverDepth;
    const lean=turn.setFromEuler(eef.set((-.13+held.ty)*raised,(.09+held.tx)*raised,.035*Math.sin(held.time*2),'YXZ'));
    const q=quat().copy(held.initial.q).premultiply(lean);
    const follow=1-Math.exp(-24*dt);
    mesh.quaternion.slerp(q,follow);
    const naturalScale=record.original.getWorldScale(vec()).multiplyScalar(1.02);
    // Lift a tray petal back to the exhibit's scale gradually, keeping the grab point attached.
    mesh.scale.lerp(naturalScale,1-Math.exp(-7*dt));
    const offset=held.anchor.clone().multiply(mesh.scale).applyQuaternion(mesh.quaternion);
    mesh.position.lerp(aimed.sub(offset),follow);
    mesh.morphTargetInfluences[0]=THREE.MathUtils.lerp(mesh.morphTargetInfluences[0],raised*.75,follow);
    mesh.morphTargetInfluences[1]*=Math.exp(-7*dt);
  }
  function finish(tr) {
    const r=tr.record;
    if(!tr.toPlate){removeRecord(r);return;}
    pose(r.mesh,settledPose(r,items.get(r.id),destination));
    r.mesh.morphTargetInfluences[0]=0;r.mesh.morphTargetInfluences[1]=1;transitions.delete(r.id);
  }
  function update(dt){
    if(disposed||!root.visible||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(dt,.12);if(active)updateHeld(dt);
    for(const tr of transitions.values()){
      tr.time+=dt;if(tr.time>=tr.duration){finish(tr);continue;}
      const t=tr.time/tr.duration,tween=t*t*(3-2*t),arch=Math.sin(Math.PI*t);
      const r=tr.record,mesh=r.mesh,to=tr.toPlate?settledPose(r,items.get(r.id),destination):affixOriginal(r,destination);
      mesh.position.lerpVectors(tr.from.p,to.p,tween);
      up.set(0,1,0).applyQuaternion(camera.quaternion);
      mesh.position.addScaledVector(up,arch*(tr.toPlate?.095:.17)*Math.max(.45,dishMount.scale.x));
      mesh.quaternion.slerpQuaternions(tr.from.q,to.q,tween);
      mesh.quaternion.multiply(turn.setFromAxisAngle(zAxis,.12*Math.sin(t*TAU)*arch));
      mesh.scale.lerpVectors(tr.from.s,to.s,tween);
      mesh.morphTargetInfluences[0]=tr.flex*(1-tween)+.12*arch;
      mesh.morphTargetInfluences[1]=THREE.MathUtils.lerp(tr.relaxed,tr.toPlate?1:0,tween);
    }
    const target=candidate ? 1 : (active ? .26 : 0);
    highlight=THREE.MathUtils.lerp(highlight,target,1-Math.exp(-12*dt));
    if(Math.abs(highlight-target)<.008)highlight=target;
    bowl.material.emissiveIntensity=highlight*.63;rim.material.opacity=highlight*.96;
  }
  function clearAll() {
    active=null;candidate=null;items.clear();transitions.clear();
    for(const record of records.values())removeRecord(record);
    highlight=0;bowl.material.emissiveIntensity=0;rim.material.opacity=0;
  }
  function reset(){if(!disposed){clearAll();notify('reset');}}
  function restore(saved) {
    if(disposed)return;
    clearAll();
    if(Array.isArray(saved)){
      for(const data of saved){
        const id=typeof data==='object'?data?.id:data;
        if(!byId.has(id)||items.has(id))continue;
        const i=items.size,r=Math.min(.57,.16*Math.sqrt(i));
        const fallback={x:r*Math.cos(i*golden),y:r*Math.sin(i*golden)};
        const p=Number.isFinite(data?.x)&&Number.isFinite(data?.y)?{x:data.x,y:data.y}:fallback;
        const radius=Math.hypot(p.x,p.y);
        if(radius>.72){p.x*=.72/radius;p.y*=.72/radius;}
        const slot={id,x:p.x,y:p.y,angle:Number.isFinite(data?.angle)?data.angle%TAU:golden*i};
        const record=getRecord(id);items.set(id,slot);
        record.mesh.morphTargetInfluences[1]=1;
        pose(record.mesh,settledPose(record,slot,destination));
      }
    }
    notify('restored');
  }
  function settle() {
    if(disposed)return;
    if(active)release({cancel:true});
    for(const tr of transitions.values())finish(tr);
    highlight=0;bowl.material.emissiveIntensity=0;rim.material.opacity=0;
  }
  function setVisible(show) {
    if(!show && root.visible)settle();
    root.visible=Boolean(show);
  }
  function dispose(){
    if(disposed)return;clearAll();disposed=true;root.removeFromParent();
    for(const mesh of [bowl,rim,shadow]){mesh.geometry.dispose();mesh.material.dispose();}
    map.dispose();
  }
  return {setLayout,setVisible,hitTest,begin,drag,release,reset,restore,settle,update,dispose,
    get active(){return !!active;},get overDish(){return !!candidate;},
    get moving(){return root.visible && (!!active || transitions.size>0 || highlight>0);},
    get count(){return items.size;},get dishWidth(){return pxWidth;},
    get placedIds(){return [...items.keys()];},get arrangement(){return [...items.values()].map(slot=>({...slot}));}};
}
