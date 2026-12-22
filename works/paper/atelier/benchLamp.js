import * as T from 'three';

// A counterbalanced workshop lamp. Distances use the miniature train's scale.
// The returned point is outside the reflector so the lamp cannot shadow itself.
export function makeLamp(parent){
  const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),tau=Math.PI*2;
  const lamp=new T.Group();lamp.name='绿搪瓷工作灯';parent.add(lamp);
  const green=0x29543b,edge=0x142d25,moss=0x537455,iron=0x383127,
    brass=0xc58d48,rim=0xf2c177,cord=0x211913;
  const coats=[
    new T.MeshPhongMaterial({vertexColors:true,specular:0xc2bf9d,shininess:47}),
    new T.MeshPhongMaterial({vertexColors:true,specular:0xffedc7,shininess:25}),
    new T.MeshLambertMaterial({vertexColors:true}),
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  ];
  const bins=coats.map(()=>({positions:[],normal:[],rgb:[],idx:[]}));
  const mat=new T.Matrix4(),paint=new T.Color(),unit=V(1,1,1);
  const orient=(axis)=>new T.Quaternion().setFromUnitVectors(Y,axis);
  let seed=227;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function add(g,bin,col,pos=V(),q=new T.Quaternion()){
    g.applyMatrix4(mat.compose(pos,q,unit));
    const b=bins[bin],start=b.positions.length/3;
    const p=g.attributes.position,n=g.attributes.normal;
    paint.setHex(col);
    for(let i=0;i<p.count;i++){
      b.positions.push(p.getX(i),p.getY(i),p.getZ(i));
      b.normal.push(n.getX(i),n.getY(i),n.getZ(i));
      const shade=bin===3?1:.94+rand()*.10;
      b.rgb.push(paint.r*shade,paint.g*shade,paint.b*shade);
    }
    if(g.index)for(const i of g.index.array)b.idx.push(start+i);
    else for(let i=0;i<p.count;i++)b.idx.push(start+i);
    g.dispose();
  }
  function rod(a,b,r,col,bin=1,sides=16,end=r){
    const d=b.clone().sub(a);
    add(new T.CylinderGeometry(end,r,d.length(),sides),bin,col,a.clone().lerp(b,.5),orient(d.normalize()));
  }
  function tube(path,r,color,bin=2,steps=64){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,r,7,false),bin,color);
  }
  const turn=(p,axis,coords,color,bin=0,n=48)=>add(new T.LatheGeometry(
    coords.map(v=>new T.Vector2(...v)),n),bin,color,p,orient(axis));
  const off=(p,axis,d)=>p.clone().addScaledVector(axis,d);
  const B=V(22,0,-24),head=V(12,18,-13),axis=head.clone().sub(V(5,0,-3)).normalize();
  const from=h=>off(B,Y,h),H=h=>off(head,axis,h);
  // Spun weighted base, stepped foot and a brass-bushed swivel.
  rod(from(.01),from(.24),4.1,cord,2,48);
  turn(B,Y,[[4.1,.17],[4.14,.27],[4.12,.39],[4,.45],[3.95,.58],[3.83,.72],
    [3.53,.83],[2.8,.96],[1.7,1.11],[1.15,1.22],[1.02,1.33],[.96,1.45],[0,1.46]],green);
  rod(from(.37),from(.43),4.11,brass,1,48);
  rod(from(1.38),from(1.59),1.03,brass);
  rod(from(1.59),from(2.33),.85,edge,0);
  rod(from(2.19),from(2.44),.91,rim);
  rod(from(2.44),from(3.41),.54,green,0);
  const A=from(3.46),K=V(26.6,18.2,-28.5),N=H(4.56);
  const lateral=N.clone().sub(A).cross(Y).normalize();
  const offset=(p,d)=>off(p,lateral,d);
  // Parallel arms, fork collars and slotted brass pivot nuts.
  for(const [a,b] of [[A,K],[K,N]]){
    const dir=b.clone().sub(a).normalize(),normal=dir.clone().cross(lateral);
    for(const s of [-1,1]){
      const i=off(offset(a,.44*s),normal,.36*s),j=off(offset(b,.44*s),normal,.36*s);
      rod(i,j,.272,green,0);
      rod(off(i,dir,.55),off(i,dir,1.07),.306,brass);
      rod(off(j,dir,-.55),off(j,dir,-1.07),.306,brass);
      rod(off(i,normal,.235),off(j,normal,.235),.045,moss,0,8);
    }
    const c=offset(off(a,dir,1.14),.97),e=offset(off(a,dir,6.25),.97);
    rod(off(a,dir,1.14),c,.11,brass);rod(off(a,dir,6.25),e,.11,brass);
    const spring=[];
    for(let j=0;j<=216;j++){
      const u=j/216,angle=u*tau*18;
      spring.push(c.clone().lerp(e,u).addScaledVector(normal,.22*Math.cos(angle)).addScaledVector(lateral,.22*Math.sin(angle)));
    }
    tube(spring,.067,brass,1,216);
  }
  for(const joint of [A,K,N]){
    rod(offset(joint,-.66),offset(joint,.66),.88,edge,0,24);
    for(const s of [-1,1]){
      rod(offset(joint,.66*s),offset(joint,.76*s),.75,brass,1,24);
      rod(offset(joint,.76*s),offset(joint,.87*s),.59,green,0,24);
      rod(offset(joint,.87*s),offset(joint,1.1*s),.37,rim,1,6);
      rod(offset(joint,1.1*s),offset(joint,1.15*s),.21,iron);
    }
  }
  tube([H(5.6),H(6.48),offset(N.clone().lerp(K,.23),-.78),offset(K,-.79),
    offset(off(K,Y,-2.4),-.98),offset(off(A,Y,1),-1.45),off(B,Y,.9),
    V(25,.2,-20),V(34,.15,-21),V(39,.12,-31)],.116,cord,2,112);
  // Rolled enamel lip, two-stage ventilated socket and luminous reflector.
  const shell=[[5.14,-1.4],[5.23,-1.31],[5.23,-1.11],[5.12,-1.04],[5.04,-.85],
    [4.97,-.42],[4.77,.22],[4.51,.8],[4.08,1.43],[3.56,2.02],[2.95,2.54],[2.21,2.94],[1.6,3.14],[1.42,3.31],[1.38,3.5]];
  turn(head,axis,shell,green,0,72);
  turn(head,axis,[[5.155,-1.41],[5.26,-1.33],[5.26,-1.245],[5.235,-1.22]],brass,1,72);
  turn(head,axis,shell.map(([r,h])=>[r-.095,h-.04]).reverse(),0xffd78b,3,72);
  turn(head,axis,[[1.38,3.45],[1.58,3.57],[1.58,3.78],[1.45,3.87],
    [1.31,5.38],[1.21,5.6],[.95,5.74],[0,5.77]],green,0);
  rod(H(3.61),H(3.71),1.6,brass,1,40);
  rod(H(5.68),H(5.88),.8,brass);
  rod(H(5.88),H(6.25),.42,cord);
  const q=orient(axis);
  for(let i=0;i<16;i++){
    const a=tau*i/16,radial=V(Math.sin(a),0,Math.cos(a)).applyQuaternion(q);
    rod(off(H(4.03),radial,1.406),off(H(5.24),radial,1.295),.106,cord,2,8);
    if(i%2===0)rod(off(H(3.1),radial,1.51),off(H(3.1),radial,1.86),.087,brass,1,8);
  }
  rod(H(1.35),H(3.37),1.01,iron);
  for(let i=0;i<5;i++)rod(H(1.5+i*.28),H(1.63+i*.28),1.06,brass);
  rod(H(.15),H(1.55),1.2,0xfff0b5,3,28,.82);
  add(new T.SphereGeometry(1.48,36,20),3,0xfff9dd,H(-.23));
  for(let j=0;j<bins.length;j++){
    const b=bins[j],geo=new T.BufferGeometry();
    for(const [name,arr] of [['position',b.positions],['normal',b.normal],['color',b.rgb]])
      geo.setAttribute(name,new T.Float32BufferAttribute(arr,3));
    geo.setIndex(b.idx);
    const mesh=new T.Mesh(geo,coats[j]);
    mesh.castShadow=mesh.receiveShadow=j!==3;lamp.add(mesh);
  }
  return H(-1.93);
}
