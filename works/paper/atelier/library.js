import * as T from 'three';

// The far wall and the return wall each use one opaque mesh plus one brass
// mesh. Local +Z is out of the cabinet on both walls. All book jackets,
// end-grain, the dial, brass labels and the drawing share a single atlas.
const {PI,sin,cos,floor,min,max}=Math,tau=2*PI;
const V=(...v)=>new T.Vector3(...v);
const oak=[4,524,1016,219],paper=[8,764,494,240],plain=[970,957,28,32];
const dial=[520,4,248,248],plans=[522,270,491,235],back=[781,7,235,233];
const copper=0xb26735,honey=0xe4b064,dark=0x2b241e,ivory=0xffe3b3;
const roll=[890,765,124,124];
const covers=['#23504d','#99392a','#ae7440','#37566a','#965043','#594031','#637044','#394145'];
const jacket=i=>[64*(i%8)+3,i>7?262:6,58,244];
const label=i=>[524,761+i*59,356,53];

function printAtlas(rand){
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=1024;
  const p=sheet.getContext('2d',{alpha:false});
  function panel([x,y,w,h],draw){
    p.save();p.translate(x,y);p.beginPath();p.rect(-2,-2,w+4,h+4);p.clip();draw(w,h);p.restore();
  }
  function fill(c,x,y,w,h){p.fillStyle=c;p.fillRect(x,y,w,h);}
  function line(c,x,y,u,v,width=1){
    p.lineWidth=width;p.strokeStyle=c;p.beginPath();p.moveTo(x,y);p.lineTo(u,v);p.stroke();
  }
  function circle(x,y,r,c,width=1){
    p.lineWidth=width;p.strokeStyle=c;p.beginPath();p.arc(x,y,r,0,tau);p.stroke();
  }
  function text(s,x,y,px,col){
    p.fillStyle=col;p.font='bold '+px+'px Georgia,serif';p.textAlign='center';p.fillText(s,x,y);
  }
  function grain(n,w,h){
    for(let i=0;i<n;i++)fill(i%3?'#180d0444':'#fceaae55',rand()*w,rand()*h,1+rand()*3,.35+rand()*1.6);
  }
  fill('#fffdfa',0,0,1024,1024);
  panel(oak,(w,h)=>{
    fill('#d49c66',-2,-2,w+4,h+4);
    for(let i=0;i<2100;i++){
      p.lineWidth=.3+rand()*2.7;p.strokeStyle=i%3?'#511f0c16':'#ffe7b828';
      const x=rand()*1330-300,y=rand()*h,l=rand()*565;
      p.beginPath();p.moveTo(x,y);p.bezierCurveTo(x+.35*l,y+4*sin(y*.08),x+.6*l,y+5*cos(y*.14),x+l,y+.75);p.stroke();
    }
    for(let j=0;j<9;j++){
      const x=rand()*w,y=rand()*h;
      for(let a=1;a<=6;a++){
        p.lineWidth=rand()*1.7;p.strokeStyle='#39140434';p.beginPath();
        p.ellipse(x,y,a*6,a*.97,0,0,tau);p.stroke();
      }
    }
    grain(4100,w,h);
  });
  panel(back,(w,h)=>{
    fill('#573425',-2,-2,w+4,h+4);
    for(const k of [0,1]){
      const g=k?p.createLinearGradient(0,0,w,0):p.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#140902df');g.addColorStop(.25,'#17090111');
      g.addColorStop(.85,'#15040018');g.addColorStop(1,'#180a03cf');
      fill(g,0,0,w,h);
    }
    grain(700,w,h);
  });
  panel(paper,(w,h)=>{
    fill('#f4d9a5',-2,-2,w+4,h+4);
    for(let i=0;i<140;i++)fill(i%3?'#522a0b36':'#fff7bb83',0,rand()*h,w,.55+rand());
    grain(1750,w,h);
  });
  const titles=['ENGINEERING','STEAM','PRACTICE','ATLAS','TRACTION','METALS','MACHINES','DESIGN'];
  for(let j=0;j<16;j++)panel(jacket(j),(w,h)=>{
    const tone=covers[j%8],gold=j===3?'#f2e3be':'#e6bd78';
    fill(tone,-2,-2,w+4,h+4);
    const g=p.createLinearGradient(0,0,w,0);
    for(const [u,color] of [[0,'#1a0c0499'],[.16,'#481f0926'],[.3,'#f5d89c47'],[.83,'#4f1e071d'],[1,'#130500c9']])g.addColorStop(u,color);
    fill(g,0,0,w,h);
    if(j>=8)fill('#d0b589',4,45,w-8,112);
    if(j%4===0){p.strokeStyle=gold;p.strokeRect(7,35,w-14,153);}
    for(const y of [[12,18,23,197,207,228],[16,40,189,201],[6,24,165,212,231]][j%3]){
      fill('#3619038a',0,y+2,w,3);
      fill(gold,2,y,w-4,2.1);
    }
    p.save();p.translate(w*.5,103);p.rotate(-PI/2);
    text(titles[j%8],0,4,12.8,j>=8?'#342315':gold);p.restore();
    text(['I','V','IX','III','XVI'][j%5],w/2,184,13,gold);
    if(j%3!==1)circle(w/2,172,11,gold,1);
    grain(310,w,h);
  });
  panel(dial,(w,h)=>{
    fill('#f4e1bb',-2,-2,w+4,h+4);p.translate(w/2,h/2);
    for(const r of [90,110,115])circle(0,0,r,'#715030',1.5);
    for(let a=0;a<60;a++){
      const ma=a%5===0;
      line('#392919',0,-110,0,ma?-92:-101,ma?4:1.5);p.rotate(tau/60);
    }
    for(let j=1;j<=12;j++)text(j,72*sin(tau*j/12),9-72*cos(tau*j/12),27,'#342b22');
    text('ATELIER',0,36,11,'#724835');circle(0,0,43,'#c5a077',1);
    line('#39291c',12,8,-45,-34,7);line('#39291c',-12,8,73,-42,5);
    line('#b44527',-4,-12,24,79,1.7);circle(0,0,6,'#b56e31',6);
  });
  panel(roll,(w,h)=>{
    p.translate(w*.5,h*.5);
    fill('#f0d7ac',-65,-65,130,130);
    circle(0,0,27,'#3e281a',54);
    p.beginPath();
    for(let i=0;i<210;i++){
      const r=58-i*.21;
      p.lineTo(cos(i*.081)*r,sin(i*.081)*r);
    }
    p.lineWidth=4;p.strokeStyle='#b7895b';p.stroke();
  });
  panel(plans,(w,h)=>{
    fill('#245369',-2,-2,w+4,h+4);
    for(let i=0;i<=w;i+=14){line('#b9d5db42',i,0,i,h);line('#b9d5db42',0,i,w,i);}
    const white='#f9edd3';
    p.strokeStyle=white;p.strokeRect(8,8,w-16,h-16);
    for(const [x,y,r,n] of [[151,116,91,24],[296,85,54,16],[370,149,42,12]]){
      for(const f of [1,.86,.39,.2])circle(x,y,r*f,white,1.7);
      p.save();p.translate(x,y);
      for(let a=0;a<n;a++){line(white,0,-r,0,-r*.89,6);if(a%4===0)line(white,0,-r*.38,0,-r*.85,3);p.rotate(tau/n);}
      p.restore();
    }
    text('FIG.  17',431,212,15,white);
    grain(2700,w,h);
  });
  ['AXLES  &  PINS','BRASS  GEARS','STEEL  SPRINGS','No.  105   /   M4'].forEach((s,j)=>panel(label(j),(w,h)=>{
    fill('#e6c081',-2,-2,w+4,h+4);p.strokeStyle='#714430';p.strokeRect(5,4,w-10,h-8);text(s,w*.5,37,28,'#322018');
  }));
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

export function makeLibrary(parent){
  let seed=1368;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const atlas=printAtlas(rand);
  const cube=new T.BoxGeometry(),face=new T.PlaneGeometry(),bar=new T.CylinderGeometry(1,1,1,14);
  const disc=new T.CircleGeometry(1,44),orb=new T.SphereGeometry(1,16,9);
  const ring=new T.TorusGeometry(1,.073,6,32),rollFace=new T.CircleGeometry(1,14);
  const materials=[new T.MeshLambertMaterial({map:atlas,vertexColors:true}),
    new T.MeshPhongMaterial({map:atlas,vertexColors:true,specular:0xffdf9f,shininess:41})];
  const temp=V(),n=V(),up=V(0,1,0),q=new T.Quaternion(),normal=new T.Matrix3(),local=new T.Matrix4(),world=new T.Matrix4();
  const paint=new T.Color();
  const turn=(z=0,y=0,x=0)=>q.setFromEuler(new T.Euler(x,y,z,'YXZ'));
  let basis=new T.Matrix4(),bins;
  function assembly(x,y,z,yaw,roll,fn){
    const old=basis;
    basis=old.clone().multiply(new T.Matrix4().makeRotationFromQuaternion(turn(roll,yaw)).setPosition(x,y,z));
    fn();basis=old;
  }
  function add(geo,x,y,z,w,h,d,c,uv=plain,metal=false,rot){
    if(rot)local.makeRotationFromQuaternion(rot);else local.identity();
    local.scale(temp.set(w,h,d)).setPosition(x,y,z);
    world.multiplyMatrices(basis,local);normal.getNormalMatrix(world);
    const b=bins[+metal],first=b.p.length/3,{position:P,normal:N,uv:U}=geo.attributes;
    paint.set(c);
    const [u,v,du,dv]=uv;
    for(let i=0;i<P.count;i++){
      temp.fromBufferAttribute(P,i).applyMatrix4(world);n.fromBufferAttribute(N,i).applyMatrix3(normal).normalize();
      // Recessed areas and lower corners catch less bounce from the window.
      const shade=max(.27,min(1.12,.64+.08*temp.z+.16*P.getY(i)+.068*n.y));
      b.p.push(temp.x,temp.y,temp.z);b.n.push(n.x,n.y,n.z);
      b.c.push(paint.r*shade,paint.g*shade,paint.b*shade);
      b.uv.push((u+du*U.getX(i))/1024,1-(v+dv*(1-U.getY(i)))/1024);
    }
    for(const i of geo.index.array)b.indices.push(first+i);
  }
  const box=(x,y,z,w,h,d,c,uv,metal,rot)=>add(cube,x,y,z,w,h,d,c,uv,metal,rot);
  const print=(x,y,z,w,h,uv,c=0xffffff)=>add(face,x,y,z,w,h,1,c,uv);
  const plank=(x,y,z,w,h,d,c=0xb49478)=>box(x,y,z,w,h,d,c,oak);
  const axle=(x,y,z,r,l,c,metal=true)=>add(bar,x,y,z,r,l,r,c,plain,metal,turn(0,0,PI/2));
  const hoop=(x,y,z,r,c)=>add(ring,x,y,z,r,r,r,c,plain,true);
  function rod(a,b,r,c,metal=true){
    const dir=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(dir,.5);
    add(bar,mid.x,mid.y,mid.z,r,dir.length(),r,c,plain,metal,q.setFromUnitVectors(up,dir.normalize()));
  }

  function upright(l,r,y,height){
    let x=l+.25;
    while(r-x>1.05){
      const w=min(r-x-.08,1.13+rand()*1.44),h=(height-1.33)*(.6+.36*rand());
      const j=floor(rand()*16),z=2+rand()*1.74;
      const tilt=(r-x-w>1&&r-x-w<2.2)?-.119:0;
      assembly(x+w*.5,y,z,(rand()-.5)*.073,tilt,()=>{
        box(0,h*.5,-2.73,w,h,5.42,covers[j%8]);
        print(0,h*.5,0,w*.97,h*.99,jacket(j));
        box(0,h-.082,-2.87,w-.15,.07,4.92,ivory,paper);
      });
      x+=w+.085+(tilt?1:0);
    }
  }
  function stack(x,y,z,size,count){
    for(let i=0;i<count;i++){
      const j=floor(rand()*16),w=size*(.85+.15*rand()),h=.85+rand()*.88;
      assembly(x+.34*(rand()-.5),y+h*.5,z,(rand()-.5)*.38,-PI*.5,()=>{
        box(0,0,0,h-.15,w-.23,5.48,0xede2cf,paper);
        for(const t of [-1,1])box(t*(h*.5-.057),0,0,.114,w,5.74,covers[j%8]);
        if(rand()>.27)print(0,0,2.88,h,w,jacket(j));
      });
      y+=h+.01;
    }
  }
  function drawers(x,y,z,w,h,cols,rows,tint){
    const a=w/cols,b=h/rows;
    plank(x,y+h*.5,z-2.94,w+.42,h+.42,5.96,0x705438);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const px=x-w*.5+(i+.5)*a,py=y+b*(j+.5),pz=z+.26+(rand()>.87?.92:0);
      plank(px,py,pz-1.3,a-.13,b-.13,2.94,tint);
      box(px,py+b*.117,pz+.27,a*.7,b*.37,.18,honey,plain,true);
      print(px,py+b*.117,pz+.37,a*.63,b*.28,label((i+2*j)%4));
      box(px,py-b*.22,pz+.42,a*.33,.22,.46,copper,plain,true);
    }
  }
  function scrolls(x,y,z,r=.86){
    for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
      const a=x+(j-1+i*.5)*r*2,b=y+r*(1+i*1.73),d=z+rand()*1.19,c=rand()>.78?0x46747a:0xe1c79b;
      axle(a,b,d-3.72,r,7.44,c,false);
      add(rollFace,a,b,d+.035,r,r,1,c===0x46747a?0x76bdc5:0xffffff,roll);
      axle(a,b,d-1.4,r*1.04,.22,.5>rand()?copper:dark);
    }
  }
  function gear(x,y,z,r,count){
    hoop(x,y,z,r,honey);hoop(x,y,z,r*.84,copper);
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      box(x-r*sin(a),y+r*cos(a),z,.15*r,.28*r,.31,honey,plain,true,turn(a));
    }
    for(let i=0;i<4;i++)box(x,y,z,.118*r,r*1.7,.19,copper,plain,true,turn(i*PI/4));
    axle(x,y,z,r*.26,.48,honey);axle(x,y,z+.28,r*.11,.26,dark);
  }
  function clock(x,y,z){
    plank(x,y+4.27,z,8.13,7.97,3.82,0x612d1f);
    for(const [dy,w,h,t] of [[.3,11,.6,0x885132],[.8,10,.44,0xd59853],[1.24,9.7,.44,0x75341b]]){
      plank(x,y+dy,z,w,h,5,t);
    }
    for(const t of [-1,1]){
      box(x+t*3.87,y+4.48,z+2,.44,5.92,.47,copper,plain,true);
      add(orb,x+t*3.87,y+7.4,z+2,.44,.47,.44,honey,plain,true);
    }
    axle(x,y+6.21,z+.38,4.21,3.81,0x743722,false);
    hoop(x,y+6.21,z+2.37,3.75,honey);
    add(disc,x,y+6.21,z+2.42,3.56,3.56,1,0xffffff,dial);
    axle(x,y+6.21,z+2.5,.145,.28,honey);
  }
  function biplane(x,y,z){
    // A static scale model, with a fabric tail, brass propeller and paired wings.
    assembly(x,y,z,.5,.08,()=>{
      for(const s of [-1,1]){
        axle(-1.84,1.24,s*1.24,.74,.37,dark,false);
        axle(-1.84,1.24,s*1.24+.22,.42,.14,honey);
        rod([-1.84,1.24,s*1.24],[-2.6,3,0],.14,dark);
        rod([-1.84,1.24,s*1.24],[-.4,3,0],.11,dark);
        for(const a of [-1,1])rod([a*1.11-1,2.9,s*4.53],[a*1.48-1,5.62,s*4.53],.101,copper);
        rod([-2,2.9,s*4.53],[.36,5.62,s*4.53],.035,dark);
        rod([-2.4,3.6,0],[-1.37,5.62,s*1.12],.095,dark);
      }
      add(orb,.55,3.24,0,5.7,1.19,1.1,0xad3522);
      add(orb,.25,4.19,0,1.03,.38,.71,dark);
      for(const [a,r,l,c] of [[-4.02,1.04,1.1,0x963221],[-4.47,1.06,.3,honey],[-4.84,.35,.85,honey]]){
        rod([a-l*.5,3.23,0],[a+l*.5,3.23,0],r,c);
      }
      add(orb,-5.1,3.22,0,.19,2.61,.29,0xce8343,plain,false,turn(0,0,.44));
      add(orb,5,3.96,0,1.35,1.9,.16,0x9e2813);
      add(orb,5,3.44,0,1.65,.14,2.32,0xe5aa59);
      for(const h of [2.82,5.75]){
        add(orb,-1.1,h,0,1.82,.22,7.36,0xe7ad55);
        for(const side of [-1,1])for(const p of [4.94,5.52]){
          box(-1.1,h,side*p,2.26,.32,.27,0xab3520);
        }
      }
      rod([4.65,3.18,0],[5.1,.31,0],.13,dark);
      axle(5.1,.31,0,.37,.35,dark,false);
      axle(5.1,.31,.2,.16,.12,honey);
    });
  }

  function blueprint(x,y,z,w){
    const h=w*.48;
    print(x,y,z,w,h,plans);
    for(const side of [-1,1])axle(x+side*(w*.5-.34),y+h*.5-.37,z+.08,.13,.2,honey);
  }

  const levels=[2,11.5,23.6,34.5,44];
  function cabinet(side){
    const bays=side?[-30,-9,10,30]:[-30,-11,7,30];
    plank(0,-14.25,-.5,62,28.5,8.2,0x82634d);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*10;
      plank(x,-13.8,3.9,9.85,25.4,.66,0xb69272);
      plank(x,-13.8,4.3,8.07,23,.26,0x967554);
      axle(x+(i%2?-3:3),-8,4.67,.28,.74,honey);
    }
    plank(0,22,-4.73,62,44,.55,0x855741);
    plank(0,1,0,62,2,9.1,0x9d7556);
    for(const x of [-30.5,30.5]){
      plank(x,22,0,1,44,9.2,0xc7aa8a);
      plank(x,22,4.65,1.34,44,.29,0xc9a17b);
    }
    for(const y of levels){
      plank(0,y-.43,0,62.5,.86,9.36,0xe6c195);
      plank(0,y-.85,4.16,62,.38,.82,0x93674a);
      box(0,y-.15,4.73,62.5,.09,.11,0xca814c,plain,true);
    }
    plank(0,44.23,0,63.6,.54,10.16,0xd5b697);
    for(let j=0;j<4;j++){
      const y=levels[j],h=levels[j+1]-y-.86;
      for(let i=0;i<3;i++){
        const l=bays[i],r=bays[i+1];
        print((l+r)*.5,y+h*.5,-4.4,r-l,h,back,0xffe5d2);
        if(i)plank(l,y+h*.5,-.24,.74,h,8.75,0xdcb99e);
      }
    }
    if(side){
      drawers(-19.5,2,3.1,18,6.93,3,2,0xcf9471);
      upright(-8.5,3,2,8.4);
      scrolls(6.25,2,3.18,.82);
      upright(10.4,29.8,2,8.7);

      upright(-29.6,-19,11.5,11.15);
      stack(-14.18,11.5,.42,8.36,4);
      biplane(.9,11.16,1.19);
      blueprint(20.2,17.24,-4.31,17.6);
      gear(15.98,15.03,2.15,3.08,18);
      gear(21.76,13.83,2.18,2.02,13);
      scrolls(26.9,11.5,3.16,.77);

      stack(-24,23.6,.44,10.82,5);
      scrolls(-14.1,23.6,3.49,1.04);
      upright(-8.4,9.32,23.6,10);
      drawers(20.14,23.6,3.21,17.33,8.18,2,2,0xdbba88);

      upright(-29.6,-10,34.5,8.6);
      scrolls(-4.44,34.5,3.11,1.06);
      stack(4.96,34.5,.43,8.13,3);
      upright(10.73,29.78,34.5,8.6);
    }else{
      upright(-29.7,-11.7,2,8.55);
      drawers(-2.1,2,3.42,14.87,6.96,2,2,0xdcb284);
      stack(13.1,2,.21,9.78,4);
      upright(18.32,29.7,2,8.58);

      drawers(-20.66,11.5,3.1,16.6,9.25,2,3,0xdb9c71);
      clock(-2.1,11.5,.95);
      upright(7.62,20.5,11.5,10.94);
      stack(25,11.5,.32,8.58,4);

      blueprint(-20.46,28.67,-4.31,16.85);
      scrolls(-24.32,23.6,3.3,.91);
      gear(-16.42,27.24,2.12,3.19,20);
      upright(-10.56,6.39,23.6,10);
      stack(13.17,23.6,.53,10.38,4);
      upright(18.63,29.43,23.6,9.82);

      stack(-24.45,34.5,.15,9.8,4);
      scrolls(-15.68,34.5,3.19,.81);
      upright(-10.56,6.56,34.5,8.5);
      drawers(18.7,34.5,2.85,19.2,6.78,3,2,0xcfb697);
    }
  }

  for(const wall of [0,1]){
    bins=materials.map(()=>({p:[],n:[],c:[],uv:[],indices:[]}));
    cabinet(wall);
    const shelf=new T.Group();
    shelf.name=wall?'双翼机模型陈列架':'机械钟书柜';
    if(wall){shelf.position.set(49.5,0,4);shelf.rotation.y=-PI/2;}
    else{shelf.position.set(-2.5,0,53);shelf.rotation.y=PI;}
    bins.forEach((b,i)=>{
      const geo=new T.BufferGeometry();
      for(const [attribute,a,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]]){
        geo.setAttribute(attribute,new T.Float32BufferAttribute(a,size));
      }
      geo.setIndex(b.indices);
      const mesh=new T.Mesh(geo,materials[i]);
      mesh.receiveShadow=true;
      shelf.add(mesh);
    });
    parent.add(shelf);
  }
  for(const g of [cube,face,bar,disc,orb,ring,rollFace])g.dispose();
}
