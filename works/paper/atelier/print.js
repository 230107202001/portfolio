import * as T from 'three';

// The sheet is fixed to the screen. Long diagonal chalk strokes, the tooth of
// the paper, and the cloudy marks left by a wet brush each get their own scale.
function paper(){
  let state=361;
  const rnd=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const size=512,bytes=new Uint8Array(size*size*4);
  const fields=new Float32Array(size*size);
  for(let n=4;n<=256;n*=2){
    const values=Float32Array.from({length:n*n},()=>rnd()-.5);
    const step=size/n,weight=Math.pow(n/4,-.30);
    for(let y=0;y<size;y++){
      const a=Math.floor(y/step)*n,b=(a+n)%(n*n);
      let v=y%step/step;v=v*v*(3-2*v);
      for(let x=0;x<size;x++){
        const i=Math.floor(x/step),j=(i+1)%n;
        let u=x%step/step;u=u*u*(3-2*u);
        fields[y*size+x]+=weight*((1-v)*((1-u)*values[a+i]+u*values[a+j])+v*((1-u)*values[b+i]+u*values[b+j]));
      }
    }
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.lineCap='round';
  for(let i=0;i<3800;i++){
    const x=rnd()*size,y=rnd()*size,width=.7+2*rnd(),a=.7+rnd()*.4,d=8+55*rnd(),dx=d*Math.cos(a),dy=d*Math.sin(a);
    ctx.strokeStyle='rgba(0,0,0,'+(.06+.42*rnd())+')';
    ctx.lineWidth=width;
    for(let j=x+dx>=size?-size:0;j<=0;j+=size){
      for(let k=y-dy<0?size:0;k>=0;k-=size){
        ctx.beginPath();ctx.moveTo(x+j,y+k);
        ctx.quadraticCurveTo(x+dx*.6+j,y-dy*.6+k+Math.cos(i*5)*3,x+dx+j,y-dy+k);
        ctx.stroke();
      }
    }
  }
  const hatch=ctx.getImageData(0,0,size,size).data;
  for(let p=0;p<fields.length;p++){
    const i=p*4;
    bytes[i]=Math.max(0,Math.min(255,128+fields[p]*130));
    bytes[i+1]=hatch[i+3];
    bytes[i+2]=255*(rnd()+rnd()+rnd())/3;
    bytes[i+3]=255;
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

// Marks that give scale to the landscape are baked on the respective meshes
// so the camera can pass over the waves and round the mountain without slip.
function washes(scene){
  let state=12354;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  // Each cloud drifts in its original X/Z plane, keeping the peaks clear.
  const c1=scene.getObjectByName('云层 1'),c2=scene.getObjectByName('云层 2');
  if(c1)c1.position.y=20.5;
  if(c2)c2.position.y=19.1;
  const lake=scene.getObjectByName('纸湖')?.material.map;
  const shore=scene.getObjectByName('岸边铅笔画')?.material.map;
  const paper=scene.getObjectByName('远山')?.material.map;
  const swish=(c,x,y,length,slope,width,color)=>{
    c.strokeStyle=color;
    c.lineWidth=width;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+length*(.42+rand()*.18),y+slope*.47+(rand()-.5)*width*3,x+length,y+slope);
    c.stroke();
  };
  if(lake?.isCanvasTexture){
    const c=lake.image.getContext('2d'),w=lake.image.width,h=lake.image.height;
    c.save();c.lineCap='round';
    // Ultramarine and cerulean glazes over a pale wash at the shore.
    c.save(); c.scale(w,h);
    const grad=c.createRadialGradient(.5,.44,.06,.5,.5,.53);
    grad.addColorStop(0,'#125dbcb9');grad.addColorStop(.54,'#078bb3a2');grad.addColorStop(.85,'#5bbec780');grad.addColorStop(1,'#a4e0d2c0');
    c.fillStyle=grad;c.fillRect(0,0,1,1);c.restore();
    for(let i=0;i<1340;i++){
      const x=rand()*(w+120)-120,y=rand()*h;
      const base=8+rand()*103,color=['#1749870e','#20568c14','#bcdfef1d','#edffe625','#ebfafb15'][i%5];
      for(let j=0;j<7;j++)swish(c,x+base*rand()*.52,y+j*1.39,base*(.48+rand()*.58),rand()*6.8-3,.49+rand()*2.5,color);
    }
    for(let j=0;j<300;j++){
      const x=rand()*w,y=rand()*h,l=4+rand()*17;
      swish(c,x,y,l,0,.7+rand()*2,'#ffffe499');
      swish(c,x+l*.4,y+3,l*.45,.4,1,'#ffffede3');
      swish(c,x+l*1.35,y,l*.13,0,.7,'#fffff0ce');
    }
    c.restore();lake.needsUpdate=true;
  }
  if(paper?.isCanvasTexture){
    const c=paper.image.getContext('2d');
    c.save();c.lineCap='round';
    for(let i=0;i<192;i++){
      const x=rand()*512,y=rand()*512,dir=rand()>.68?-1:1;
      const len=12+rand()*40,slope=(.5+rand())*dir;
      const color=i%2?'#6a47301d':'#3b393519';
      for(let j=0;j<9;j++){
        const d=len*(.63+.57*rand());
        swish(c,x+j*2+rand(),y+rand()*5,d,slope*d,.72+rand(),color);
      }
    }
    c.restore();paper.needsUpdate=true;
  }
  if(shore?.isCanvasTexture){
    const c=shore.image.getContext('2d'),w=shore.image.width,h=shore.image.height;
    c.save();c.lineCap='round';
    for(let i=0;i<370;i++){
      const a=6.28*rand(),r=3.42+rand()*11.4;
      const x=w*(.5+(29+r)*Math.cos(a)/96),y=h*(.5+(19+r)*Math.sin(a)/68);
      const color=i%4?'#55795742':'#a26f3158';
      for(let j=0;j<14;j++)swish(c,x+j*3,y+rand()*4,rand()*4,rand()*-8-2,1.12,color);
    }
    c.restore();shore.needsUpdate=true;
  }
}

const vertexShader=`
  varying vec2 here;
  void main(){here=uv;gl_Position=vec4(position.xy,0.0,1.0);}
`;
const fragmentShader=`
  uniform sampler2D plate,sheet,depth;
  uniform vec2 unit,zclip;
  uniform vec3 rayY;
  uniform float dpi,focus;
  uniform bool indoor;
  varying vec2 here;
  float tone(vec3 v){return dot(v,vec3(.265,.643,.092));}
  // Viewed depths are used solely to find silhouettes, never to displace ink.
  float rangeAt(vec2 p){
    float d=texture2D(depth,p).r;
    return zclip.x*zclip.y/(zclip.y-d*(zclip.y-zclip.x));
  }
  vec3 sampleAt(vec2 p){return sqrt(max(texture2D(plate,p).rgb,vec3(.0)));}
  void main(){
    if(indoor){
      float d=rangeAt(here);
      vec3 rgb=texture2D(plate,here).rgb;
      // Keep the train and its next bend in focus. The far wall falls
      // gently out of focus. Reject foreground samples at depth edges.
      float blur=smoothstep(focus*1.28,focus*3.6,d);
      if(blur>.025){
        vec2 r=unit*dpi*blur*1.32;
        vec3 sum=rgb*2.;
        float weight=2.;
        for(int i=0;i<6;i++){
          float a=float(i)*1.04719755;
          vec2 uv=here+r*vec2(cos(a),sin(a));
          float k=smoothstep(.56*d,.84*d,rangeAt(uv));
          sum+=texture2D(plate,uv).rgb*k;
          weight+=k;
        }
        rgb=sum/weight;
      }
      // Darken small concave joins, but never outline the silhouette of a car.
      vec2 u=unit*dpi*2.7;
      vec4 nearZ=vec4(rangeAt(here+vec2(u.x,0.)),rangeAt(here-vec2(u.x,0.)),
                      rangeAt(here+vec2(0.,u.y)),rangeAt(here-vec2(0.,u.y)));
      vec4 delta=1.-nearZ/d;
      vec4 joint=clamp(delta*48.,-1.,1.)*(1.-smoothstep(vec4(.03),vec4(.175),abs(delta)));
      float occlusion=max(0.,joint.x+joint.y)+max(0.,joint.z+joint.w);
      rgb*=1.-.084*occlusion;
      vec2 v=here-.5;
      rgb*=1.07-.52*dot(v,v);
      vec3 positive=max(vec3(0.),rgb);
      vec3 ink=mix(12.92*positive,1.055*pow(positive,vec3(.41666667))-.055,step(vec3(.0031308),positive));
      ink+=vec3(.012,.016,.021)*(1.-smoothstep(.0,.36,tone(ink)));
      gl_FragColor=vec4(ink,1.);
      return;
    }
    vec2 pt=gl_FragCoord.xy/dpi;
    vec4 tex=texture2D(sheet,pt/573.);
    vec4 broad=texture2D(sheet,pt/vec2(2200.,1270.)+.48);
    vec4 grain=texture2D(sheet,gl_FragCoord.xy/512.+.231);
    vec4 wash=texture2D(sheet,pt/vec2(950.,330.)+.024);
    vec4 tooth=texture2D(sheet,pt/vec2(284.,303.)+.076);
    float cloud=(tex.r-.5)*.32+(broad.r-.5)*.45+(wash.r-.5)*.23;
    float graphite=mix(tex.g,texture2D(sheet,vec2(-pt.x,pt.y)/899.+.62).g,smoothstep(.32,.69,tex.r));
    float fibre=(grain.b-.5)*.62+(tooth.r-.5)*.32+(tex.b-.5)*.59;
    float z=rangeAt(here);
    float sky=smoothstep(zclip.y*.985,zclip.y*.995,z);
    float height=dot(rayY,vec3(here*2.-1.,1.));
    float haze=clamp(height*1.03+.176+cloud*.63,0.,1.);
    vec3 ground=vec3(.995,.971,.907);
    vec3 skyColor=mix(ground,vec3(.515,.723,.822),smoothstep(-.03,.75,haze));
    skyColor=mix(skyColor,ground,.33*smoothstep(.35,.72,wash.r));
    vec2 dx=vec2(unit.x,0.)*dpi*(.85+tex.r*.40);
    vec2 dy=vec2(0.,unit.y)*dpi*(.85+tex.r*.40);
    vec3 center=sampleAt(here);
    vec3 a=sampleAt(here-dx);
    vec3 b=sampleAt(here+dx);
    vec3 c=sampleAt(here-dy);
    vec3 d=sampleAt(here+dy);
    float toneJump=length(a-b)+length(c-d);
    float outline=abs(rangeAt(here-dx)+rangeAt(here+dx)-2.*z)+abs(rangeAt(here-dy)+rangeAt(here+dy)-2.*z);
    float contour=max(smoothstep(.084,.63,outline/max(.01,z)),smoothstep(.21,1.24,toneJump)*.77);
    float value=tone(center);
    float water=smoothstep(.085,.24,center.g-center.r)*smoothstep(-.145,.075,center.b-center.g);
    graphite=mix(graphite,texture2D(sheet,pt/vec2(1310.,125.)+.38).g,min(1.,water+sky*.9));
    vec3 pigment=mix(center,vec3(value),.035);
    pigment=mix(pigment,vec3(.085,.394,.70)*.61+vec3(.36)*value,water*.27);
    pigment=mix(pigment,ground,.047+.242*smoothstep(21.,95.,z));
    pigment=mix(pigment,skyColor,sky);
    float y=tone(pigment);
    float load=smoothstep(.1,.74,1.-y);
    float chalk=(graphite-.23)*(.157+.111*load)+.028*(wash.g-.28);
    float glaze=cloud*.30+(tooth.r-.5)*.062;
    pigment=mix(pigment,ground,max(.0,.13+glaze-chalk)*(.32+load));
    pigment*=1.+(glaze*.69-chalk*.55)*(.38+.74*load);
    float dry=clamp(.57+1.14*(tex.b-.5)+(tooth.r-.5)*.54,.12,.91);
    vec3 stroke=mix(vec3(.214,.163,.142),vec3(.184,.243,.259),water*.72);
    pigment=mix(pigment,stroke,dry*contour*(.94-.15*smoothstep(23.,88.,z)));
    pigment+=fibre*(.10+.117*load);
    gl_FragColor=vec4(min(pigment,ground+fibre*.16),1.);
  }
`;
export function makePrint(scene,renderer){
  washes(scene);
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples:4,
    colorSpace:T.SRGBColorSpace,generateMipmaps:false
  });
  const size=new T.Vector2(),unit=new T.Vector2(),zclip=new T.Vector2(),rayY=new T.Vector3();
  const uniforms={
    plate:{value:target.texture},sheet:{value:paper()},depth:{value:target.depthTexture},
    unit:{value:unit},zclip:{value:zclip},rayY:{value:rayY},dpi:{value:1},focus:{value:12},indoor:{value:false}
  };
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthWrite:false,depthTest:false,toneMapped:false});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat),view=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const press=new T.Scene();press.add(quad);
  scene.background=new T.Color(0xf1f1e5);
  function render(camera,t,indoor=false,focus=12){
    uniforms.focus.value=focus;
    uniforms.indoor.value=indoor;
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    unit.set(1/size.x,1/size.y);
    zclip.set(camera.near,camera.far);
    uniforms.dpi.value=renderer.getPixelRatio();
    const auto=renderer.info.autoReset;
    if(auto){renderer.info.reset();renderer.info.autoReset=false;}
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
    rayY.set(m[1]/p[0],m[5]/p[5],-m[9]);
    renderer.setRenderTarget(null);renderer.render(press,view);
    renderer.info.autoReset=auto;
  }
  render.dispose=()=>{target.dispose();uniforms.sheet.value.dispose();mat.dispose();quad.geometry.dispose();};
  return render;
}
