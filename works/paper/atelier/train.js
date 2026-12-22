import * as T from 'three';

// Coach coordinates are metres. Forward is -Z and the rail centres are at X = ±0.61.
const {PI,sin,cos,hypot,abs}=Math,sides=[-1,1],tau=2*PI;
const ink=0x151923,graphite=0x374152,rubber=0x232931,navy=0x102d36,sea=0x16505a,
  trim=0x367179,red=0xbe281e,wine=0x761e22,oxblood=0x4d1b20,
  bronze=0x945329,brass=0xd49a47,gilt=0xf4c977,cream=0xffedc1,stitch=0xe5b470;
const enamel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x725344,shininess:49});
const alloy=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffd994,shininess:32});
// Microscopic grain is mipmapped, so stitched pads stay calm in the distance.
function grain(){
  const pixels=new Uint8Array(128*128*4);
  let seed=107;
  for(let i=0;i<pixels.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    pixels[i]=pixels[i+1]=pixels[i+2]=215+(seed>>>27);
    pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
const leather=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x47434a,shininess:15,map:grain()});
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const normalize=a=>{const length=hypot(...a)||1;return a.map(v=>v/length);};
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];

// All parts with the same finish share a single indexed buffer per coach.
// Adjacent tube segments share a cross section so highlights follow the bends.
function batch(mat){
  const positions=[],normals=[],rgb=[],indices=[],paint=new T.Color();
  function point(c,p,n){
    paint.setHex(c);positions.push(...p);normals.push(...n);rgb.push(paint.r,paint.g,paint.b);
    return positions.length/3-1;
  }
  function quad(c,a,b,d,e,end=c,N=normalize(cross(sub(b,a),sub(e,a))),M=N){
    const i=point(c,a,N);point(c,b,N);point(end,d,M);point(end,e,M);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function face(c,p){
    const N=normalize(cross(sub(p[1],p[0]),sub(p.at(-1),p[0])));
    const n=N.map(abs),k=n.indexOf(Math.max(...n));
    const contour=p.map(pt=>new T.Vector2(pt[k===0?2:0],pt[k===1?2:1]));
    const base=positions.length/3;
    for(const pt of p)point(c,pt,N);
    for(const [i,j,l] of T.ShapeUtils.triangulateShape(contour,[])){
      // Match the normal to the actual winding, whatever plane the face lies on.
      if(cross(sub(p[j],p[i]),sub(p[l],p[i]))[k]*N[k]>0)indices.push(base+i,base+j,base+l);
      else indices.push(base+i,base+l,base+j);
    }
  }
  function extrude(a,b,front,side,back=front){
    face(front,a);face(back,b);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(side,a[i],a[j],b[j],b[i]);
    }
  }
  function join(i,j,n){
    for(let k=0;k<n;k++){
      const l=(k+1)%n;
      indices.push(i+k,i+l,j+l,i+k,j+l,j+k);
    }
  }
  function tube(c,P,r,n=8,caps=false){
    let u,last;
    for(let j=0;j<P.length;j++){
      const p=P[j],t=normalize(sub(P[Math.min(j+1,P.length-1)],P[Math.max(0,j-1)]));
      const v=u?normalize(cross(t,u)):normalize(cross(t,abs(t[1])>.94?[1,0,0]:[0,1,0]));
      u=cross(v,t);
      const edge=[],start=positions.length/3;
      for(let i=0;i<n;i++){
        const a=i*tau/n,N=u.map((x,k)=>x*cos(a)+v[k]*sin(a));
        const q=p.map((x,k)=>x+r*N[k]);
        edge.push(q);point(c,q,N);
      }
      if(j)join(last,start,n);
      if(caps&&(j===0||j===P.length-1))face(c,edge);
      last=start;
    }
  }
  function rod(c,a,b,r,n=10,caps=true){tube(c,[a,b],r,n,caps);}
  function box(c,x,y,z,w,h,d){
    const frame=sign=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[x+a*w/2,y+b*h/2,z+sign*d/2]);
    extrude(frame(-1),frame(1),c,c);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    if(mat.map){
      const uv=[];
      for(let i=0;i<positions.length;i+=3){
        const x=positions[i],y=positions[i+1],z=positions[i+2];
        uv.push(4*x+2*z,4*y-3*z);
      }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    g.setIndex(indices);
    const mesh=new T.Mesh(g,mat);
    mesh.castShadow=mesh.receiveShadow=true;
    return mesh;
  }
  return {quad,face,extrude,rod,tube,box,finish};
}

// One instanced wheel assembly for all eight rollers of each car. The embossed
// spoke pattern turns on the outboard end of the axle, clear of the fixed yoke.
let wheelStock;
function wheels(){
  if(!wheelStock){
    const w=batch(enamel),axle=(color,r,a,b,n=14)=>w.rod(color,[a,0,0],[b,0,0],r,n);
    axle(rubber,.129,-.081,.081,18);axle(graphite,.105,-.084,.084);
    axle(bronze,.08,-.088,.088);axle(ink,.049,-.093,.172);
    axle(ink,.093,.162,.17);axle(brass,.083,.17,.176);
    axle(navy,.072,.176,.177);
    for(let i=0;i<5;i++){
      const a=tau*i/5,y=cos(a),z=sin(a);
      w.rod(brass,[.178,.015*y,.015*z],[.178,.077*y,.077*z],.009,5,false);
    }
    axle(gilt,.032,.177,.185,10);axle(graphite,.017,.185,.19,6);
    wheelStock=w.finish().geometry;
  }
  const set=new T.InstancedMesh(wheelStock,enamel,8);
  set.instanceMatrix.setUsage(T.DynamicDrawUsage);
  set.castShadow=set.receiveShadow=true;
  return set;
}
const rotor=new T.Matrix4();
function spin(set,s){
  let i=0;
  for(const side of sides)for(const z of [-.535,.535])for(let lower=0;lower<2;lower++){
    const r=lower ? .08 : .129,k=r/.129,angle=(lower?1:-1)*s/r,c=k*cos(angle),d=k*sin(angle);
    rotor.set(side,0,0,side*.61, 0,c,-side*d,lower?-.255:.129, 0,d,side*c,z, 0,0,0,1);
    set.setMatrixAt(i++,rotor);
  }
  set.instanceMatrix.needsUpdate=true;
}
function bogies({box,rod,tube,extrude},index){
  box(ink,0,.266,0,1.18,.112,1.52);
  box(bronze,0,.328,0,1.34,.046,1.62);
  box(brass,0,.354,0,1.35,.018,1.62);
  for(const s of sides){
    for(const z of [-.535,.535]){
      rod(ink,[s*.729,-.034,z],[s*.729,-.139,z],.054,10);
      const plate=x=>[[-.141,.205],[.141,.205],[.132,.057],[.066,-.25],[.042,-.308],
        [-.041,-.308],[-.066,-.25],[-.132,.057]].map(([dz,y])=>[x*s,y,z+dz]);
      extrude(plate(.77),plate(.723),navy,ink);
      for(const d of sides)tube(trim,[[s*.772,.02,z+d*.055],[s*.772,-.184,z+d*.024]],.006,5);
      box(navy,s*.66,.22,z,.216,.085,.316);
    }
    tube(ink,[[s*.709,.242,-.698],[s*.709,.242,.698]],.032);
    if((s<0&&index===0)||(s>0&&index===2))continue;
    rod(ink,[0,.37,s*.735],[0,.37,s*1.055],.063,8);
    rod(bronze,[0,.37,s*.883],[0,.37,s*.955],.088,8);
    rod(graphite,[0,.28,s*.985],[0,.45,s*.985],.075,8);
  }
}
function shell({quad,face,tube,box,extrude},metal,index){
  // Continuous wrap from the bent leading fairing up to the tail lip.
  const control=index===0?[[-.76,.29],[-.875,.385],[-.932,.59],[-.926,.705],[-.844,.814],[-.72,.894],[-.592,.91]]:
    [[-.76,.29],[-.815,.412],[-.805,.715],[-.746,.79],[-.602,.82]];
  const nose=new T.CatmullRomCurve3(control.map(([z,y])=>new T.Vector3(0,y,z)))
    .getPoints(3*(control.length-1)).map(p=>[p.z,p.y]);
  const deck=[...nose,[.008,.732],[.379,.778],[.565,1.032],[.711,1.153],[.823,1.12],[.845,.352],[.741,.29]];
  for(const s of sides){
    const cut=(x,p=deck)=>p.map(([z,y])=>[s*x,y,z]);
    extrude(cut(.705),cut(.653),red,oxblood,wine);
    const border=cut(.705);
    tube(oxblood,[...border,border[0]],.013);metal.tube(brass,cut(.676),.016);
    tube(wine,cut(.692),.008);
    // Ink and gilt streamers follow the crease in each side panel.
    for(const [dy,c] of [[0,cream],[-.098,brass]]){
      const strip=[[-.79,.565+dy],[.08,.483+dy],[.46,.574+dy],[.761,.938+dy],[.761,.871+dy],
        [.492,.521+dy],[.08,.428+dy],[-.783,.50+dy]];
      face(c,cut(dy===0 ? .711 : .708,strip));
    }
    for(const [z,y] of [[-.689,.702],[.71,.995],[.707,.406],[-.692,.369]]){
      const pin=(c,r,a,b)=>metal.rod(c,[a*s,y,z],[b*s,y,z],r,8);
      pin(wine,.039,.707,.716);pin(brass,.028,.716,.728);pin(cream,.013,.728,.733);
    }
    // Unmirrored stencil numbers on cream discs.
    const disk=(c,r,a,b)=>metal.rod(c,[s*a,.553,-.055],[s*b,.553,-.055],r,22);
    disk(wine,.194,.712,.72);disk(brass,.177,.72,.728);disk(cream,.151,.728,.737);
    const numeral=[
      [[-.061,.056],[.006,.107],[.03,.107],[.03,-.075],[.068,-.075],[.068,-.104],
        [-.055,-.104],[-.055,-.075],[-.012,-.075],[-.012,.052],[-.046,.03]],
      [[-.073,.069],[-.046,.102],[.009,.11],[.055,.09],[.072,.051],[.064,.018],[-.018,-.069],
        [.047,-.069],[.047,-.051],[.073,-.051],[.073,-.104],[-.071,-.104],[-.071,-.077],
        [.021,.024],[.026,.048],[.012,.072],[-.02,.073],[-.047,.046]],
      [[-.065,.08],[-.029,.107],[.014,.109],[.057,.089],[.064,.046],[.039,.012],[.069,-.025],
        [.068,-.063],[.039,-.098],[-.012,-.11],[-.067,-.088],[-.052,-.054],[-.019,-.073],[.016,-.071],
        [.031,-.048],[.017,-.015],[-.021,-.01],[-.021,.022],[.008,.025],[.024,.05],[.006,.075],
        [-.018,.074],[-.043,.057]]
    ][index];
    face(navy,numeral.map(([x,y])=>[.739*s,.553+y,-.055-s*x]));
  }
  box(oxblood,0,.378,0,1.3,.027,1.52);
  const normals=nose.map((_,i)=>{
    const [dz,dy]=sub(nose[Math.min(i+1,nose.length-1)],nose[Math.max(0,i-1)]);
    return normalize([0,-dz,dy]);
  });
  for(let i=1;i<nose.length;i++){
    const [a,b]=nose[i-1],[d,e]=nose[i];
    const p=(x,z,y)=>[x,y,z];
    quad(i<=2?wine:red,p(-.655,a,b),p(.655,a,b),p(.655,d,e),p(-.655,d,e),
      i<2?wine:red,normals[i-1],normals[i]);
    for(const sign of sides){
      for(const [start,end,c] of [[.078,.164,cream],[.184,.21,brass]]){
        quad(c,p(start*sign,a-.003,b+.004),p(end*sign,a-.003,b+.004),
          p(end*sign,d-.003,e+.004),p(start*sign,d-.003,e+.004),
          c,normals[i-1].map(v=>v*sign),normals[i].map(v=>v*sign));
      }
    }
  }
  const [z,y]=nose.at(-1);
  const rail=(x,h)=>[x,h,z+.057*(y-h)/(y-.36)];
  for(const [h,low,topColor,bottomColor] of [[y,y-.09,oxblood,red],[y-.09,.36,red,wine]]){
    quad(topColor,rail(-.65,h),rail(.65,h),rail(.65,low),rail(-.65,low),bottomColor);
  }
  // Rolled lip and the fine gilded line below it on the instrument fascia.
  tube(oxblood,[[-.655,y-.012,z],[.655,y-.012,z]],.036,16);
  metal.tube(brass,[[-.662,y+.012,z+.009],[.662,y+.012,z+.009]],.018,16);
  metal.tube(gilt,[[-.649,y-.071,z+.016],[.649,y-.071,z+.016]],.004,6);
  for(const s of sides){
    const screw=(c,a,b,r)=>metal.rod(c,[s*.605,y-.105,z+a],[s*.605,y-.105,z+b],r,12);
    screw(oxblood,.013,.021,.022);screw(brass,.021,.027,.016);
    tube(bronze,[[s*.596,y-.112,z+.027],[s*.614,y-.098,z+.027]],.002,5);
  }
  box(wine,0,.586,.791,1.347,.478,.09);box(brass,0,.815,.8,1.337,.022,.099);
  if(index===0){
    // Recessed brass plate above the driver's knees.
    const plaque=(w,h,d)=>[[-w+.009,h],[-w,h-.009],[-w,-h+.009],[-w+.009,-h],[w-.009,-h],
      [w,-h+.009],[w,h-.009],[w-.009,h]].map(([dx,dy])=>[-.315+dx,.775+dy,z+d-.103*dy]);
    metal.extrude(plaque(.157,.041,.022),plaque(.157,.041,.015),brass,bronze);
    face(navy,plaque(.151,.035,.023));
    for(const s of sides){
      const pin=-.315+s*.129;
      metal.rod(gilt,[pin,.775,z+.022],[pin,.775,z+.027],.009,10);
      for(let i=0;i<3;i++){
        const x0=.027,x1=.102-.014*i,h=.787-.013*i;
        metal.face(gilt,[[x0,h+.007],[x1,h+.008],[x1-.007,h],[x0,h]].map(([u,v])=>[-.315+u*s,v,z+.027]));
      }
    }
    metal.rod(gilt,[-.315,.775,z+.023],[-.315,.775,z+.027],.022,18);
    metal.rod(red,[-.315,.775,z+.027],[-.315,.775,z+.028],.014,12);
    // Three stepped gold feathers each side of a raised compass medallion.
    for(const s of sides)for(let i=0;i<3;i++){
      const feather=z=>[[.113,.68],[.465-i*.07,.725],[.411-i*.07,.676],[.118,.64]]
        .map(([x,h])=>[s*x,h-i*.051,z]);
      metal.extrude(feather(-.949),feather(-.924),gilt,bronze);
    }
    const badge=(c,r,a,b)=>metal.rod(c,[0,.632,-a],[0,.632,-b],r,32);
    badge(oxblood,.148,.92,.949);badge(brass,.135,.949,.962);badge(navy,.113,.962,.966);
    const star=[];
    for(let j=0;j<16;j++){
      const a=j*PI/8,r=j%2?.035:j%4?.067:.103;
      star.push([sin(a)*r,.632+cos(a)*r,-.968]);
    }
    metal.face(cream,star);badge(brass,.028,.968,.975);badge(red,.017,.975,.979);
  }
}

// Rounded rectangle with an optional lean. The edge piping and the inset line
// of hand stitches are generated from the same contour as the leather.
function cushion(f,at,w,h,r,depth,base,welt,thread=false){
  const path=(inset,z)=>{
    const points=[];
    for(let i=0;i<4;i++){
      const cx=(i===0||i===3?1:-1)*(w/2-r),cy=(i<2?1:-1)*(h/2-r);
      for(let j=0;j<=4;j++){
        const a=(i+j/4)*PI/2;
        points.push(at(cx+(r-inset)*cos(a),cy+(r-inset)*sin(a),z));
      }
    }
    return points;
  };
  const bevel=Math.min(r*.52,depth*.31);
  const a=path(0,depth),b=path(0,bevel),c=path(.31*bevel,.32*bevel),d=path(bevel,0);
  f.face(navy,a);f.face(base,d);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    for(const [u,v,color] of [[a,b,navy],[b,c,base],[c,d,base]])f.quad(color,u[i],u[j],v[j],v[i]);
  }
  f.tube(welt,[...c,c[0]],.005,6);
  if(!thread)return;
  const seam=path(bevel+.011,-.001);
  const normal=normalize(cross(sub(seam[1],seam[0]),sub(seam[5],seam[0])));
  for(let j=0;j<seam.length;j++){
    const start=seam[j],delta=sub(seam[(j+1)%seam.length],start);
    const count=Math.max(1,Math.round(hypot(...delta)/.033));
    const p=t=>start.map((x,k)=>x+delta[k]*t/count);
    const edge=normalize(cross(normal,delta));
    const q=(t,d)=>p(t).map((x,k)=>x+edge[k]*.0019*d);
    for(let i=0;i<count;i++)f.quad(stitch,q(i+.17,-1),q(i+.83,-1),q(i+.83,1),q(i+.17,1));
  }
}
function seats(f,metal){
  const {tube,rod}=f;
  for(const seat of sides){
    const mid=seat*.315;
    const back=(x,y,z)=>[mid+x,1.077+y,.447+(y+.587)*.134+z];
    cushion(f,back,.576,1.168,.135,.126,navy,stitch);
    cushion(f,(x,y,z)=>back(x,y+.402,z-.068),.443,.296,.095,.082,sea,trim,true);
    cushion(f,(x,y,z)=>back(x,y-.137,z-.047),.455,.722,.084,.065,sea,trim,true);
    for(const x of [-.103,0,.103])tube(navy,[back(x,-.421,-.047),back(x,.158,-.047)],.005);
    cushion(f,(x,y,z)=>[mid+x,.624-z,.128+y],.562,.625,.077,.216,sea,trim,true);
    // The shoulder pads bend continuously through the elbows. Slim copper
    // piping follows each outside edge, leaving a clear view beyond the dash.
    for(const s of sides){
      const x=mid+s*.243;
      const guard=[[1.292,.519],[1.373,.389],[1.387,.357],[1.393,.327],[1.393,.287],[1.384,.252],[1.365,.22],[1.337,.187],
        [1.188,.091],[.998,.014],[.941,-.023],[.891,-.106],[.875,-.175],[.875,-.248]];
      const path=dx=>guard.map(([y,z])=>[x+dx,y,z]);
      tube(sea,path(0),.061,13);
      for(const d of sides)tube(d===s?stitch:trim,path(.059*d),.0045,5);
      rod(ink,[x-.067,1.304,.493],[x+.067,1.304,.493],.079,12);
      metal.rod(brass,[x-.078,1.304,.493],[x+.078,1.304,.493],.048,12);
      metal.rod(bronze,[x,1.304,.493],[x+s*.082,1.304,.493],.027,6);
      metal.rod(brass,[x,.875,-.193],[x,.875,-.229],.062,16);
      // Fork from the lap pad to the hand grip.
      metal.tube(bronze,[[x,.873,-.241],[x,.901,-.287],[x,.953,-.37],[x,.969,-.399],
        [x-s*.004,.975,-.411],[x-s*.012,.978,-.419],[x-s*.022,.98,-.424],[x-s*.034,.98,-.426],[x-s*.072,.98,-.426]],.023,14);
      metal.rod(brass,[x-.049,.875,-.25],[x+.049,.875,-.25],.07,16);
      rod(ink,[x,.875,-.25],[x+s*.054,.875,-.25],.048,16);
      metal.rod(gilt,[x,.875,-.25],[x+s*.061,.875,-.25],.027,6);
    }
    rod(navy,[mid-.202,.875,-.25],[mid+.202,.875,-.25],.066,18);
    tube(trim,[[mid-.195,.936,-.229],[mid+.195,.936,-.229]],.005,8);
    const grip=(stock,color,a,b,r,n=20,caps=true)=>stock.rod(color,[mid+a,.98,-.426],[mid+b,.98,-.426],r,n,caps);
    grip(f,rubber,-.19,.19,.029);
    for(const s of sides){
      grip(metal,bronze,s*.177,s*.201,.036);
      grip(metal,gilt,s*.18,s*.186,.037,20,false);
      grip(metal,brass,s*.193,s*.202,.034);
      grip(metal,brass,s*.047,s*.054,.031);
      for(let i=0;i<10;i++){
        const x=.06+i*.012;
        grip(f,ink,s*x,s*(x+.004),.0296,16,false);
      }
    }
    grip(f,navy,-.047,.047,.03,18,false);
  }
}

// Brass speedometer, graduated in m/s to agree with the ride monitor.
const sweep=PI*1.48,fullScale=40;
function dialFace(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
  const g=canvas.getContext('2d');g.translate(192,192);
  const paper=g.createRadialGradient(-18,-65,8,0,0,196);
  paper.addColorStop(0,'#fffbdf');paper.addColorStop(.87,'#faddae');paper.addColorStop(1,'#bb8f52');
  g.fillStyle=paper;g.fillRect(-192,-192,384,384);
  g.textAlign='center';g.textBaseline='middle';
  for(let i=0;i<=fullScale;i++){
    const a=sweep*(i/fullScale-.5);
    g.strokeStyle=g.fillStyle=i>30?'#b73218':'#152d32';
    g.lineWidth=i%5===0?5:2.5;g.beginPath();
    const r=i%5===0?139:152;
    g.moveTo(r*sin(a),-r*cos(a));g.lineTo(167*sin(a),-167*cos(a));g.stroke();
    if(i%5===0){g.font='bold 31px Georgia, serif';g.fillText(i,114*sin(a),-114*cos(a));}
  }
  g.fillStyle='#243635';g.font='bold 32px Georgia, serif';g.fillText('m/s',0,88);
  g.fillStyle='#ac6026';g.font='bold 21px Georgia, serif';g.fillText('Nº 01',0,125);
  // Glancing highlight on the curved cover glass.
  g.beginPath();g.ellipse(-64,-88,89,25,-.57,0,tau);
  g.fillStyle='rgba(255,255,250,.18)';g.fill();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function speedometer(){
  const group=new T.Group(),rim=batch(alloy);
  const ring=(c,r,a,b)=>rim.rod(c,[0,0,a],[0,0,b],r,40);
  ring(oxblood,.116,-.052,0);ring(bronze,.116,0,.008);ring(brass,.11,.008,.018);
  ring(gilt,.105,.018,.022);ring(ink,.098,.022,.024);
  ring(bronze,.013,.024,.036);ring(brass,.009,.036,.041);
  const dial=new T.Mesh(new T.CircleGeometry(.094,48),new T.MeshBasicMaterial({map:dialFace(),color:0xfff7e9}));
  dial.position.z=.025;
  const hand=batch(enamel);
  hand.face(red,[[0,.079,.031],[.005,.003,.031],[.003,-.024,.031],[-.003,-.024,.031],[-.005,.003,.031]]);
  const needle=hand.finish();needle.castShadow=false;needle.name='速度指针';
  group.add(rim.finish(),dial,needle);group.position.set(-.236,1.003,-.647);group.rotation.set(-.413,-.085,0);
  return group;
}

const cache=[],moving=new WeakMap();
let upholstery,gauge;
export function makeCoach(index=0){
  if(!upholstery){
    const hide=batch(leather),hardware=batch(alloy);
    seats(hide,hardware);upholstery=[hide.finish(),hardware.finish()];gauge=speedometer();
  }
  if(!cache[index]){
    const body=batch(enamel),trim=batch(alloy);
    bogies(body,index);shell(body,trim,index);
    cache[index]=[body.finish(),trim.finish(),...upholstery];
  }
  const coach=new T.Group(),rollers=wheels();
  coach.name='纸上工坊 · 第'+(index+1)+'节';
  for(const part of cache[index])coach.add(part.clone());
  coach.add(rollers);
  if(index===0)coach.add(gauge.clone());
  moving.set(coach,{rollers,needle:coach.getObjectByName('速度指针')});
  rollWheels([coach],0);
  return coach;
}

// Position-based rotation also works for paused frames and backwards scrubbing.
export function rollWheels(coaches,s,speed=0){
  for(const coach of coaches){
    const {rollers,needle}=moving.get(coach);
    spin(rollers,s);
    if(needle)needle.rotation.z=sweep*(.5-Math.min(1,abs(speed)/fullScale));
  }
}

// Each link runs between the two actual pivots, including in the enlarged
// paper preview where the vertical profile is exaggerated.
export function couple(scene,coaches){
  const geometry=new T.CylinderGeometry(.085,.085,1,10);
  const paint=new T.MeshLambertMaterial({color:graphite});
  const links=coaches.slice(1).map(()=>{
    const rod=new T.Mesh(geometry,paint);
    rod.castShadow=true;scene.add(rod);
    return rod;
  });
  const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0);
  return ()=>{
    links.forEach((link,i)=>{
      const head=coaches[i],tail=coaches[i+1];
      a.set(0,.37,.79).applyQuaternion(head.quaternion).add(head.position);
      b.set(0,.37,-.79).applyQuaternion(tail.quaternion).add(tail.position);
      link.position.lerpVectors(a,b,.5);
      b.sub(a);link.scale.y=b.length();
      link.visible=head.visible&&tail.visible&&link.scale.y>.001;
      if(link.visible)link.quaternion.setFromUnitVectors(up,b.normalize());
    });
  };
}
