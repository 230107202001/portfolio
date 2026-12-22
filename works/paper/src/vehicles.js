import * as T from 'three';

// Local -Z points ahead. Both miniatures are cut out and folded in world units.
// Bake the folds, seams and tabs into a single set of triangles per vehicle.
const {sin,cos,PI} = Math;
const ink = 0x233651, red = 0xf03e24, darkRed = 0xb22e25, cream = 0xffefc8;
const kraft = 0xcb925b, honey = 0xffb536, carbon = 0x303038;
const sides = [-1,1];
const add = (a,b)=>a.map((v,i)=>v+b[i]);
const sub = (a,b)=>a.map((v,i)=>v-b[i]);
const mul = (a,t)=>a.map(v=>v*t);
const unit = a=>mul(a,1/Math.hypot(...a));
const lerp = (a,b,t)=>add(a,mul(sub(b,a),t));
const cross = ([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];

function cardStock(){
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx=c.getContext('2d'), pixels=ctx.createImageData(512,512);
  let seed=103;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<pixels.data.length;i+=4){
    const g=255-23*rand()**2;
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=g;
    pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<4700;i++){
    const x=rand()*512,y=rand()*512;
    ctx.strokeStyle=i%3?'rgba(255,255,246,.59)':'rgba(105,65,35,.19)';
    ctx.lineWidth=.25+rand();
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+rand()*11-4,y+rand()*5-3);ctx.stroke();
  }
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;
  return tex;
}

function workshop(){
  const points=[],colors=[],uv=[],paint=new T.Color();
  function tri(c,a,b,d){
    const n=cross(sub(b,a),sub(d,a)).map(Math.abs);
    const side=n.indexOf(Math.max(...n));
    paint.setHex(c);
    for(const p of [a,b,d]){
      points.push(...p);
      colors.push(paint.r,paint.g,paint.b);
      uv.push(p[side===0?2:0],p[side===1?2:1]);
    }
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,d,e,a);}
  function rod(c,a,b,r,count=7){
    const delta=sub(b,a);
    if(Math.hypot(...delta)<.00001)return;
    const dir=unit(delta),u=unit(cross(dir,Math.abs(dir[1])<.92?[0,1,0]:[1,0,0])),v=cross(dir,u);
    let prev=mul(u,r);
    for(let i=1;i<=count;i++){
      const t=2*PI*i/count,next=add(mul(u,r*cos(t)),mul(v,r*sin(t)));
      quad(c,add(a,prev),add(a,next),add(b,next),add(b,prev));
      tri(c,a,add(a,next),add(a,prev));tri(c,b,add(b,prev),add(b,next));
      prev=next;
    }
  }
  function seam(c,path,r=.007,n=4){
    for(let i=1;i<path.length;i++)rod(c,path[i-1],path[i],r,n);
  }
  function box(c,x,y,z,w,h,d){
    const p=(a,b,k)=>[x+a*w/2,y+b*h/2,z+k*d/2];
    for(const s of sides){
      quad(c,p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1));
      quad(c,p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1));
      quad(c,p(-1,-1,s),p(-1,1,s),p(1,1,s),p(1,-1,s));
    }
  }
  function finish(name){
    const g=new T.BufferGeometry();
    for(const [key,arr,n] of [['position',points,3],['color',colors,3],['uv',uv,2]]){
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
    }
    g.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({map:cardStock(),roughness:1,side:T.DoubleSide,vertexColors:true});
    const root=new T.Group(),shell=new T.Mesh(g,mat);
    shell.castShadow=shell.receiveShadow=true;
    root.name=name;root.add(shell);return root;
  }
  return {tri,quad,rod,seam,box,finish};
}

function raceNumber(root){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.translate(128,128);
  c.fillStyle='#ffefce';c.strokeStyle='#282e3e';c.lineWidth=6;
  c.beginPath();c.arc(0,0,121,0,2*PI);c.fill();c.stroke();
  c.beginPath();c.arc(-1,2,111,.4,5.05);c.lineWidth=2;c.stroke();
  c.beginPath();c.lineWidth=24;c.lineCap='round';c.lineJoin='round';
  c.moveTo(37,-53);
  c.bezierCurveTo(15,-88,-37,-45,-43,16);
  c.bezierCurveTo(-51,94,49,80,39,21);
  c.bezierCurveTo(34,-8,-9,-20,-42,22);c.stroke();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const label=new T.MeshStandardMaterial({map:tex,alphaTest:.45,roughness:1});
  const sticker=new T.PlaneGeometry(1,1);
  for(const s of [-1,0,1]){
    const badge=new T.Mesh(sticker,label);
    if(s){
      badge.position.set(.672*s,.564,-.06);badge.rotation.y=s*PI/2;
      badge.scale.setScalar(.363);
    }else{
      badge.position.set(0,.543,-1.218);badge.rotation.y=PI;badge.scale.setScalar(.323);
    }
    root.add(badge);
  }
}

export function makeCart(){
  const {quad,rod,seam,box,finish}=workshop();
  box(ink,0,.277,0,1.06,.13,2.31);
  box(kraft,0,.352,0,1.315,.061,2.344);
  box(0xab5431,0,.393,0,1.278,.028,2.293);
  const profile=[[.697,-1.212],[.81,-1.085],[.834,-.758],[.788,-.594],
    [.714,-.423],[.708,.57],[.753,1.05],[.665,1.199]];
  for(const s of sides){
    const x=.665*s,pt=([y,z])=>[x,y,z];
    for(let i=1;i<profile.length;i++){
      const a=pt(profile[i-1]),b=pt(profile[i]),a0=[x,.349,a[2]],b0=[x,.349,b[2]];
      quad(i===1?0xe43420:red,a,b,b0,a0);
      quad(kraft,a,b,add(b,[-.052*s,0,0]),add(a,[-.052*s,0,0]));
      quad(0xca3320,...[a,b,b0,a0].map(p=>add(p,[-.052*s,0,0])));
      const stripe=(y,z)=>[x+.002*s,y,z];
      quad(cream,stripe(.449,a[2]),stripe(.449,b[2]),stripe(.489,b[2]),stripe(.489,a[2]));
    }
    seam(ink,profile.map(pt),.011);
    seam(cream,profile.map(p=>add(pt(p),[-.036*s,.007,0])),.012);
    for(const z of [-.46,.45])seam(darkRed,[[x,.385,z],[x,.71,z]],.009);
    for(const z of [-.537,.34,1.1])rod(honey,[x,.636,z],[x+s*.014,.636,z],.024,9);
    for(let j=0;j<4;j++){
      const z=.5+j*.111;
      seam(ink,[[x*1.005,.554,z],[x*1.005,.653,z+.044]],.013);
    }
  }
  // Bent driver's fairing. Both stripes turn over the same cut edge.
  const body=[[.35,-1.212],...profile.slice(0,4),[.399,-.594]];
  for(let j=1;j<body.length;j++){
    const [ya,za]=body[j-1],[yb,zb]=body[j];
    const side=(x,y,z)=>[x,y,z];
    quad(j===1?0xe03920:red,side(-.665,ya,za),side(.665,ya,za),side(.665,yb,zb),side(-.665,yb,zb));
    const stripe=(x,y,z)=>[x,y+.003,z-.003];
    for(const s of sides)for(const [a,b] of [[.178,.304],[.334,.351]]){
      quad(cream,stripe(a*s,ya,za),stripe(a*s,yb,zb),stripe(b*s,yb,zb),stripe(b*s,ya,za));
    }
  }
  box(cream,0,.354,-1.222,1.354,.048,.056);
  box(ink,0,.321,-1.222,1.359,.023,.056);
  box(red,0,.505,1.167,1.33,.32,.068);
  box(cream,0,.481,1.207,1.325,.051,.014);
  for(const s of sides){
    const lamp=(c,r,a,b)=>rod(c,[s*.486,.543,a],[s*.486,.543,b],r,16);
    lamp(ink,.106,-1.21,-1.228);lamp(honey,.088,-1.228,-1.236);lamp(cream,.063,-1.237,-1.244);
    lamp(darkRed,.066,1.199,1.223);
    for(const z of [-.812,.798]){
      const wheel=(c,r,a,b)=>rod(c,[s*a,.225,z],[s*b,.225,z],r,20);
      wheel(carbon,.225,.50,.696);wheel(0x181d28,.176,.696,.708);
      wheel(kraft,.144,.708,.711);wheel(cream,.126,.711,.715);
      wheel(red,.084,.715,.72);wheel(ink,.036,.72,.725);
    }
  }
  for(const z of [-.812,.798])rod(carbon,[-.59,.225,z],[.59,.225,z],.056,10);
  for(const z of [.151,1.034]){
    box(ink,0,.489,z-.247,1.119,.12,.451);
    box(0x22575d,0,.739,z,1.12,.578,.092);
    box(ink,0,.959,z,1.138,.126,.132);
    box(cream,0,1.031,z,1.108,.014,.116);
    for(let j=-3;j<=3;j++){
      box(0x357577,j*.149,.698,z-.057,.124,.293,.031);
    }
    const bar=z-.7;
    for(const s of sides){
      seam(ink,[[s*.537,.541,bar+.126],[s*.537,.782,bar],[s*.478,.843,bar]],.035,10);
    }
    rod(ink,[-.49,.843,bar],[.49,.843,bar],.028,10);
    for(const s of sides){
      rod(0x2c454a,[s*.157,.843,bar],[s*.444,.843,bar],.032,9);
      for(const x of [.159,.438])rod(honey,[s*(x-.008),.843,bar],[s*(x+.008),.843,bar],.034,9);
    }
  }
  const root=finish('纸上过山车 · 06');
  raceNumber(root);return root;
}

export function makeBoat(){
  const {tri,quad,rod,seam,box,finish}=workshop();
  // A folded paper hull: lower chines, tucked bows, then the contrasting
  // folds that run inwards from both ends. The middle remains open.
  // Cut the cabin floor against the actual planes of the six folded
  // panels so even an opaque lake can pass under the cockpit.
  const deck=.103,centre=[0,deck,0];
  function deckCut(a,b){return lerp(a,b,(deck-a[1])/(b[1]-a[1]));}
  for(const s of sides){
    const mid=[s*.802,.275,0],keel=[s*.442,-.167,0];
    for(const end of sides){
      const tip=[0,end<0?.658:.578,1.95*end],gunwale=[s*.563,.419,1.097*end];
      const chine=[s*.419,-.129,.942*end],lowTip=[0,-.074,1.535*end];
      tri(cream,mid,keel,gunwale);tri(0xf1ce93,gunwale,keel,chine);
      tri(0xfff5d9,gunwale,chine,tip);tri(0xe7bd83,chine,lowTip,tip);
      const edge=[mid,gunwale,tip],low=[keel,chine,lowTip];
      const band=(i,t)=>add(lerp(edge[i],low[i],t),[s*.01,0,0]);
      // Stripe and dark pencil trim remain on each individual triangular facet.
      const a=lerp(gunwale,keel,.18),b=lerp(gunwale,keel,.34);
      const d=lerp(chine,tip,.82),e=lerp(chine,tip,.66);
      const offset=p=>add(p,[s*.008,0,0]);
      quad(red,band(0,.18),offset(a),offset(b),band(0,.34));
      quad(darkRed,offset(a),band(1,.18),band(1,.34),offset(b));
      quad(red,band(1,.18),offset(d),offset(e),band(1,.34));
      quad(darkRed,offset(d),band(2,.18),band(2,.34),offset(e));
      const line=[band(0,.18),offset(a),band(1,.18),offset(d),band(2,.18)];
      seam(ink,line,.006);
      seam(kraft,[keel,gunwale,chine,tip],.005);
      seam(ink,edge,.015);seam(cream,edge.map(p=>add(p,[-s*.016,.013,0])),.013);
      const bowFold=[0,.153,.923*end];
      tri(cream,gunwale,tip,bowFold);
      tri(0xe9b364,gunwale,bowFold,chine);
      const coaming=[deckCut(mid,keel),deckCut(keel,gunwale),deckCut(gunwale,chine),
        deckCut(chine,bowFold),[0,deck,.923*end]];
      tri(0xcf8e4e,bowFold,coaming[3],coaming[4]);
      for(let i=0;i<coaming.length-1;i++){
        tri(0xdba76f,centre,coaming[i],coaming[i+1]);
      }
      seam(0x91603a,coaming,.008);
      for(let j=0;j<3;j++){
        const p=lerp(coaming[0],coaming[1],j/3);
        const q=lerp(coaming[0],coaming[1],(j+1)/3);
        const u=[0,deck+.001,p[2]],v=[0,deck+.001,q[2]];
        quad(j%2?0xddad72:0xefbe86,u,add(p,[0,.001,0]),add(q,[0,.001,0]),v);
        seam(0xa36b41,[u,p],.004);
      }
      seam(0xbe8a59,[gunwale,bowFold,tip],.008);
      seam(ink,[gunwale,bowFold],.009);
      for(let i=0;i<10;i++){
        const v=i/10;
        const p=lerp(mid,gunwale,v),q=lerp(mid,gunwale,v+.051);
        seam(0x5e605c,[add(p,[-s*.018,-.042,0]),add(q,[-s*.018,-.041,0])],.004);
      }
    }
  }
  for(const z of [-.592,.492]){
    box(kraft,0,.173,z,1.045,.045,.298);
    box(0xffd99c,0,.203,z,1.052,.018,.281);
    seam(ink,[[-.523,.21,z+.14],[.523,.21,z+.14]],.006);
    for(const s of sides){
      rod(ink,[s*.465,.211,z],[s*.465,.222,z],.015);
      box(kraft,s*.367,.131,z,.042,.074,.274);
    }
  }
  // Hand-cut pennant, attached behind the passenger's shoulder.
  const stem=[.413,.288,1.124],top=[.473,1.433,1.12];
  rod(kraft,stem,top,.023,9);rod(ink,top,add(top,[0,.037,0]),.029,8);
  const a=lerp(stem,top,.915),b=lerp(stem,top,.65);
  const edge=[.618,1.407,1.422],end=[.614,1.121,1.417];
  quad(red,a,edge,end,b);
  const cut=[.504,1.231,1.583];
  tri(darkRed,edge,end,cut);
  tri(red,edge,cut,[.408,1.354,1.854]);tri(red,end,cut,[.42,1.096,1.84]);
  seam(cream,[lerp(a,b,.13),lerp(edge,end,.13)],.008);
  for(const k of [.656,.911])rod(cream,lerp(stem,top,k),lerp(stem,top,k+.024),.031);
  return finish('湖上的折纸船');
}
