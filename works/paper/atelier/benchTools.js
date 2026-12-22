import * as T from 'three';

// Static, tabletop-scale props. Coordinates on the bench are (x,z); the
// long axis of a tool is local +X. Batch each finish on each side together.
const {PI,cos,sin,atan2,hypot}=Math, TAU=2*PI;
const steel=0xa5a9a7, nickel=0xc8c7b8, dark=0x434649, brass=0xd89c47,
      brassEdge=0xf4ce7e, ink=0x30241f, enamel=0xecaf32, red=0xb52f21;
const v=(...p)=>new T.Vector3(...p);
const up=v(0,1,0);

function kit(parent,label){
  const groups=[[],[]];
  function batch(geo,color,model,metal=true){
    geo.applyMatrix4(model);
    groups[metal?0:1].push([geo,new T.Color(color)]);
  }
  function finish(){
    groups.forEach((list,j)=>{
      const n=list.reduce((sum,[g])=>sum+g.attributes.position.count,0);
      const xyz=new Float32Array(3*n),normal=new Float32Array(3*n),rgb=new Float32Array(3*n),indices=[];
      let cursor=0;
      for(const [g,c] of list){
        const count=g.attributes.position.count;
        xyz.set(g.attributes.position.array,cursor*3);normal.set(g.attributes.normal.array,cursor*3);
        for(let k=0;k<count;k++){
          const off=(k+cursor)*3;
          // A cool overhead reflection and warm workbench bounce in steel.
          const ny=normal[off+1],r=j?1:.85+.13*ny+.16*cos(6*normal[off]+ny);
          rgb[off]=c.r*r*(1-.095*ny);rgb[off+1]=c.g*r;rgb[off+2]=c.b*r*(1+.14*ny);
        }
        if(g.index)for(const x of g.index.array)indices.push(x+cursor);
        else for(let k=0;k<count;k++)indices.push(k+cursor);
        cursor+=count;
      }
      const geo=new T.BufferGeometry();
      for(const [name,data] of [['position',xyz],['normal',normal],['color',rgb]])geo.setAttribute(name,new T.BufferAttribute(data,3));
      geo.setIndex(indices);geo.computeBoundingSphere();
      const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:j?18:57,specular:j?0x3b2a18:0xd4cfbf});
      const object=new T.Mesh(geo,mat);
      object.castShadow=object.receiveShadow=true;object.name=label+(j?' · 木漆':' · 金属');
      parent.add(object);
    });
  }
  function frame(x,y,z,heading=0,tilt=0){
    const basis=new T.Matrix4().makeRotationY(-heading).multiply(new T.Matrix4().makeRotationZ(tilt)).setPosition(x,y,z);
    const add=(g,color,metal=true)=>batch(g,color,basis,metal);
    function rod(a,b,r,color,segments=20,r2=r,metal=true){
      const start=v(...a),end=v(...b),dir=end.clone().sub(start);
      const g=new T.CylinderGeometry(r2,r,dir.length(),segments);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
      g.translate(...start.lerp(end,.5).toArray());add(g,color,metal);
    }
    const axis=(x0,x1,r,c,n=24,r2=r)=>rod([x0,0,0],[x1,0,0],r,c,n,r2);
    function block(x,y,z,l,h,w,c,m=true,rot=0){
      add(new T.BoxGeometry(l,h,w).rotateY(-rot).translate(x,y,z),c,m);
    }
    function extrude(shape,y,h,c,b=.04,m=true){
      // The shape's XY drawing plane becomes the horizontal XZ plane.
      const g=new T.ExtrudeGeometry(shape,{depth:h-2*b,bevelSize:b,
        bevelThickness:b,bevelSegments:2,curveSegments:10});
      g.rotateX(PI/2).translate(0,y+h-b,0);add(g,c,m);
    }
    function thread(start,end,r,pitch,color,wire){
      const turns=(end-start)/pitch;
      class Helix extends T.Curve{
        getPoint(t,out=v()){return out.set(start+t*(end-start),cos(t*TAU*turns)*r,sin(t*TAU*turns)*r);}
      }
      add(new T.TubeGeometry(new Helix(),Math.ceil(13*turns),wire,5,false),color);
    }
    return {add,block,axis,rod,extrude,thread};
  }
  return {frame,finish};
}
function polygon(coords){
  const shape=new T.Shape();shape.moveTo(...coords[0]);
  coords.slice(1).forEach(q=>shape.lineTo(...q));shape.closePath();return shape;
}
function roundRect(x,z,l,w,r){
  const q=new T.Shape(),u=x+l,b=z+w;
  q.moveTo(x+r,z);q.lineTo(u-r,z);q.quadraticCurveTo(u,z,u,z+r);
  q.lineTo(u,b-r);q.quadraticCurveTo(u,b,u-r,b);
  q.lineTo(x+r,b);q.quadraticCurveTo(x,b,x,b-r);
  q.lineTo(x,z+r);q.quadraticCurveTo(x,z,x+r,z);
  return q;
}
// Engravers' digits laid into the wood face, with no runtime typeface.
const figures=['012345','12','01643','01623','5612','05623','056423','012','0123456','012356'];
const segments=[[0,0,1,0],[1,0,1,1],[1,1,1,2],[1,2,0,2],[0,2,0,1],[0,1,0,0],[0,1,1,1]];
function digits(tool,num,x,y,z,size,color){
  const text=String(num);
  for(let j=0;j<text.length;j++)for(const i of figures[text[j]]){
    const [x1,z1,x2,z2]=segments[i],cx=x+size*((j-(text.length-1)/2)*1.45+(x1+x2-1)/2);
    const cz=z+size*((z1+z2)*.5-1);
    tool.block(cx,y,cz,(Math.abs(x2-x1)+.16)*size,.012,(Math.abs(z2-z1)+.16)*size,color,false);
  }
}
function rule({frame}){
  const pivots=[[-30.9,-1.45],[-29.8,10.6],[-26.6,-1.08],[-25.3,10.96]];
  for(let j=0;j<3;j++){
    const [x,z]=pivots[j],[u,w]=pivots[j+1],l=hypot(u-x,w-z);
    const t=frame(x,.02+j*.395,z,atan2(w-z,u-x));
    t.extrude(roundRect(-.65,-.72,l+1.3,1.44,.45),0,.36,enamel,.035,false);
    for(const s of [-1,1]){
      t.block(l/2,.145,s*.757,l-.12,.034,.012,0x9e5d2d,false);
      t.block(l/2,.366,s*.655,l-.3,.014,.015,0xc17530,false);
    }
    for(let k=0;k<=100;k++){
      const x=.96+k*(l-1.92)/100;
      const major=k%10===0,d=major?.42:k%5===0?.31:.185;
      const color=k===50?red:ink;
      for(const s of [-1,1])t.block(x,.367,s*(.65-d/2),major?.037:.017,.013,d,color,false);
      if(major)digits(t,k/10+10*j,x,.369,0,.145,color);
    }
    for(const end of [0,l]){
      t.rod([end,.35,0],[end,.387,0],.38,brass,24);
      t.rod([end,.386,0],[end,.405,0],.27,brassEdge,24,.235);
      t.rod([end,.404,0],[end,.435,0],.145,dark,18,.13);
      t.block(end,.437,0,.21,.01,.04,ink,true,.62);
    }
  }
}
function nut({frame},x,z,r,angle){
  const t=frame(x,0,z,angle);
  const shape=polygon(Array.from({length:6},(_,i)=>[r*cos(i*PI/3),r*sin(i*PI/3)]));
  const bore=new T.Path();bore.absarc(0,0,.49*r,0,TAU,true);shape.holes.push(bore);
  t.extrude(shape,0,r*.77,steel,r*.067);
  for(let i=0;i<5;i++)t.add(new T.TorusGeometry(r*.49,r*.036,5,28).rotateX(PI/2).translate(0,r*(.103+.132*i),0),dark);
}
function bolt({frame}){
  const t=frame(-32.1,1.097,-6.3,1.76,-.052);
  t.axis(0,.12,1.02,steel,6,1.21);t.axis(.12,1,1.21,steel,6);
  t.axis(1,1.12,1.21,steel,6,1);t.axis(1.12,1.33,1.03,nickel);
  t.axis(1.33,8.55,.54,steel);t.axis(8.55,8.78,.54,nickel,20,.42);
  t.thread(3.35,8.48,.55,.275,nickel,.089);
}
function wrench({frame}){
  const t=frame(25.8,0,-2.3,1.289);
  // One forged outline, interrupted by an open jaw and a twelve-point box end.
  const s=new T.Shape();
  s.moveTo(-2.18,-1.17);
  s.bezierCurveTo(-1.3,-2.27,1.04,-2.17,1.76,-1.23);
  s.quadraticCurveTo(2.06,-.87,3.08,-.8);
  s.lineTo(12.42,-.75);s.quadraticCurveTo(12.99,-.79,13.37,-1.2);
  s.bezierCurveTo(15.7,-3.25,18.1,-.31,16.07,1.27);
  s.quadraticCurveTo(14.76,2.31,13.36,1.21);
  s.quadraticCurveTo(12.91,.8,12.2,.75);s.lineTo(3.05,.79);
  s.quadraticCurveTo(2.35,.83,1.78,1.37);
  s.bezierCurveTo(.63,2.52,-1.11,2.27,-1.71,1.68);
  s.lineTo(-1.83,1.43);s.lineTo(.27,1.07);s.lineTo(.75,.23);
  s.lineTo(.52,-.57);s.lineTo(-.09,-.98);s.lineTo(-2.17,-.86);s.closePath();
  const box=new T.Path();
  for(let k=0;k<24;k++){
    const angle=-k*PI/12,r=k%2?1.03:1.19;
    box[k?'lineTo':'moveTo'](14.85+cos(angle)*r,sin(angle)*r);
  }
  box.closePath();s.holes.push(box);
  t.extrude(s,.02,.65,steel,.099);
  t.extrude(roundRect(2.82,-.54,9.68,1.08,.47),.65,.085,nickel,.038);
  t.extrude(roundRect(2.96,-.44,9.4,.88,.42),.734,.046,0x707774,.018);
  digits(t,17,3.91,.795,0,.285,nickel);digits(t,17,11.39,.795,0,.285,nickel);
  for(const z of [-.18,0,.18])t.block(7.69,.794,z,5.24-2*Math.abs(z),.027,.042,nickel);
}
function driver({frame}){
  const t=frame(24.37,.361,-13.7,1.115,.069);
  t.block(.38,0,0,.76,.205,.76,steel);
  t.axis(.76,1.66,.401,nickel,6,.302);t.axis(1.66,10.47,.3,steel);
  const profile=[[0,10.31],[.79,10.31],[.9,10.48],[.99,10.95],[.84,11.32],[.83,11.66],
    [1.14,12.4],[1.25,13.04],[1.35,15.19],[1.25,17.15],[1.18,17.8],[.95,18.21],[.61,18.49],[0,18.6]];
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48).rotateZ(-PI/2);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const d=x<12||x>17.8?1:1-.085*(.5+.5*cos(8*atan2(z,y)));
    pos.setXYZ(i,x,y*d,z*d);
  }
  g.computeVertexNormals();t.add(g,red,false);
  t.axis(10.2,10.35,.72,brass,36,.94);t.axis(10.35,10.82,.94,brassEdge,36);
  t.axis(10.82,10.94,.95,brass,36);
  t.axis(11.44,11.52,.85,0x932518);t.axis(11.56,11.64,.85,brassEdge);
  t.axis(17.84,17.92,1.17,brass,36,1.12);
}
function screw({frame},x,z,yaw){
  const t=frame(x,.724,z,yaw,-.097);
  t.axis(0,.28,.69,steel);t.axis(.28,.79,.69,nickel,24,.23);
  t.axis(.79,4.13,.227,dark);t.axis(4.13,4.83,.23,nickel,20,.013);
  t.thread(.82,4.2,.23,.315,steel,.086);
  for(const a of [0,PI/2]){
    t.rod([-.003,-.39*sin(a),-.39*cos(a)],[-.003,.39*sin(a),.39*cos(a)],.07,ink,6);
  }
}
export function makeTools(parent){
  const left=kit(parent,'铜铰折尺与六角螺母'),right=kit(parent,'扳手与螺丝刀');
  rule(left);nut(left,-26.35,-6.52,1.52,.41);nut(left,-29.59,-4.6,1.27,.18);
  nut(left,-25.37,-3.52,.98,.43);bolt(left);left.finish();
  wrench(right);driver(right);screw(right,24.61,4.4,1.32);screw(right,29.6,-12.3,.67);right.finish();
}
