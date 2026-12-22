import * as T from 'three';
import {drawing,backboard,toolFinish} from './rackPrint.js';

// Static wall display, batched into painted wood and polished-metal passes.
export function makeRack(parent){
  const V=(...p)=>new T.Vector3(...p),up=V(0,1,0);
  const steel=0xb4b6af,edge=0xf6e6c6,iron=0x474643,black=0x292522,
    brass=0xe2ae60,oak=0xa95728,wood=0xc78240,red=0xbb2e1c;
  const bins=[0,1].map(()=>({position:[],normal:[],color:[],index:[],uv:[]}));
  const pose=new T.Matrix4();
  function hang(x,y,angle,dx=0,dy=0,s=1){
    pose.makeRotationZ(angle).scale(V(s,s,1)).setPosition(x+dx,y+dy,0)
      .multiply(new T.Matrix4().makeTranslation(-x,-y,0));
  }
  function put(g,color,matte=false){
    g.applyMatrix4(pose);
    const b=bins[+matte],k=b.position.length/3,tint=new T.Color(color);
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
      const c=matte?1:.94+.25*ny-.12*nx+.11*Math.cos(5*ny+nx);
      const x=p.getX(i),y=p.getY(i);
      b.position.push(x,y,p.getZ(i));
      if(!matte)b.uv.push(.17*x+.03*y,.14*y-.03*x);
      b.normal.push(nx,ny,nz);
      b.color.push(tint.r*c,tint.g*c,tint.b*c);
    }
    if(g.index)for(const j of g.index.array)b.index.push(j+k);
    else for(let j=0;j<p.count;j++)b.index.push(j+k);
    g.dispose();
  }
  function plate(x,y,z,pts,color,depth=.2,bevel=.055,matte=false,hole=null){
    const vertices=a=>a.map(p=>new T.Vector2(...p));
    const s=new T.Shape(vertices(pts));
    if(hole)s.holes.push(new T.Path(vertices(hole)));
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:!!bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
    put(g.translate(x,y,z),color,matte);
  }
  function rod(a,b,r,c,matte=false,end=r){
    const from=V(...a),diff=V(...b).sub(from),mid=from.clone().addScaledVector(diff,.5);
    const g=new T.CylinderGeometry(end,r,diff.length(),12);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,diff.normalize()));
    put(g.translate(...mid.toArray()),c,matte);
  }
  function pin(x,y,z,r,c=brass){
    rod([x,y,z-.13],[x,y,z],r,c);
    put(new T.BoxGeometry(1.24*r,.15*r,.025).rotateZ(.6).translate(x,y,z+.009),iron);
  }
  function peg(x,y){
    rod([x,y,-37.9],[x,y,-37.66],.35,iron);
    rod([x,y,-37.66],[x,y,-37.57],.27,brass);
    rod([x,y,-38],[x,y,-36.46],.115,iron);
    pin(x,y,-36.37,.205);
  }
  // Tapered rip saw with individual teeth and an open finger grip.
  hang(-14,22,.035,0,.33);
  const blade=[[0,0],[13.8,1.5],[13.8,.12]];
  for(let j=0;j<39;j++)blade.push([13.6-.34*j,.08-.103*j],[13.53-.34*j,-.16-.103*j]);
  blade.push([0,-4.04]);
  plate(-18.1,24.2,-37.39,blade,steel,.15,.015);
  plate(-18.1,24.2,-37.22,[[0,-.14],[13.8,1.36],[13.8,1.5],[0,0]],edge,.026,0);
  plate(-20.7,24.3,-37.62,[[0,0],[.45,.47],[3.2,.36],[4,-.14],[3.55,-.91],[3.82,-3.44],[4.28,-4.04],[3.72,-4.53],[.4,-4.72],[.15,-4.26],[.38,-3.66],[.18,-1.26]],
    oak,.75,.1,true,[[.9,-.7],[1.1,-3.47],[1.67,-3.83],[2.33,-3.45],[2.15,-1.04],[1.65,-.55]]);
  for(const y of [23.41,21.15]){
    rod([-17.72,y,-36.91],[-17.72,y,-36.73],.34,iron);
    pin(-17.72,y,-36.67,.22);
  }
  put(new T.TorusGeometry(.27,.04,6,12).translate(-6.72,24.53,-37.21),iron);
  for(let i=0;i<3;i++)rod([-16.67,23.4-i*.18,-37.22],[-14.3+i*.42,23.63-i*.18,-37.22],.04,iron);
  peg(-19.08,23.16);peg(-5.19,24.73);
  // Forged claw hammer and a ruled try square.
  const hammer=-17;
  hang(hammer,16.4,-.135,2.65,.34);
  rod([hammer,7,-37.1],[hammer,16.6,-37.1],.6,wood,true,.36);
  for(let i=0;i<3;i++)rod([hammer,7.5+.27*i,-37.1],[hammer,7.6+.27*i,-37.1],.606,oak,true);
  plate(hammer,16.4,-37.59,[[-2.53,-.8],[-2.53,.75],[-2.03,.75],[-1.78,.43],[-.98,.47],[-.67,.99],[.5,1.01],[1.96,.58],[2.81,-.08],[3.21,-.87],[1.66,-.2],[.91,-.29],[.72,-.92],[-.81,-.92],[-1.04,-.4],[-1.86,-.41],[-2.07,-.8]],iron,.87,.09);
  plate(hammer,16.4,-36.69,[[-2.48,-.68],[-2.48,.65],[-2.08,.65],[-2.08,-.68]],steel,.045,.03);
  pin(hammer,16.45,-36.5,.28);
  for(const x of [-18.4,-15.79])peg(x,15.78);
  hang(-11.28,7.28,-.03,8.35,11.74,.687);
  plate(-11,7.45,-37.49,[[0,0],[0,9.85],[6.4,9.85],[6.4,8.46],[1.38,8.46],[1.38,0]],steel,.25);
  plate(-11.28,7.28,-37.2,[[0,0],[1.83,0],[1.83,8.64],[0,8.64]],oak,.38,.05,true);
  for(const y of [8,11.5,15])pin(-10.4,y,-36.65,.17);
  for(let i=0;i<20;i++)put(new T.BoxGeometry(.04,i%4?.39:.8,.04).translate(-10.78+i*.31,16.86,-37.19),black);
  peg(-8.9,15.61);peg(-5.6,15.61);
  // Forged combination wrenches, each suspended through its ring.
  for(let i=0;i<3;i++){
    const x=3.35+3.02*i,top=[24.65,25.52,24.9][i],h=14.9-i*1.88,r=1-i*.084;
    hang(x,top,[-.021,.036,-.024][i]);
    put(new T.TorusGeometry(.75*r,.226*r,9,24).translate(x,top,-37.13),steel);
    peg(x,top+.39*r);
    const jaw=[[-.34,1.82],[-.51,1.27],[-1.07,.76],[-1.22,.14],[-1.02,-.48],[-.59,-.96],[-.69,.05],[.22,.62],[.84,.33],[.91,-.74],[1.27,-.12],[1.2,.52],[.73,1.01],[.38,1.54],[.33,1.85]];
    plate(x,top-h,-37.35,jaw.map(([a,b])=>[a*r,b*r]),steel,.42,.065);
    plate(x,top,-37.3,[[-.45*r,-.57*r],[.45*r,-.57*r],[.31*r,-1.85*r],[.32*r,-h+1.46*r],[-.32*r,-h+1.46*r],[-.31*r,-1.85*r]],steel,.32,.06);
    rod([x,top-h+2*r,-36.94],[x,top-1.66*r,-36.94],.083*r,iron);
  }
  // Crossed red pliers. Rounded sleeves follow the handles instead of
  // intersecting straight through the pivot.
  for(const [x,y,k,angle,grip] of [[13.1,20.82,1,.069,red],[18.15,21.85,.8,-.083,0x276260]]){
    hang(x,y,angle);
    for(const side of [-1,1]){
      const path=[[0,0],[.77,-1.32],[1.32,-3.24],[1.53,-5.85],[1.24,-8.51]].map(([a,b])=>V(x+a*side*k,y+b*k,-37.13));
      const tube=(pts,r,c)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),19,r,9,false),c,c===grip);
      tube(path,.31*k,iron);tube(path.slice(1),.485*k,grip);
      put(new T.SphereGeometry(.485*k,12,8).translate(...path.at(-1).toArray()),grip,true);
      rod(path[1].toArray(),path[1].clone().lerp(path[2],.095).toArray(),k*.5,brass);
      plate(x,y,-37.4,[[0,-.53],[.92,.43],[.68,1.23],[.29,4.35],[.05,4.45],[.02,1.61],[.26,.87],[.04,.49]].map(([a,b])=>[a*k*side,b*k]),steel,.51,.05);
      peg(x+side*1.21*k,y-.39);
    }
    pin(x,y,-36.69,.5*k,brass);
  }
  // Wooden screwdriver rail at the right edge.
  pose.identity();
  put(new T.BoxGeometry(4.85,.64,1.64).translate(23.22,18,-37.15),wood,true);
  for(const x of [21.18,25.26])pin(x,18,-36.22,.17);
  for(let j=0;j<3;j++){
    const x=21.7+j*1.54,top=[24.25,25.19,23.35][j],hue=[oak,red,wood][j];
    rod([x,9.4+j,-37.33],[x,19.4,-37.33],.159,steel);
    rod([x,18.42,-37.33],[x,19.18,-37.33],.416,brass);
    rod([x,19.19,-37.33],[x,top,-37.33],.45,hue,true,.63);
    put(new T.SphereGeometry(.63,12,8).translate(x,top,-37.33),hue,true);
    for(const y of [top-.6,top-.36])rod([x,y,-37.33],[x,y+.095,-37.33],.635,brass);
  }
  // Pin the study sheets directly to the rack and the timber wall. Corners
  // curl away from the board and the bowed lower edge catches the light.
  function study(x,y,w,angle,blue){
    const h=w*528/768,z=blue?-37.86:-37.63;
    hang(x,y,angle);
    put(new T.BoxGeometry(w,h,.055).translate(x,y,z-.059),blue?0x102632:0x8d6b3d,true);
    const sheet=new T.PlaneGeometry(w,h,20,12),p=sheet.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)/w+.5,v=.5-p.getY(i)/h;
      p.setZ(i,v*v*(.04+.082*Math.cos(u*13)**2+.46*(2*u-1)**6)+.035*Math.sin(24*u)**2);
    }
    sheet.computeVertexNormals();
    const paper=new T.Mesh(sheet,new T.MeshLambertMaterial({map:drawing(blue),emissive:0x170c03}));
    paper.position.set(x,y,z);paper.rotation.z=angle;paper.receiveShadow=true;
    paper.name=blue?'发条传动蓝图':'六号试制图 · 翻环';parent.add(paper);
    for(const side of [-1,1]){
      const a=x+side*(w/2-.56),b=y+h/2-.48;
      rod([a,b,z-.25],[a,b,z+.18],.15,brass);
      put(new T.SphereGeometry(.174,10,7).translate(a,b,z+.23),side>0?brass:red);
    }
  }
  study(-4.7,13.22,12.85,.039,false);
  study(-30.48,24.22,11.23,-.066,true);
  pose.identity();
  const board=new T.Mesh(new T.PlaneGeometry(50,22),new T.MeshLambertMaterial({map:backboard(bins)}));
  board.name='工具墙 · 松木背板';board.position.set(1.5,17,-37.83);board.receiveShadow=true;parent.add(board);
  for(const side of [-1,1]){
    const x=1.5+side*25,y=17+side*11;
    put(new T.BoxGeometry(51.4,.8,1.08).translate(1.5,y,-37.49),0x512e20,true);
    put(new T.BoxGeometry(51.4,.11,.14).translate(1.5,y+.21,-36.916),wood,true);
    put(new T.BoxGeometry(.8,21.2,.86).translate(x,17,-37.59),0x603628,true);
    put(new T.BoxGeometry(.09,21.2,.13).translate(x-.19,17,-37.12),oak,true);
    for(const s of [-1,1])pin(x,17+s*10.95,-36.85,.21);
  }
  bins.forEach((b,j)=>{
    const g=new T.BufferGeometry();
    for(const key of ['position','normal','color'])g.setAttribute(key,new T.Float32BufferAttribute(b[key],3));
    if(!j)g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    g.setIndex(b.index);
    const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,map:j?null:toolFinish(),specular:j?0x46281c:0xffedce,shininess:j?17:47}));
    m.name=j?'工具架 · 木柄与护套':'工具架 · 金属件';m.castShadow=m.receiveShadow=true;parent.add(m);
  });
}
