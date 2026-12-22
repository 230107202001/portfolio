import * as T from 'three';
const {sin,cos,PI,abs,min,max}=Math, {clamp}=T.MathUtils;
const v=(...xs)=>new T.Vector3(...xs);
const up=v(0,1,0);
export const preset=[[0,.025],[.058,.08],[.22,.91],[.265,.989],[.316,.96],[.468,.13],[.51,.06],[.555,.12],[.64,.51],[.67,.48],[.75,.09],[.786,.07],[.87,.324],[.92,.24],[1,.025]];
// Screen strokes are a side profile. Each x keeps its latest pen height.
// Resample before limiting slopes so dense and sparse devices behave alike.
export function resample(data){
  const n=84,points=new Array(n+1);
  for(let j=1;j<data.length;j++){
    const [x1,y1]=data[j-1],[x2,y2]=data[j];
    const count=max(1,Math.ceil(abs(x2-x1)*n*2));
    for(let k=0;k<=count;k++){
      const s=k/count;
      points[clamp(Math.round(n*(x1+(x2-x1)*s)),0,n)]=clamp(y1+(y2-y1)*s,0,1);
    }
  }
  const left=points.findIndex(x=>x!=null),right=points.findLastIndex(x=>x!=null);
  if(left<0||right-left<n*.18)return null;
  for(let i=0;i<=n;i++){
    if(i<left)points[i]=points[left]*i/max(1,left);
    if(i>right)points[i]=points[right]*(n-i)/max(1,n-right);
  }
  const step=.05;
  points[0]=points[n]=.025;
  for(let i=1;i<=n;i++)points[i]=min(points[i],points[i-1]+step);
  for(let i=n-1;i>=0;i--)points[i]=min(points[i],points[i+1]+step);
  // Keep the station level and limit changes in grade over each half-metre.
  // An unconstrained hand-drawn corner would whip the camera around in a frame.
  const gradeChange=.0072;
  for(let k=0;k<90;k++){
    for(let i=1;i<n;i++){
      const avg=(points[i-1]+points[i+1])*.5;
      points[i]=clamp(points[i],avg-gradeChange/2,avg+gradeChange/2);
    }
    for(let i=1;i<=10;i++){
      const ceiling=.025+gradeChange*.5*i*i;
      points[i]=min(points[i],ceiling);
      points[n-i]=min(points[n-i],ceiling);
    }
    points[1]=max(points[1],.022);points[n-1]=max(points[n-1],.022);
  }
  for(let j=0;j<11;j++){
    const old=points.slice();
    for(let i=1;i<n;i++)points[i]=(old[i-1]+2*old[i]+old[i+1])/4;
  }
  for(let i=1;i<7;i++){
    const d=.003*i*i;
    for(const index of [i,n-i])points[index]=clamp(points[index],.025-d,.025+d);
  }
  return points;
}
function path(samples){
  const points=[],r=5.4;
  for(let i=0;i<=84;i++){
    const s=i/84;
    points.push(v(42*s-21,1.7+samples[i]*12,r-3.4*sin(s*2*PI)*sin(s*PI)**2));
  }
  for(let i=1;i<=34;i++){
    const a=PI*i/34;
    points.push(v(21+r*sin(a),2+.9*sin(a)**2,r*cos(a)));
  }
  for(let i=1;i<=84;i++){
    const u=i/84, f=sin(u*PI);
    points.push(v(21-42*u,2+f*f*(2.6+1.84*sin(u*4*PI)),-r-3.75*f*f));
  }
  for(let i=1;i<34;i++){
    const a=PI*i/34;
    points.push(v(-21-r*sin(a),2+.8*sin(a)**2,-r*cos(a)));
  }
  // Fair joins across the two straight/arc interfaces, including the closed seam.
  for(let n=0;n<5;n++){
    const src=points.slice();
    for(let i=0;i<src.length;i++){
      const p=src[(i+src.length-1)%src.length],q=src[(i+1)%src.length];
      points[i]=src[i].clone().multiplyScalar(.5).addScaledVector(p,.25).addScaledVector(q,.25);
    }
  }
  const curve=new T.CatmullRomCurve3(points,true,'centripetal');curve.arcLengthDivisions=1900;
  return curve;
}
// Each batch keeps its finished matrices. Only a moving band of ties and
// trestles is deformed during assembly; the ride uses these same meshes at rest.
function instances(group,geo,mat,list,kind,ground){
  if(!list.length)return null;
  const mesh=new T.InstancedMesh(geo,mat,list.length);
  list.forEach(([u,m],i)=>mesh.setMatrixAt(i,m));
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  const attr=mesh.instanceMatrix,buffer=attr.array;
  const bases=ground&&list.map(([,m])=>ground(m.elements[12],m.elements[14]));
  let rest;
  return (progress,from,to)=>{
    if(!rest){
      // A bounds check based on the first (usually empty) frame would cull
      // the model when a newly created track is far from the origin.
      mesh.computeBoundingSphere();mesh.boundingSphere.radius+=1.4;
      rest=buffer.slice();attr.setUsage(T.DynamicDrawUsage);
    }
    if(progress>=1){
      mesh.count=list.length;buffer.set(rest);attr.needsUpdate=true;return;
    }
    let n=0;
    const drop=kind==='tie',foot=kind==='foot';
    const delay=drop?.105:foot?0:kind==='brace'?.052:.018;
    const duration=drop?.13:foot?.055:kind==='brace'?.113:.15;
    for(let i=0;i<list.length;i++){
      const u=(list[i][0]-from)/(to-from);
      const t=u<0||u>1?1:(progress-.75*u-delay)/duration;
      if(t<=0)continue;
      const base=16*n++;
      for(let j=0;j<16;j++)buffer[base+j]=rest[i*16+j];
      if(t>=1)continue;
      if(drop){
        // A tie unfolds across the rails and seats with a small second tap.
        const fall=t<.78?1-(t/.78)**2:.085*sin((t-.78)*PI/.22);
        buffer[base+13]+=1.18*fall;
        const width=.18+.82*min(1,t*2);
        for(let j=0;j<3;j++)buffer[base+j]*=width;
      }else{
        // Scale in world Y around the foot of each support. The upper
        // fittings travel with it even on a graded or canted track.
        const f=1-(1-t)**3;
        for(let j=1;j<=9;j+=4)buffer[base+j]*=f;
        const floor=bases?.[i]??-.12;
        buffer[base+13]=(buffer[base+13]-floor)*f+floor;
      }
    }
    mesh.count=n;attr.needsUpdate=true;
  };
}
function beam(a,b,x,z){
  const delta=b.clone().sub(a);
  return new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize()),v(x,delta.length(),z));
}
function frameAt(curve,u){
  if(curve.frameAt)return curve.frameAt(u);
  const dir=curve.getTangentAt(u),side=dir.clone().cross(up).normalize();
  return {dir,side,normal:side.clone().cross(dir)};
}

// Sweep both rails at equal centreline distances. Sampling an offset spline
// by its own arc length instead would put the inner rail ahead on tight turns.
function twinRails(group,curve,divisions,paint){
  const radials=8,stride=6*radials,vertices=(divisions+1)*radials;
  const Index=vertices>65535?Uint32Array:Uint16Array;
  const triangles=new Index(divisions*stride);
  const normals=new Float32Array(3*vertices),positions=[new Float32Array(3*vertices),new Float32Array(3*vertices)];
  const radial=v(),centre=v(),vertex=v();
  for(let i=0;i<=divisions;i++){
    const u=i/divisions,{side,normal}=frameAt(curve,u);
    centre.copy(curve.getPointAt(u)).addScaledVector(normal,-.087);
    for(let j=0;j<radials;j++){
      const a=j*2*PI/radials,id=i*radials+j;
      radial.copy(side).multiplyScalar(cos(a)).addScaledVector(normal,sin(a));
      radial.toArray(normals,id*3);
      for(let k=0;k<2;k++)vertex.copy(centre).addScaledVector(side,k?-.61:.61)
        .addScaledVector(radial,.088).toArray(positions[k],id*3);
      // Leave the index slots for mobile decks and open jumps degenerate.
      // Keeping them in place preserves the mileage of the reveal animation.
      if(i===divisions||curve.gapAt?.((i+.5)/divisions))continue;
      const next=i*radials+(j+1)%radials;
      triangles.set([id,id+radials,next,next,id+radials,next+radials],id*6);
    }
  }
  const rails=positions.map(data=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(data,3));
    geo.setAttribute('normal',new T.BufferAttribute(normals,3));
    geo.setIndex(new T.BufferAttribute(triangles.slice(),1));
    geo.setDrawRange(0,triangles.length);
    const mesh=new T.Mesh(geo,paint());mesh.castShadow=mesh.receiveShadow=true;
    curve.tint?.(geo,mesh.material,divisions,radials);
    group.add(mesh);return geo;
  });
  let pivot=0;
  return (progress,from,to)=>{
    const a=Math.round(from*divisions),b=Math.round(to*divisions);
    // Move the edited span to one end of the index buffer just once. This
    // lets the unchanged track on BOTH sides stay visible in one draw call.
    const shift=progress>=1?0:b%divisions;
    if(pivot!==shift){
      pivot=shift;
      for(const geo of rails){
        geo.index.array.set(triangles.subarray(shift*stride));
        geo.index.array.set(triangles.subarray(0,shift*stride),(divisions-shift)*stride);
        geo.index.needsUpdate=true;
      }
    }
    const missing=Math.round(abs(b-a)*(1-clamp((progress-.23)/.77,0,1)));
    for(const geo of rails)geo.setDrawRange(a>b?missing*stride:0,(divisions-missing)*stride);
  };
}

// Each coarse wooden tie uses the same small mipmapped texture across
// rebuilds. Direction follows the UVs of the local crosspiece, even in rolls.
let ash;
function ashGrain(){
  if(ash)return ash;
  const w=256,h=64,bytes=new Uint8Array(w*h*4);
  let state=397;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const f=y+1.7*sin(.031*x+.06*y)+.91*cos(.054*x-.071*y);
    const q=clamp(.72+.093*sin(f*1.31)+.11*cos(f*.51)+random()*.12,0,1);
    const k=4*(y*w+x);bytes[k]=Math.round(q*255);bytes[k+1]=Math.round(q*241);
    bytes[k+2]=Math.round(q*216);bytes[k+3]=255;
  }
  ash=new T.DataTexture(bytes,w,h);ash.needsUpdate=true;ash.generateMipmaps=true;
  ash.minFilter=T.LinearMipmapLinearFilter;ash.magFilter=T.LinearFilter;ash.anisotropy=4;
  return ash;
}

// Soft penumbra under each shoe, independent of the hard directional
// shadow. An alpha gradient on the geometry keeps it a single draw call.
function contactPatch(){
  const geometry=new T.PlaneGeometry(1.34,1.34,6,6).rotateX(-PI/2);
  const p=geometry.attributes.position,rgba=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const d=p.getX(i)**2+p.getZ(i)**2;
    rgba.set([.039,.014,.003,.67*Math.exp(-10.1*d)],4*i);
  }
  geometry.setAttribute('color',new T.BufferAttribute(rgba,4));
  return geometry;
}

export function trackCurve(data){return path(resample(data));}
export function buildRails(scene,curve,clamps=true){
  const length=curve.getLength(),group=new T.Group();
  const red=0xce3926,yellow=0xffab24,cream=0xffe7af,blue=0x245568,wood=0xcf8754;
  const paint=color=>new T.MeshStandardMaterial({color,roughness:.82});
  const ties=[],posts=[],braces=[],caps=[],ticks=[],legs=[],patches=[],chairs=[],nuts=[],shoes=[];
  const detailed=clamps&&!!curve.frameAt;
  const closed=curve.closed,count=Math.max(2,Math.round(length/.7));
  const divisions=closed?660:Math.max(80,Math.ceil(length*6));
  const animateRails=twinRails(group,curve,divisions,()=>detailed?
    new T.MeshPhongMaterial({color:red,specular:0xf7dfbf,shininess:37}):paint(red));
  let last;
  const alignment=Array.from({length:count+1},(_,i)=>curve.getPointAt(i/count));
  for(let i=0;i<count+(closed?0:1);i++){
    const u=i/count,p=alignment[i],{dir,side:right,normal}=frameAt(curve,u);
    if(curve.gapAt?.(u)){last=null;continue;}
    const mat=new T.Matrix4().makeBasis(right,normal,dir.clone().negate());
    const center=p.clone().addScaledVector(normal,-.21);
    (i%4===0?ticks:ties).push([u,mat.clone().scale(v(clamps?.99:1.77,.14,.25)).setPosition(center)]);
    if(detailed){
      for(const sign of [-1,1]){
        // Recess the seats at the inside rail edge. Keep the outside
        // face clear of the outboard capture rollers on the bogies.
        const inner=center.clone().addScaledVector(right,sign*.435);
        chairs.push([u,mat.clone().scale(v(.205,.154,.21)).setPosition(inner)]);
        nuts.push([u,mat.clone().scale(v(.045,.047,.045)).setPosition(inner.clone().addScaledVector(normal,.088))]);
      }
    }
    if(i%5&&(i!==count||closed))continue;
    if(!closed&&i>0&&i<count&&count-i<3)continue;
    // Deck-only sections through inversions, verticals and tight crossings.
    // A ground post on these sections would run through the passenger space.
    if(!closed&&(normal.y<.58||abs(right.y)>.34||alignment.some((q,j)=>
      abs(j-i)>4&&q.y<p.y+.36&&Math.hypot(q.x-p.x,q.z-p.z)<2.48+.04*p.y))){
      last=null;continue;
    }
    if(clamps){
      center.addScaledVector(normal,-.38);
      posts.push([u,mat.clone().scale(v(1.6,.16,.24)).setPosition(center)]);
      posts.push([u,mat.clone().scale(v(.36,.4,.22)).setPosition(center.clone().addScaledVector(normal,.19))]);
    }
    const feet=[];
    for(const side of [-1,1]){
      const a=center.clone().addScaledVector(right,side*.65);a.y-=.05;
      const b=a.clone().addScaledVector(right,side*(.12+.04*a.y));
      b.y=min(a.y-.05,curve.floorAt?.(b.x,b.z)??-.12);
      feet.push({a,b});
      // Project onto flat paper only. Folded or elevated props need their
      // own surface normals and are already covered by the dynamic shadow.
      if(detailed&&!curve.floorAt&&b.y<0){
        patches.push([u,new T.Matrix4().makeTranslation(b.x,.008,b.z)]);
      }
      if(detailed)shoes.push([u,beam(b.clone().addScaledVector(up,.31),b.clone().addScaledVector(up,.38),.383,.383)]);
      posts.push([u,beam(b,a,.175,.19)]);
      caps.push([u,beam(a.clone().addScaledVector(up,-.38),a,.25,.26)]);
      legs.push([u,beam(b,b.clone().addScaledVector(up,.44),.36,.36)]);
    }
    for(let k=0;k<2;k++){
      if(center.y>3.4)braces.push([u,beam(feet[k].b,feet[1-k].a,.085,.09)]);
      if(last&&center.y>4.7&&last.feet[k].a.y>3&&i%10===0&&dir.dot(last.dir)>.84)
        braces.push([u,beam(last.feet[k].b,feet[k].a,.10,.10)]);
    }
    last={feet,dir};
  }
  const batches=[];
  for(const [list,color,kind] of [[posts,cream,'post'],[braces,wood,'brace'],[caps,red,'post'],
      [ties,cream,'tie'],[ticks,yellow,'tie'],[legs,blue,'foot']]){
    if(!list.length)continue;
    let mat=paint(color);
    if(detailed){
      if(kind==='tie'){
        mat.color.set(list===ties?0xce955d:0xe9b967);mat.map=ashGrain();
      }else if(list===posts){mat.color.set(0xe1ba82);mat.map=ashGrain();}
      else if(list===braces)mat.color.set(0x8c5130);
      else if(list===legs)mat.color.set(0x244a4b);
    }
    batches.push(instances(group,new T.BoxGeometry(),mat,list,kind,curve.floorAt));
  }
  for(const [list,geo,color,kind] of [
    [chairs,new T.BoxGeometry(),0x643f2b,'tie'],
    [nuts,new T.CylinderGeometry(1,1,1,6),0xf3bf6f,'tie'],
    [shoes,new T.BoxGeometry(),0xba843e,'foot']
  ]){
    if(!list.length)continue;
    const mat=new T.MeshPhongMaterial({color,specular:0xffda94,shininess:32});
    batches.push(instances(group,geo,mat,list,kind,curve.floorAt));
    group.children.at(-1).castShadow=false;
  }
  if(patches.length){
    const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    batches.push(instances(group,contactPatch(),mat,patches,'foot'));
    group.children.at(-1).castShadow=group.children.at(-1).receiveShadow=false;
  }
  let complete=true;
  group.userData.assemble=(progress,from=0,to=1)=>{
    from=clamp(from,0,1);to=clamp(to,0,1);
    progress=from===to?1:clamp(progress,0,1);
    if(progress>=1&&complete)return;
    animateRails(progress,from,to);
    for(const batch of batches)batch(progress,from,to);
    for(const assemble of curve.machineAssemblies||[])assemble(progress,from,to);
    complete=progress>=1;
  };
  scene.add(group);
  return group;
}
export function createTrack(scene,cart,data){
  const curve=trackCurve(data),length=curve.getLength(),group=buildRails(scene,curve,false);
  // Plan braking in advance from the curvature and distance to the next bend.
  const N=512,ds=length/N,limit=new Float32Array(N),profile=[];
  for(let i=0;i<N;i++){
    const point=curve.getPointAt(i/N);
    const a=curve.getTangentAt((i-3+N)%N/N),b=curve.getTangentAt((i+3)%N/N);
    const curvature=a.angleTo(b)/(6*ds);
    limit[i]=min(abs(point.x)>20.8?7.6:16,2.13/max(.001,curvature));
    if(i%2===0)profile.push({y:point.y,auto:point.z<0||abs(point.x)>21});
  }
  for(let i=2*N-1;i>=0;i--)limit[i%N]=min(limit[i%N],Math.sqrt(limit[(i+1)%N]**2+2*8*ds));
  const normal=v(),side=v(),dir=v(),rot=new T.Matrix4();
  let s=0,speed=0,lap=0;
  const at=(offset=0)=>curve.getPointAt(((s+offset)%length+length)%length/length);
  function pose(){
    dir.copy(curve.getTangentAt(s/length));
    side.crossVectors(dir,up).normalize();normal.crossVectors(side,dir).normalize();
    rot.makeBasis(side,normal,dir.clone().negate());
    cart.position.copy(at());cart.quaternion.setFromRotationMatrix(rot);
  }
  function reset(){s=0;speed=0;lap=0;pose();}
  reset();
  return {group,length,reset,at,dir,normal,profile,
    get speed(){return speed},get lap(){return lap},get distance(){return s},
    advance(dt,brake=false){
      // Chain assistance on climbs, limited descent and brake approaching curves.
      const force=-9.81*dir.y-.006*speed*speed-.12;
      const cap=limit[Math.floor(s/ds)%N];
      speed=clamp(speed+dt*(force+(speed<5.3?max(0,11-force):0)),0,16);
      if(speed>cap)speed=max(cap,speed-dt*10);
      if(brake)speed=max(0,speed-18*dt);
      s+=speed*dt;
      if(s>=length){s-=length;lap++;}
      pose();
    },
    clear(){
      scene.remove(group);
      for(const o of group.children){o.dispose?.();o.geometry.dispose();o.material.dispose();}
    }
  };
}
