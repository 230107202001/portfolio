import * as T from 'three';

// Sky and leaves are painted in depth layers. The same backlit tree becomes
// a silhouette at night. No photographs, requests or environment files.
function garden(){
  let seed=37;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sheet=document.createElement('canvas'),s=1024;
  sheet.width=sheet.height=s;
  const c=sheet.getContext('2d');
  const sky=c.createLinearGradient(0,0,0,s);
  sky.addColorStop(0,'#80c6df');sky.addColorStop(.58,'#fffce6');sky.addColorStop(1,'#c7d599');
  c.fillStyle=sky;c.fillRect(0,0,s,s);
  function glow(x,y,r,rgba){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba);g.addColorStop(1,'#ffffea00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  glow(676,231,455,'#fffde5');
  for(let i=0;i<94;i++)glow(rand()*s,rand()*s*.67,30+102*rand(),'#fffce543');
  const crowns=['#87984e','#cfba5e','#8eab65','#386458','#739b67','#c8c678','#507464'];
  for(let i=0;i<130;i++){
    const x=rand()*s,y=855+175*Math.sin(x*.005-1)+rand()*205,r=44+rand()*139;
    const g=c.createRadialGradient(x,y,r*.52,x,y,r);
    g.addColorStop(0,crowns[i%7]+'bb');g.addColorStop(1,'#87954800');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function spray(x,y,angle,len,w,n){
    const X=x+Math.cos(angle)*len,Y=y+Math.sin(angle)*len;
    c.strokeStyle=n>2?'#49583a':'#576840ca';c.lineWidth=w;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)/2+w*.6,(y+Y)/2+w,X,Y);c.stroke();
    if(n>0){
      spray(X,Y,angle+.28+rand()*.55,len*(.54+rand()*.22),w*.58,n-1);
      spray(X,Y,angle-.13-rand()*.61,len*(.65+rand()*.23),w*.64,n-1);
      if(n<3)spray((X+x)*.5,(Y+y)*.5,angle-1.2,len*.54,w*.43,n-1);
    }
    if(n<2)for(let i=0;i<27;i++){
      const a=rand()*6.28,b=Math.sqrt(rand())*81,x1=X+b*Math.cos(a),y1=Y+b*Math.sin(a);
      c.fillStyle=crowns[Math.floor(rand()*7)]+'84';c.beginPath();
      c.ellipse(x1,y1,9+rand()*18,4+rand()*8,a+.75,0,6.29);c.fill();
      if(rand()<.065)glow(x1,y1,28,'#ffffcfcf');
    }
  }
  spray(-30,890,-1.23,325,40,4);spray(1090,760,-2,180,31,4);spray(-120,230,-.46,310,26,3);
  for(let i=0;i<450;i++){
    const x=rand()*s,y=rand()*s;
    if(y>450||x<300||x>800)glow(x,y,6+rand()*33,'#fffedb9a');
  }
  const soft=document.createElement('canvas');soft.width=soft.height=s;
  const g=soft.getContext('2d');g.filter='blur(4px)';g.drawImage(sheet,-10,-10,s+20,s+20);
  const map=new T.CanvasTexture(soft);map.colorSpace=T.SRGBColorSpace;
  return map;
}

// A cutting in an earthenware pot. Each leaf has a bent midrib and a
// darker underside, so its shape reads against the glass even at dusk.
function cutting(parent,cyl,hoop){
  const x=-50.15,z=4.65;
  cyl(0x974222,x,.42,z,2.48,.56);cyl(0xb65c35,x,2.3,z,2.1,3.57);
  cyl(0xe68f58,x,3.93,z,2.45,.76);cyl(0x41261b,x,4.33,z,2.19,.11);
  hoop(0xd3895e,x,3.31,z,2.11);hoop(0x9f4825,x,.81,z,2.12);
  const coords=[],colors=[],idx=[],color=new T.Color();
  function point(v,hex,scale=1){
    coords.push(...v.toArray());color.setHex(hex).multiplyScalar(scale);colors.push(...color.toArray());
  }
  const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
  for(let i=0;i<32;i++){
    const a=i*2.4,y=4.28+(i%12)*.58,w=1.12+.33*Math.sin(i*1.7);
    const side=V(Math.cos(a),0,Math.sin(a)),across=V(-side.z,0,side.x);
    const base=V(x,y,z).addScaledVector(side,.22),d=(1-y*.049)*5.2;
    const hex=[0x659144,0x49692e,0x779739,0x3c763e,0x94a944][i%5];
    for(let j=0;j<=7;j++){
      const t=j/7,k=coords.length/3,h=t*(3.7+Math.sin(i))-3.4*t*t;
      const center=base.clone().addScaledVector(side,t*d).addScaledVector(up,h);
      for(const s of [-1,0,1]){
        const edge=Math.sin(t*Math.PI);
        point(center.clone().addScaledVector(across,w*edge*s).addScaledVector(up,-.36*edge*Math.abs(s)),hex,s===0?1.32:s===1?.84:1);
      }
      if(j)idx.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
    }
  }
  cyl(0x505627,x,7.45,z,.23,6.6);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  const plant=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x182402}));
  plant.castShadow=plant.receiveShadow=true;parent.add(plant);
}

export function windowFrame(parent,block,cyl,stud,hoop){
  const pane=new T.MeshBasicMaterial({map:garden(),fog:false});
  const glass=new T.Mesh(new T.PlaneGeometry(41,34),pane);
  glass.rotation.y=Math.PI/2;glass.position.set(-54.75,16,-11);parent.add(glass);
  const pine=0xe4c793,teal=0x41675a;
  for(let i=0;i<=4;i++){
    const z=i*10.25-31.5,w=i%4?i===2?.89:.58:1.5;
    block(teal,-54,16,z,1.36,35,w+.17);block(pine,-53.27,16,z,.19,34.8,w*.72);
    block(0xb88c5a,-53.1,16,z+.29*w,.17,34.8,.11);
  }
  for(let i=0;i<=3;i++){
    const y=11.33*i-1;
    block(teal,-54,y,-11,1.45,1.1,42);block(pine,-53.12,y,-11,.31,.63,42.7);
  }
  for(const z of [-32.91,10.91]){
    block(0x774526,-54.05,16,z,2.8,37.2,1.55);
    block(0xbb8048,-52.65,16,z,.43,37.6,.78);
  }
  block(0x8e5a36,-53.6,34,-11,4.1,1.38,47);
  block(0xc99a5e,-51.7,34.5,-11,.67,.55,47.8);
  block(0xa86a35,-51,-.58,-11,8,1.48,47.8);
  block(pine,-50.8,.08,-11,8.2,.18,47.9);
  block(0x875636,-47,-1.26,-11,.81,.64,46);
  block(0x865d33,-52.7,10.3,-11,.39,2.1,3.38);
  for(const s of [-1,1])stud(0xe7be7c,-52.4,10.3,-11+s*1.3,.16);
  cyl(0xe1b569,-52.11,10.85,-11,.25,2.7);
  cutting(parent,cyl,hoop);

  // Only admit key light through the actual window. Wall planks are
  // instanced with the desk, so use a simple shadow caster for the wall.
  const mask=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const geo=new T.BoxGeometry(),frame=new T.InstancedMesh(geo,mask,4);
  [[56,-11,46,132],[-25,-11,48,132],[16,-55,34,47],[16,38,34,57]].forEach(([y,z,h,w],i)=>{
    frame.setMatrixAt(i,new T.Matrix4().makeScale(.35,h,w).setPosition(-55,y,z));
  });
  frame.castShadow=true;parent.add(frame);
  return pane;
}

const settings={
  morning:{sky:0xdbf2ff,bounce:0xcfaba0,fill:1.82,key:0xffeed9,sun:3.14,z:-31,y:29,edge:0xeaf7ff,rim:.83,
    bulb:68,view:0xdbf8ff,haze:0xb0cbcf,density:.0052,dust:.27},
  afternoon:{sky:0xfff7ed,bounce:0xc39070,fill:1.46,key:0xffe4bb,sun:3.7,z:-14,y:41,edge:0xffe2b9,rim:.76,
    bulb:172,view:0xfff4cd,haze:0xc79970,density:.0047,dust:.41},
  night:{sky:0x97bceb,bounce:0x8c7079,fill:.99,key:0xa2c9ff,sun:1.27,z:-19,y:34,edge:0xc2dcff,rim:.51,
    bulb:430,view:0x365789,haze:0x263b60,density:.0086,dust:.24}
};

export function fitLighting(parent,pane,bulb){
  const lamp=new T.SpotLight(0xffd293,170,57,1.01,.68,1.56);
  lamp.position.copy(bulb);lamp.target.position.set(5,0,-3);
  const sky=new T.HemisphereLight(),rim=new T.DirectionalLight();
  rim.position.set(10,24,-23);
  const grains=new T.BufferGeometry(),positions=[];
  for(let i=1;i<=545;i++)positions.push(Math.sin(19.71*i)*28-9,.3+((i*1.53)%20),Math.cos(30.36*i)*16-2);
  grains.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const dust=new T.Points(grains,new T.ShaderMaterial({
    uniforms:{clock:{value:0},glint:{value:.65}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock,glint;
      varying float exposure;
      void main(){
        vec3 p=position;
        float a=clock*.61+position.x;
        p+=vec3(.63*sin(a),.53*sin(.62*a+position.z),.81*cos(.87*a));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(55./max(1.,-eye.z),1.,4.2);
        exposure=glint*smoothstep(2.,10.,-eye.z)*(1.-smoothstep(24.,50.,-eye.z))*(.57+.43*cos(a));
      }`,
    fragmentShader:`
      varying float exposure;
      void main(){
        vec2 r=gl_PointCoord-.5;
        gl_FragColor=vec4(1.,.85,.61,exposure*(1.-smoothstep(.01,.25,dot(r,r))));
      }`
  }));
  dust.name='光里的浮尘';
  parent.add(sky,lamp,lamp.target,rim,dust);
  const fog=new T.FogExp2();
  return {
    time(t){dust.material.uniforms.clock.value=t;},
    set(key,sun,scene){
      const s=settings[key];
      sky.color.set(s.sky);sky.groundColor.set(s.bounce);sky.intensity=s.fill;
      rim.color.set(s.edge);rim.intensity=s.rim;lamp.intensity=s.bulb;
      sun.position.set(-90,s.y,s.z);sun.color.set(s.key);sun.intensity=s.sun;
      sun.shadow.radius=1.65;sun.shadow.normalBias=.017;sun.shadow.bias=-.00015;
      sun.shadow.camera.far=206;sun.shadow.camera.updateProjectionMatrix();
      pane.color.set(s.view);fog.color.set(s.haze);fog.density=s.density;scene.fog=fog;
      dust.material.uniforms.glint.value=s.dust;
    }
  };
}
