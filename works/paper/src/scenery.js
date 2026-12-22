import * as T from 'three';

// All measurements are in the same coordinates as the lake. Only the moving
// cutouts (clouds and swallows) need their own batches.
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const {sin,cos,PI,hypot} = Math;
const tau = 2*PI;
const ivory=0xffefd1, cream=0xfff6e1, red=0xdf4c32, wine=0x963727, ink=0x1a4252;
const gold=0xffb643, teal=0x1d716e;
const tint = (color,k) => new T.Color(color).multiplyScalar(k);

function paperTexture(random){
  const c=document.createElement('canvas'); c.width=c.height=512;
  const ctx=c.getContext('2d'), data=ctx.createImageData(512,512);
  for(let i=0;i<data.data.length;i+=4){
    const v=219+(random()+random())*21;
    data.data[i]=v;data.data[i+1]=v;data.data[i+2]=v-4;data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  ctx.lineWidth=.95;
  for(let i=0;i<4100;i++){
    const x=random()*512,y=random()*512,a=random()*PI,d=2+random()*9;
    ctx.strokeStyle=i%4?'#9a785b36':'#ffffffaa';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+d*cos(a),y+d*sin(a));ctx.stroke();
  }
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Batch the two faces of a fold with different tints. Project UVs onto the
// dominant local plane, so a tiny fold and the hills share a paper grain size.
function batch(){
  const xyz=[],rgb=[],uv=[],colors=new Map(),a=V(),b=V();
  function tri(A,B,C,tone){
    let color=colors.get(tone);
    if(!color){color=tone.isColor?tone:new T.Color(tone);colors.set(tone,color);}
    a.subVectors(B,A); b.subVectors(C,A); a.cross(b);
    const x=Math.abs(a.x),y=Math.abs(a.y),z=Math.abs(a.z),axis=x>y&&x>z?0:y>z?1:2;
    for(const p of [A,B,C]){
      xyz.push(p.x,p.y,p.z);
      uv.push((axis===0?p.z:p.x)*.16,(axis===1?p.z:p.y)*.16);
      rgb.push(color.r,color.g,color.b);
    }
  }
  function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k);}
  function flat(path){
    const pts=path.map(([x,y])=>new T.Vector2(x,y));
    return T.ShapeUtils.triangulateShape(pts,[]).map(face=>face.map(i=>path[i]));
  }
  // Draw from an object's local card plane, its front pointing along local +Z.
  function at(x,y,z,yaw=0,s=1){
    const c=cos(yaw)*s,h=sin(yaw)*s;
    function P(a,b,d=0){return V(x+c*a+h*d,y+b*s,z+c*d-h*a);}
    function face(path,k,depth=0){
      for(const f of flat(path))tri(P(...f[0],depth),P(...f[1],depth),P(...f[2],depth),k);
    }
    function panel(path,k,depth=0,thickness=.045,edge=ivory){
      face(path,k,depth);
      face(path,k,depth-thickness);
      path.forEach((p,i)=>{
        const q=path[(i+1)%path.length];
        quad(P(...p,depth),P(...q,depth),P(...q,depth-thickness),P(...p,depth-thickness),edge);
      });
    }
    function line(x0,y0,x1,y1,w,k,d=0){
      const scale=w*.5/(hypot(x1-x0,y1-y0)||1);
      const dx=(y0-y1)*scale,dy=(x1-x0)*scale;
      quad(P(x0+dx,y0+dy,d),P(x0-dx,y0-dy,d),P(x1-dx,y1-dy,d),P(x1+dx,y1+dy,d),k);
    }
    function rect(x,y,w,h,k,d=0){
      quad(P(x-w/2,y-h/2,d),P(x+w/2,y-h/2,d),P(x+w/2,y+h/2,d),P(x-w/2,y+h/2,d),k);
    }
    return {P,face,panel,line,rect};
  }
  function mesh(material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    return new T.Mesh(g,material);
  }
  return {tri,quad,at,mesh};
}

function mountain(b,x,z,h,w,yaw,k,snow,rand){
  const {P,panel}=b.at(x,-.2,z,yaw);
  const top=(rand()-.5)*.32*w,peak=P(top,h),ridge=P(-top*.45,0,1.8);
  const edge=[[-w,0],[(top-w)*.5,h*.503],[top,h],[(w+top)*.5,h*.5],[w,0]];
  panel(edge,cream,-.035,.16,ivory);
  for(const side of [-1,1]){
    const base=P(side*w*.987,0),face=tint(k,side<0?1.07:.87);
    const apex=P(top,h*.984);
    const mid=ridge.clone().lerp(base,.56);
    b.tri(base,mid,apex,tint(k,side<0?.97:.78));
    b.tri(mid,ridge,apex,face);
    // Pencil strokes run parallel to the fold, tapering on the valley side.
    const stroke=tint(k,side<0?.85:.7);
    const mark=(x,r)=>{
      const p=apex.clone().lerp(mid.clone().lerp(ridge,x),r);
      p.z+=.035*cos(yaw);p.x+=.035*sin(yaw);return p;
    };
    for(let i=0;i<8;i++){
      const x=.11+i*.09,r=.26+.05*cos(i*2.4)+.04*i;
      b.tri(mark(x,r),mark(x+.028,r-.016),mark(x+.013,r+.17+.023*sin(i*1.8)),stroke);
    }
    if(snow){
      const frost=side<0?cream:0xcce1d8;
      const cuts=[.217,.259,.181,.226,.16,.21,.256];
      // Snow follows the two planes of the accordion fold exactly.
      const pts=cuts.map((value,i)=>{
        const f=i/6;
        const l=f<.5?ridge.clone().lerp(mid,f*2):mid.clone().lerp(base,f*2-1);
        return peak.clone().lerp(l,value);
      });
      for(let i=1;i<pts.length;i++)b.tri(peak,pts[i-1],pts[i],frost);
    }
  }
}

function hill(b,x,z,yaw,n,rand){
  const {panel,line}=b.at(x,-.18,z,yaw);
  const pts=[],h=3+rand()*4;
  for(let i=0;i<=15;i++){
    const a=PI*i/15;
    pts.push([12.6*cos(a),h*sin(a)+rand()*.075]);
  }
  const k=[0x6ca684,0x90b272,0x65a78e][n%3];
  panel(pts,k,0,.13,0xc9d3a0);
  for(let i=0;i<25;i++){
    const a=(.12+.76*(i/24))*PI;
    const x=11.4*cos(a),y=.91*h*sin(a);
    line(x,y,x+.21,y+.035,.043,tint(k,1.46),.026);
  }
}

function backdrop(b,rand){
  // Front and two side wings of the paper theatre.
  for(const wing of [0,-1,1]){
    const yaw=-wing*PI/2;
    for(let tier=0;tier<2;tier++){
      for(let i=-4;i<=4;i++){
        const offset=(wing?47+tier*9:34+tier*8)+.41*cos(i*1.8+.74);
        const d=i*12+(tier===1?5:0)+2*rand();
        if(wing&&d>19)continue;
        const h=wing?7+rand()*6:8+rand()*7;
        const x=wing?wing*offset:d, z=wing?d:-offset;
        const color=tier===1?0xb6d5d6:[0x6aaba6,0x84b7b6,0x7aacb6][(i+4)%3];
        mountain(b,x,z,h*(tier?1.35:1),12+rand()*5,yaw,color,true,rand);
      }
    }
    for(let n=-4;n<=4;n++){
      const d=n*11,offset=(wing?39:28)+2*rand();
      if(wing&&d>14)continue;
      hill(b,wing?wing*offset:d,wing?d:-offset,yaw,n+4,rand);
    }
  }
}
// When the boat turns around, complete the horizon behind the overview camera.
// Keep the foreground clear when drawing and reuse both existing mesh batches.
function nearShore(land,forest){
  let seed=523;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<17;i++){
    const far=i%2;
    mountain(land,6*(i-8),48+9*far+rand(),8+rand()*5+far*6,
      12+rand()*5,PI,far?0xb7d9df:[0x6aaba6,0x84b7b6,0x7aacb6][i%3],true,rand);
  }
  for(let j=0;j<9;j++)hill(land,11*(j-4),40+rand()*3,PI,j,rand);
  for(const side of [-1,1]){
    for(let j=0;j<2;j++){
      const yaw=-side*PI/2;
      mountain(land,side*(46+rand()*2),25+12*j,9+rand()*6,15,yaw,0x7aacb6,true,rand);
      hill(land,side*(39+rand()*2),22+12*j,yaw,j,rand);
    }
  }
  for(let i=0;i<38;i++){
    const x=(i+rand()*.7-19)*1.95,z=32.6-rand()*2.1-.006*x*x;
    pineTree(forest,x,z,2.1+rand()*2.5,rand);
  }
}
function pineTree(b,x,z,h,rand){
  const k=[0x216458,0x428765,0x3f8175,0x347976,0x708e44,0x25846d][Math.floor(rand()*6)];
  const yaw=Math.atan2(-x,-z)+(rand()-.5)*.8;
  const {P,rect}=b.at(x,-.14,z,yaw,h);
  rect(0,.13,.062,.26,0x865537);
  b.quad(P(0,0,-.04),P(0,0,.04),P(0,.25,.04),P(0,.25,-.04),0x734738);
  for(let wing=0;wing<4;wing++){
    const a=yaw+PI/2*wing;
    const {P,face}=b.at(x,-.14,z,a,h);
    const g=tint(k,[.95,1.1,.78,1.15][wing]);
    const skew=.89+rand()*.14;
    const edge=[[0,.14],[.28*skew,.14],[.145,.405],[.218,.39],[.092,.65],[.151,.626],[0,1]];
    face(edge,g);face([[0,.14],[.023,.14],[0,.97]],tint(g,.68),.001);
    for(const [u,v] of [[.28*skew,.14],[.218,.39],[.151,.626]]){
      b.tri(P(.008,v+.008,.002),P(u,v,.002),P(.016,v+.026,.002),tint(g,1.31));
    }
  }
}
function shrub(b,x,z,s,yaw,rand){
  const {P}=b.at(x,-.08,z,yaw,s);
  for(let j=-1;j<=1;j++){
    const w=.38+j*.03,h=rand()*.45+.45;
    const u=j*.58, t=P(u,h,0), m=P(u*.48,h*.46,.18),bot=P(0,0);
    const k=[0x8aaf50,0x4d9674,0x317663,0x7c9d4b][Math.floor(rand()*4)];
    for(const side of [-1,1]){
      const pt=P(u*.58+side*w,h*.52,.04),col=tint(k,side===1?.78:1.16);
      b.tri(t,m,pt,col);b.tri(m,pt,bot,col);
    }
  }
}
function flower(b,x,z,s,yaw,color){
  const {P,line}=b.at(x,-.13,z,yaw,s);
  line(0,0,.15,.87,.058,teal);
  b.tri(P(.105,.43,.018),P(-.33,.6,.018),P(-.12,.36,.018),0x679064);
  b.tri(P(.105,.3,.018),P(.38,.54,.018),P(.34,.33,.018),0x729951);
  const pt=(theta,r,z)=>P(.15+r*cos(theta),.95+r*sin(theta),z);
  for(let j=0;j<6;j++){
    const a=tau*j/6;
    const base=pt(a,.02,.03),tip=pt(a,.31,.08);
    b.tri(base,pt(a+.63,.21,.018),tip,color);
    b.tri(base,tip,pt(a-.63,.21,.018),tint(color,.76));
    b.tri(pt(0,0,.103),pt(a,.104,.098),pt(a+tau/6,.104,.098),gold);
  }
}
function fence(b,x,z,yaw,s){
  const {line,panel}=b.at(x,-.12,z,yaw,s);
  for(let i=0;i<9;i++){
    const p=.46*i;
    panel([[p,0],[p+.29,0],[p+.29,.75],[p+.14,.85],[p,.75]],cream,0,.06,0xbd9f79);
  }
  for(const h of [.27,.61])line(-.08,h,4.07,h,.084,0xe2bc86,.024);
}
function cove(b,x,z,r){
  const n=12;
  for(let i=0;i<n;i++){
    const p=(j,h,s)=>V(x+r*cos(tau*j/n)*s,h,z+.64*r*sin(tau*j/n)*s);
    const a=p(i,.79,.84),c=p(i+1,.79,.84);
    b.quad(p(i,-.16,1),p(i+1,-.16,1),c,a,[0xbca27e,0xd4bc91,0xb99c79][i%3]);
    b.quad(a,c,p(i+1,.95,.84),p(i,.95,.84),0xd1c584);
    b.tri(p(i,.95,.84),p(i+1,.95,.84),V(x,.95,z),0x93b464);
  }
}

function lighthouse(b,x,z){
  cove(b,x,z,4.35);
  const {P,line,rect,face}=b.at(x,.945,z,-.23);
  function band(y1,y2,r1,r2,k,n=16){
    for(let i=0;i<n;i++){
      const p=(j,h,r)=>P(r*sin(tau*(j+.5)/n),h,r*cos(tau*(j+.5)/n));
      b.quad(p(i,y1,r1),p(i+1,y1,r1),p(i+1,y2,r2),p(i,y2,r2),k);
      if(r2>0)b.tri(p(i,y2,r2),p(i+1,y2,r2),P(0,y2),k);
    }
  }
  band(0,.34,1.83,1.79,ink);
  band(.34,.44,1.78,1.77,cream);
  for(let i=0;i<5;i++)band(.44+i*1.16,.44+(i+1)*1.16,1.65-i*.13,1.52-i*.13,i%2?red:cream);
  for(let i=0;i<2;i++){
    const z=1.655-.26*(i+1),y=2.96+i*2.32;
    rect(0,y,.52,.71,ink,z);
    rect(0,y,.31,.52,0xffc954,z+.02);rect(0,y,.042,.52,ink,z+.03);
    rect(0,y-.34,.67,.085,0x814632,z+.028);
  }
  rect(0,.93,.64,1.15,ink,1.62);
  rect(0,.9,.45,.94,0x517d75,1.64);
  line(-.44,1.45,0,1.68,.12,wine,1.69);line(.44,1.45,0,1.68,.12,red,1.69);
  band(6.22,6.55,.99,1.48,ink);band(6.55,6.72,1.48,1.48,cream);
  band(6.72,6.79,1.48,1.48,red);band(6.8,7.52,.93,.94,teal);
  band(7.51,7.66,1.07,1.1,ink);band(7.64,8.82,.92,.92,0xffc144,8);
  for(let i=0;i<16;i++){
    const a=(i+.5)*tau/16;
    const post=(h,r,d,w)=>b.quad(
      P(r*sin(a)-w*cos(a),h,r*cos(a)+w*sin(a)),P(r*sin(a)+w*cos(a),h,r*cos(a)-w*sin(a)),
      P(r*sin(a)+w*cos(a),d,r*cos(a)-w*sin(a)),P(r*sin(a)-w*cos(a),d,r*cos(a)+w*sin(a)),ink);
    post(6.75,1.4,7.44,.035);
    if(i%2===0)post(7.62,.94,8.85,.058);
    const r=1.41,a2=a+tau/16;
    for(const h of [7.11,7.4])b.quad(P(r*sin(a),h,r*cos(a)),P(r*sin(a),h+.055,r*cos(a)),
        P(r*sin(a2),h+.055,r*cos(a2)),P(r*sin(a2),h,r*cos(a2)),ink);
  }
  band(8.82,8.93,1.25,1.25,wine);
  band(8.93,9.85,1.24,.12,red);
  band(9.8,10.97,.048,.048,ink,5);
  band(9.78,10.02,.19,.16,gold,8);
  face([[0,10.94],[1.36,10.59],[0,10.29]],red);
  face([[.05,10.91],[.33,10.84],[.33,10.38],[.05,10.32]],cream,.01);
}

function cottage(b,x,y,z,yaw,s,k){
  const {P,rect,panel}=b.at(x,y,z,yaw,s);
  panel([[-1.17,0],[1.17,0],[1.17,1.82],[0,2.96],[-1.17,1.82]],cream,1.42,2.84,0xf0d3a1);
  // Eaves are separate cream card edges under the folded roof.
  for(const side of [-1,1]){
    const a=P(0,3.19,1.69),c=P(side*1.48,1.69,1.69);
    const d=P(side*1.48,1.69,-1.69),e=P(0,3.19,-1.69);
    b.quad(a,c,d,e,tint(k,side>0?.89:1.04));
    b.quad(a,c,P(side*1.48,1.53,1.69),P(0,3.03,1.69),ivory);
    b.quad(c,d,P(side*1.48,1.53,-1.69),P(side*1.48,1.53,1.69),wine);
    for(let q=1;q<6;q++){
      const f=q/6;
      b.quad(P(side*1.48*f,3.20-1.50*f,-1.68),P(side*1.48*f,3.20-1.50*f,1.68),
             P(side*(1.48*f+.028),3.17-1.50*f,1.68),P(side*(1.48*f+.028),3.17-1.50*f,-1.68),tint(k,.75));
    }
    for(const off of [-.72,.72]){
      const a=P(side*1.19,.69,off-.29),c=P(side*1.19,.69,off+.29);
      b.quad(a,c,P(side*1.19,1.38,off+.29),P(side*1.19,1.38,off-.29),teal);
      b.quad(P(side*1.2,.76,off-.2),P(side*1.2,.76,off+.2),P(side*1.2,1.29,off+.2),P(side*1.2,1.29,off-.2),0xffc05a);
    }
  }
  panel([[-.84,2.2],[-.47,2.2],[-.47,3.26],[-.84,3.26]],ivory,-.33,.35,0xc27756);
  panel([[-.91,3.21],[-.41,3.21],[-.41,3.36],[-.91,3.36]],wine,-.27,.46,red);
  rect(-.48,.69,.57,1.39,k,1.44);rect(-.47,1.02,.33,.39,ink,1.45);
  rect(.49,.98,.71,.74,teal,1.44);
  rect(.49,.98,.55,.58,0xffb545,1.45);
  rect(.49,.98,.062,.68,teal,1.46);rect(.49,.98,.62,.058,teal,1.46);
  rect(0,2.05,.38,.42,ink,1.44);rect(0,2.06,.21,.26,gold,1.45);
}

function sun(b){
  const {P,panel,line}=b.at(-22.4,19.6,-37,.04);
  const n=56, r=3.05;
  const path=Array.from({length:n},(_,i)=>[r*cos(i*tau/n),r*sin(i*tau/n)]);
  panel(path,0xff7637,0,.19,0xffbf71);
  for(let i=0;i<19;i++){
    const a=i*tau/19, d=r+.29+.16*sin(4*a),l= d+.61+.39*sin(a*8);
    line(d*cos(a),d*sin(a),l*cos(a),l*sin(a),.108,0xff923c);
    line((d+.23)*cos(a)-.089*sin(a),(d+.23)*sin(a)+.089*cos(a),
      (l+.18)*cos(a)-.089*sin(a),(l+.18)*sin(a)+.089*cos(a),.043,0xe87339);
  }
  for(let i=-25;i<26;i++){
    const u=i*.115,v=Math.sqrt((r-.07)**2-u*u);
    const p=(d,dv)=>P(.8*d-.6*(u+dv),.6*d+.8*(u+dv),.018);
    b.tri(p(-v,.024),p(v,.007),p(v*.39,-.045),i%3?0xff9f48:0xe9572d);
  }
}
function clouds(b,s){
  const {panel}=b.at(0,0,0,0,s);
  const top=[[-4.5,0],[-4.38,.44],[-4,.67],[-3.3,.69],[-3,.66],[-2.89,1.12],[-2.51,1.53],[-1.94,1.61],
      [-1.45,1.48],[-1.22,2.08],[-.81,2.55],[-.22,2.82],[.57,2.88],[1.28,2.65],[1.77,2.1],[1.94,1.23],[2.4,1.43],
      [3.07,1.39],[3.45,1.05],[3.72,.6],[4.52,.52],[4.91,.31],[5,0]];
  panel(top,0xb1cbcb,-.19,.12);
  panel(top.map(([x,y])=>[x-.27,y+.22]),cream,.02,.12,0xd8d7c0);
  panel(top.map(([x,y])=>[x*.72+.1,y*.51-.08]),0xfff7dc,.34,.14,0xd4d6d2);
}
function birds(b){
  for(let i=0;i<4;i++){
    const {P}=b.at(1.6*i,.6*sin(2*i),i%2?-.8:0,.42,1-i*.086);
    for(const j of [-1,1]){
      b.tri(P(0,0),P(j*.49,.39),P(j*.74,.29),ink);
      b.tri(P(0,0),P(j*.42,.22,.11),P(j*.74,.29),0x407070);
    }
  }
}

export function makeScenery(scene){
  let seed=17543;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const map=paperTexture(rand);
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  const skyMat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide});
  const land=batch(),sky=batch(),houses=batch(),forest=batch();
  const root=new T.Group();root.name='湖畔立体书';scene.add(root);
  function finish(batch,name,m=mat,shadow=false){
    const mesh=batch.mesh(m);mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=m===mat;root.add(mesh);return mesh;
  }
  backdrop(land,rand);nearShore(land,forest);sun(sky);
  finish(land,'远山');finish(sky,'铅笔太阳',skyMat);
  lighthouse(houses,8,-22.5);
  cottage(houses,4.88,-.1,-20.1,-.27,.88,red);
  cottage(houses,12.76,-.1,-21.4,-.45,1.15,teal);
  cottage(houses,-12.86,-.1,-20.25,.55,1.17,red);
  cottage(houses,-16.36,-.1,-18.86,.42,.85,0xda9143);
  cottage(houses,34,-.1,-8.76,-1.15,1.24,red);
  cottage(houses,35.77,-.1,-4.38,-1.04,1.01,0xe28933);
  fence(houses,-11.8,-18.78,.25,1);
  fence(houses,14.1,-17.75,-.52,1.04);
  fence(houses,32.7,-8.96,-1.23,1.56);
  finish(houses,'海岬灯塔和船屋',mat,true);
  for(let j=0;j<3;j++){
    for(let i=0;i<39;i++){
      const a=(-1.85+3.7*(i+rand()*.7)/38.7);
      const x=(31+j*3.7+rand()*1.7)*sin(a);
      const z=-(21+j*2.2+rand()*.75)*cos(a);
      if(x>2&&x<15.4&&z<-13&&z>-25 || x>-18.8&&x<-10&&z<-14&&z>-23 || x>29&&x<39&&z<-2&&z>-12)continue;
      pineTree(forest,x,z,1.78+rand()*2.55+j*.96,rand);
    }
  }
  for(let i=0;i<134;i++){
    const a=rand()*tau,r=1.053+rand()*.05;
    const x=29*sin(a)*r,z=-19*cos(a)*r;
    if(z>10&&Math.abs(x)<21&&i%6)continue;
    shrub(forest,x,z,.52+rand()*.87,-a,rand);
  }
  for(let i=0;i<26;i++){
    const a=rand()*tau;
    for(let j=0;j<3;j++){
      const angle=a+j*.027,r=1.05+rand()*.024;
      const x=29*sin(angle)*r,z=-19*cos(angle)*r;
      flower(forest,x,z,.57+rand()*.74,-angle+(rand()-.5)*.9,[red,cream,0xec9744][(i+j)%3]);
    }
  }
  finish(forest,'裁纸松林',mat,true);
  const drift=[
    [-8,18.2,-39,.92,.03],[19.8,15.4,-36,1.42,-.19],
    [43,14.1,2.8,1.23,-PI/2],[-44,13,-5,.93,PI/2]
  ].map(([x,y,z,s,a],i)=>{
    const b=batch();clouds(b,s);
    const m=finish(b,'云层 '+(i+1),skyMat);
    m.rotation.y=a;m.position.set(x,y,z);
    return t=>{m.position.x=x+cos(a)*sin(t*.1+i)*1.15;m.position.z=z-sin(a)*sin(t*.1+i)*1.15;};
  });
  const flock=batch();birds(flock);
  const swallows=finish(flock,'纸燕',skyMat);
  return t=>{
    for(const tick of drift)tick(t);
    swallows.position.set(-6+9*sin(t*.12),10+.52*cos(t*.43),-22-3.4*sin(t*.18));
    swallows.rotation.z=.16*sin(t*.81);
  };
}
