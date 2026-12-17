import * as THREE from 'three';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';
import { createPigment } from './pigment.js';
import { createHarvest } from './harvest.js';

const radians = THREE.MathUtils.degToRad;
const clamp = THREE.MathUtils.clamp;
const originYaw = .23, originPitch = .035;
const v3 = () => new THREE.Vector3();

export function createAtelier(canvas, onInteraction) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .99;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(37, 1, .1, 38);
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, .03);
  scene.environment = env.texture;
  scene.environmentIntensity = .20;
  studio.dispose(); pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x998779, .76));
  const key = new THREE.DirectionalLight(0xffefda, 2.12);
  key.position.set(-3.4, 4.7, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left:-3.3,right:3.3,top:3.3,bottom:-3.3,near:.3,far:15});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.radius = 4.5;
  key.shadow.intensity = .79;
  key.shadow.bias = -.00020;
  key.shadow.normalBias = .009;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe4eafe,.52);
  fill.position.set(3,.8,2.6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffd4ac,1.35);
  rim.position.set(1.8,3.3,-3.4); scene.add(rim);

  const paper = new THREE.Mesh(new THREE.PlaneGeometry(40,40),
    new THREE.ShadowMaterial({color:0x6b5c46,opacity:.084,depthWrite:false}));
  // The paper is farther from the petals than adjacent petal surfaces. Widen its
  // penumbra independently so the paper receives a soft studio shadow.
  paper.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmask_pars_fragment>', `
      #include <shadowmask_pars_fragment>
      float paperShadow() {
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          vec3 shadowUV=vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w;
          if(any(lessThan(shadowUV,vec3(0.))) || any(greaterThan(shadowUV,vec3(1.)))) return 1.;
          float sum=0.;
          float jitter=fract(dot(floor(gl_FragCoord.xy),vec2(.75487767,.56984029)))*6.2831853;
          for(int i=0;i<20;i++){
            float t=(float(i)+.5)/20.;
            float angle=float(i)*2.399963+jitter;
            vec2 uv=shadowUV.xy+vec2(cos(angle),sin(angle))*.030*sqrt(t);
            sum+=texture2DCompare(directionalShadowMap[0],uv,shadowUV.z+directionalLightShadows[0].shadowBias);
          }
          return sum/20.;
        #else
          return 1.;
        #endif
      }
    `).replace('1.0 - getShadowMask()', '1.0 - paperShadow()');
  };
  paper.position.z = -1.34;
  paper.receiveShadow = true;
  scene.add(paper);

  const pivot = new THREE.Group(); pivot.rotation.order = 'YXZ'; scene.add(pivot);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
  const normal = v3(), target = v3();
  let model, petalSet, effect, harvest, lastHit, owner, mode, demo;
  let tool='harvest', dishX=.25, dishY=.69;
  let width = 1, height = 1, anchorX = .67, anchorY = .5, zoom = 1, yaw = originYaw, pitch = originPitch;
  let lastX = 0, lastY = 0, dirty = true, shadowDirty = true, showReturnUntil = 0;
  let spinning = false, prevTime = 0, raf = 0;
  function invalidate(shadow = false) {
    dirty = true; shadowDirty ||= shadow;
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width)); height = Math.max(1, Math.round(rect.height));
    const narrow = window.matchMedia('(max-width:650px)').matches;
    anchorX = narrow ? .525 : width/height < 1.25 ? .67 : .665;
    anchorY = narrow ? .475 : .475;
    const aspect = width / height;
    const worldHeight = Math.max(narrow ? 4.65 : 3.82, (narrow ? 3.46 : 4.45) / aspect);
    const distance = worldHeight / (2 * Math.tan(radians(camera.fov * .5)) * zoom);
    camera.position.set(-.07,.13,distance);
    camera.lookAt(-.07,.13,0);
    camera.setViewOffset(width,height, (.5 - anchorX) * width, (.5 - anchorY) * height, width,height);
    camera.updateMatrixWorld();
    dishX = narrow ? .27 : .25;
    dishY = narrow ? .78 : .69;
    harvest?.setLayout({x:dishX,y:dishY,width,height});
    onInteraction('layout',{x:dishX,y:dishY,diameter:harvest?.dishWidth||0});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.4));
    renderer.setSize(width,height,false);
    invalidate(true);
  }
  function sync() {
    pivot.rotation.y = yaw; pivot.rotation.x = pitch;
    pivot.updateMatrixWorld(true);
  }
  function draw() {
    sync();
    if (shadowDirty) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene,camera);
    dirty = shadowDirty = false;
  }
  function hitTest(x,y) {
    if (!model || x<0 || x>1 || y<0 || y>1) return null;
    sync();
    ndc.set(x*2-1,1-y*2); ray.setFromCamera(ndc,camera);
    // Three's raycaster can intersect invisible meshes. Petals already placed in
    // the dish must leave a pickable gap through which deeper petals can be reached.
    const nearest = ray.intersectObject(model.root,true).find(hit=>{
      for(let item=hit.object;item;item=item.parent) if(!item.visible) return false;
      return true;
    });
    const collected = tool==='harvest' ? harvest?.hitTest(ray) : null;
    if(collected && (!nearest || collected.distance<=nearest.distance)) return collected;
    return nearest && petalSet.has(nearest.object) ? nearest : null;
  }
  function end(input, {cancel=false}={}) {
    if (!owner || (input && owner!==input)) return;
    if (mode==='pull') { effect.release(); showReturnUntil = performance.now()+1800; }
    if (mode==='pick') harvest.release({cancel});
    const previous = owner; owner = mode = lastHit = null;
    delete canvas.dataset.mode;
    onInteraction('end',previous);
    invalidate(true);
  }
  function cancelDemo() {
    if (demo) { demo=null; end('demo',{cancel:true}); onInteraction('demo-end','demo'); }
  }
  function chooseTool(next) {
    if (!['pigment','harvest'].includes(next) || next===tool) return;
    cancelDemo();end(null,{cancel:true});effect?.reset();
    showReturnUntil=0;tool=next;harvest?.setVisible(tool==='harvest');
    invalidate(true);
  }
  function begin(x,y,input,orbitOnly=false) {
    if (input!=='demo') cancelDemo();
    if (owner) return false;
    const hit = orbitOnly ? null : hitTest(x,y);
    lastX=x; lastY=y; owner=input;
    const grabbed = hit && (tool==='harvest' ? harvest.begin(hit) : effect.begin(hit));
    if (grabbed) {
      mode=tool==='harvest'?'pick':'pull'; lastHit=hit.point.clone();
      camera.getWorldDirection(normal);
      plane.setFromNormalAndCoplanarPoint(normal,lastHit);
    } else { mode='orbit'; }
    canvas.dataset.mode=mode;
    onInteraction(mode,input);
    invalidate(true);
    return true;
  }
  function move(x,y,input) {
    if (owner!==input) return;
    if (mode==='orbit') {
      yaw += (x-lastX)*Math.min(width/height,2)*3.7;
      pitch = clamp(pitch+(y-lastY)*3.5,-1.48,1.48);
      invalidate(true);
    } else {
      ndc.set(2*x-1,1-2*y); ray.setFromCamera(ndc,camera);
      if (ray.ray.intersectPlane(plane,target)) {
        if(mode==='pick') {
          harvest.drag(target,x,y);
          invalidate(true);
        } else {
          target.z += Math.min(.36,target.distanceTo(lastHit)*.14);
          effect.drag(target); invalidate();
        }
      }
    }
    lastX=x; lastY=y;
  }
  function stepZoom(factor) {
    zoom = clamp(zoom * factor,.67,1.62);
    resize();
    return zoom;
  }
  function orbit(dx,dy) { cancelDemo(); end(null,{cancel:true}); yaw+=dx; pitch=clamp(pitch+dy,-1.48,1.48); invalidate(true); }
  function setSpin(value) {
    spinning=value;
    onInteraction(spinning ? 'spin' : 'spin-off','view'); invalidate();
  }
  function reset() {
    cancelDemo(); end(null,{cancel:true}); setSpin(false);
    yaw=originYaw; pitch=originPitch; zoom=1; effect?.reset(); showReturnUntil=0; resize();
  }
  function project(world) {
    const p=world.clone().project(camera);
    return {x:(p.x+1)/2,y:(1-p.y)/2};
  }
  function toggleDemo() {
    if (demo) { cancelDemo(); return; }
    if (!model) return;
    reset(); sync();
    // Probe the modeled crown until the ray meets a visible, colored petal.
    let start;
    for (const local of [[-.55,.13,.23],[-.40,-.12,.31],[-.77,.23,.18],[-.25,.30,.35],[-.3,0,0],[.35,.19,.28]]) {
      const point=project(model.root.localToWorld(new THREE.Vector3(...local)));
      if (petalSet.has(hitTest(point.x,point.y)?.object)) {start=point;break;}
    }
    if (!start) {
      for (let y=.18;y<.8 && !start;y+=.035) for(let x=.22;x<.91;x+=.035) {
        if (petalSet.has(hitTest(x,y)?.object)) {start={x,y};break;}
      }
    }
    if (!start) {onInteraction('empty');return;}
    begin(start.x,start.y,'demo');
    if (!['pull','pick'].includes(mode)) {end('demo',{cancel:true});return;}
    demo={start, time:0, released:false,
      to:tool==='harvest'?{x:dishX,y:dishY}:{x:Math.max(.065,start.x - Math.min(.43, .54*height/width)),y:clamp(start.y+.22,.56,.73)}};
    onInteraction('demo-start','demo'); invalidate();
  }
  function frame(now) {
    raf=0;
    const dt=Math.min(.12,Math.max(.001,(now-(prevTime||now-16))/1000)); prevTime=now;
    if (demo) {
      demo.time+=dt;
      const t=THREE.MathUtils.smoothstep(demo.time,.22,2.47);
      if (!demo.released) {
        move(THREE.MathUtils.lerp(demo.start.x,demo.to.x,t),
          THREE.MathUtils.lerp(demo.start.y,demo.to.y,t)+.049*Math.sin(t*Math.PI),'demo');
        if (demo.time>4.0) { demo.released=true; end('demo'); }
      }
      if (demo.time>5.55) {demo=null;onInteraction('demo-end','demo');}
    }
    if (spinning && !owner) {yaw+=dt*.24; dirty=shadowDirty=true;}
    if (owner==='demo' || mode==='pull' || now<showReturnUntil || demo) {effect.update(dt);dirty=true;}
    // In throttled renderers keep advancing the return animation until its geometry has cleared.
    const hasReturning = scene.children.some(object=>object.isPoints);
    if (hasReturning && mode!=='pull' && now>=showReturnUntil && !demo) {effect.update(dt);dirty=true;}
    if (harvest?.moving || harvest?.active) {
      harvest.update(dt);
      dirty=shadowDirty=true;
    }
    if (dirty) draw();
    if (spinning || demo || mode==='pull' || hasReturning || harvest?.moving) {
      if (!raf) raf=requestAnimationFrame(frame);
    }
  }
  function mount(factory) {
    reset();
    if (model) {
      harvest.dispose(); effect.dispose(); pivot.remove(model.root);
      const geometry=new Set(),materials=new Set(),textures=new Set();
      model.root.traverse(obj=>{
        if (!obj.isMesh) return;
        geometry.add(obj.geometry);
        for(const m of Array.isArray(obj.material)?obj.material:[obj.material]) {
          materials.add(m); for (const value of Object.values(m)) if(value?.isTexture) textures.add(value);
        }
      });
      for(const item of [...geometry,...materials,...textures]) item.dispose();
    }
    model=factory(); pivot.add(model.root);sync();
    petalSet=new Set(model.petals);
    effect=createPigment({scene,petals:model.petals});
    harvest=createHarvest({scene,model,camera,onChange:event=>onInteraction('harvest',event)});
    harvest.setVisible(tool==='harvest');
    resize();
    invalidate(true);
  }
  function restoreDish(arrangement) {
    harvest?.restore(arrangement);
    invalidate(true);
  }
  function emptyDish() {
    cancelDemo(); end(null,{cancel:true});
    harvest?.reset();invalidate(true);
  }
  function print() {
    cancelDemo();end(null,{cancel:true});harvest.settle();
    const ratio=renderer.getPixelRatio();
    const longest=Math.min(2560,renderer.capabilities.maxTextureSize);
    try {
      renderer.setPixelRatio(longest/Math.max(width,height));
      renderer.setSize(width,height,false);
      shadowDirty=true;draw();
      const copy=document.createElement('canvas');
      copy.width=canvas.width;copy.height=canvas.height;
      copy.getContext('2d').drawImage(canvas,0,0);
      return copy;
    } finally {
      renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
      invalidate(true);
    }
  }
  // A cropped catalog print comes from the same meshes, materials and lights as the exhibit.
  function thumbnail() {
    draw();
    const bbox=new THREE.Box3().setFromObject(model.root);
    const corners=[];
    for (const x of [bbox.min.x,bbox.max.x]) for(const y of [bbox.min.y,bbox.max.y])
      for(const z of [bbox.min.z,bbox.max.z]) corners.push(project(new THREE.Vector3(x,y,z)));
    const left=Math.min(...corners.map(p=>p.x))*width, right=Math.max(...corners.map(p=>p.x))*width;
    const top=Math.min(...corners.map(p=>p.y))*height,bottom=Math.max(...corners.map(p=>p.y))*height;
    const size=Math.max(right-left,bottom-top)*.92,scale=canvas.width/width;
    const icon=document.createElement('canvas'); icon.width=icon.height=192;
    const ctx=icon.getContext('2d');
    ctx.fillStyle='#f1e9d8';ctx.fillRect(0,0,192,192);
    ctx.drawImage(canvas,((left+right-size)/2)*scale,((top+bottom-size)/2)*scale,size*scale,size*scale,0,0,192,192);
    return icon.toDataURL('image/png');
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {mount,thumbnail,resize,begin,move,end,hitTest,stepZoom,orbit,toggleDemo,reset,setSpin,
    chooseTool,restoreDish,emptyDish,print,get arrangement(){return harvest?.arrangement||[];},get spinning(){return spinning;},get owner(){return owner;},get mode(){return mode;}};
}
