import * as T from 'three';
import {makeScenery} from '../src/scenery.js';
import {makeLake} from '../src/lake.js';
import {makeBoat} from '../src/vehicles.js';
import {boatWorld} from '../src/boat.js';
import {makeBells} from '../src/bells.js';
import {buildRails} from '../src/track.js';
import {makeCoach,couple,rollWheels} from './train.js';
import {PITCH,STEP} from './physics.js';
import {drawRoute} from '../src/route.js';
import {routeSlip} from './paperRoute.js';
import {gates} from './gates.js';
import {workshop} from './workshop.js';
import {makePrint} from './print.js';
import {flightRecorder,incidentPlayer} from './incidents.js';
import {dressCourse} from './labScene.js';
import {devicePose} from './devices.js';

const $=id=>document.getElementById(id);
const {sin,cos,min,max,exp}=Math,{lerp,clamp}=T.MathUtils;
const vec=()=>new T.Vector3();
export function buildTrip(ping,monitor){
  const stage=$('trip'),canvas=$('world'),scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.06,180);
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance'});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const sun=new T.DirectionalLight(0xfff0d5,2.4);
  sun.position.set(-24,56,31);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:.1,far:150});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;
  const lake=new T.Group();scene.add(sun,lake);
  lake.add(new T.HemisphereLight(0xfffaf0,0xffd9b6,2.2));
  const water=makeLake(lake),drift=makeScenery(lake);
  let shop,lighting='afternoon',dirty=true;
  const lightKeys=[...$('daylight').querySelectorAll('button')];
  function selectLight(key){
    lighting=key;dirty=true;
    for(const b of lightKeys)b.setAttribute('aria-pressed',String(b.dataset.light===key));
    shop.userData.light.set(key,sun,scene);
  }
  for(const b of lightKeys)b.onclick=()=>selectLight(b.dataset.light);

  const coaches=[0,1,2].map(makeCoach),cart=coaches[0],boat=makeBoat();scene.add(...coaches,boat);
  const connect=couple(scene,coaches);
  const side=vec(),normal=vec(),dir=vec(),up=vec().set(0,1,0),rotator=new T.Matrix4();
  let run,railwork,currentRoad,decor,recorder;
  const slip=routeSlip($('route')),placeGates=gates(scene);
  // A short station apron supports the waiting rear carriages. The lead
  // carriage starts at the pen-down flag, right at the end of this apron.
  const apron=new T.Group();scene.add(apron);
  const deck=new T.Mesh(new T.BoxGeometry(2.3,.32,5.1),new T.MeshLambertMaterial({color:0xc87b43}));
  deck.position.set(0,-.56,2.55);apron.add(deck);
  for(const sign of [-1,1]){
    const rail=new T.Mesh(new T.BoxGeometry(.16,.16,5.1),new T.MeshLambertMaterial({color:0xce3926}));
    rail.position.set(.61*sign,-.08,2.55);apron.add(rail);
  }
  function placeCoaches(p=run.p){
    for(let i=coaches.length-1;i>=0;i--){
      const coach=coaches[i];
      if(p.cars){
        coach.position.copy(p.cars[i].pos);
        coach.quaternion.copy(p.cars[i].quat);
        if(i===0){
          normal.set(0,1,0).applyQuaternion(coach.quaternion);
          dir.set(0,0,-1).applyQuaternion(coach.quaternion);
          side.set(1,0,0).applyQuaternion(coach.quaternion);
        }
      }else{
        const frame=devicePose(run.road,p.s-i*PITCH,p.s);
        dir.copy(frame.dir);side.copy(frame.side);normal.copy(frame.normal);
        coach.position.copy(frame.position);coach.quaternion.setFromRotationMatrix(rotator.makeBasis(side,normal,dir.clone().negate()));
      }
    }
    connect();rollWheels(coaches,p.s,p.v);
  }
  function prepare(){
    run=monitor.start();
    recorder=flightRecorder();recorder.record(run.p);
    const sheet=shop.getObjectByName('原纸面');
    if(sheet)sheet.visible=!run.road.nodes.fold;
    if(run.road.nodes.some(([x,,z])=>Math.abs(x)>22||z< -18||z>14))range=58;
    if(currentRoad!==run.road){
      if(railwork){
        scene.remove(railwork);
        decor.dispose();
        for(const obj of railwork.children){obj.dispose?.();obj.geometry.dispose();obj.material.dispose();}
      }
      currentRoad=run.road;railwork=buildRails(scene,currentRoad.curve);
      decor=dressCourse(scene,currentRoad,{ride:true});
    }
    placeGates(run.road);placeCoaches();apron.position.copy(cart.position);apron.quaternion.copy(cart.quaternion);
  }
  const sailing=boatWorld(scene,boat),bells=makeBells(scene);
  const held=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const incident=incidentPlayer(stage,reduced,()=>{
    if(!following)toggle(true);
    $('notice').hidden=true;
  });
  const render=makePrint(scene,renderer);
  let data,ride,playing,seat,yaw,pitch,range,glance,tilt,drag,t,last,acc,morph;
  let following,orbit,rise,zoom;
  let timer,anim;
  const pos=vec(),rot=new T.Quaternion(),aim=vec(),forward=vec();
  let lens,near;
  function resize(){
    dirty=true;
    const w=stage.clientWidth||innerWidth;
    renderer.setPixelRatio(min(devicePixelRatio,1.65,2480/w));
    renderer.setSize(w,innerHeight,false);
    camera.aspect=w/innerHeight;camera.updateProjectionMatrix();
  }
  resize();addEventListener('resize',resize);
  function say(msg,duration=3200){
    clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=msg;
    timer=setTimeout(()=>$('notice').hidden=true,duration);
  }
  function reset(){
    incident.clear();dirty=true;
    held.clear();playing=seat=true;drag=null;glance=tilt=yaw=t=acc=0;pitch=ride?.59:.404;range=ride?45:51;morph=1;
    following=false;orbit=.36;rise=.33;zoom=8.5;
    $('endNote').hidden=true;$('hold').disabled=false;
    if(ride)prepare();else{
      placeGates(null);connect();sailing.reset(data.boat);bells.reset();
      const [a,b]=data.wind||[[0,0],[0,0]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
      const s=min(.005,1.8/max(1,l));sailing.wind.set(dx*s,0,dz*s);
    }
    $('hold').textContent='暂停';$('view').textContent='看全景';$('follow').textContent='侧面跟车';
    say(ride?'空格刹车　·　C 跟车　·　V 全景　·　M 试车记录':'用 WASD 掌舵，找齐三只浮铃');
  }
  function enter(newData,mode,origin){
    data=newData;ride=mode==='rail';
    stage.classList.toggle('rails',ride);
    if(ride&&!shop){shop=workshop();scene.add(shop);}
    if(shop)shop.visible=ride;
    lake.visible=!ride;
    if(ride)selectLight(lighting);
    else{
      scene.fog=null;sun.position.set(-24,56,31);sun.intensity=2.4;sun.color.set(0xfff0d5);
      sun.shadow.radius=1;sun.shadow.normalBias=0;sun.shadow.bias=-.0004;
      sun.shadow.camera.far=150;sun.shadow.camera.updateProjectionMatrix();
    }
    for(const coach of coaches)coach.visible=ride;
    if(railwork)railwork.visible=ride;apron.visible=ride;
    if(decor)decor.group.visible=ride;
    boat.visible=sailing.wake.visible=bells.group.visible=!ride;
    stage.hidden=false;$('desk').inert=true;
    reset();resize();
    last=performance.now();frame(last);
    anim?.cancel();
    if(!reduced.matches){
      const at=' at '+origin;
      anim=stage.animate([{clipPath:'circle(0%'+at+')'},{clipPath:'circle(150%'+at+')'}],{duration:740,easing:'cubic-bezier(.43,.03,.18,.99)'});
    }
    $('return').focus({preventScroll:true});
  }
  function exit(){
    incident.clear();
    anim?.cancel();held.clear();stage.hidden=true;
    playing=false;monitor.leave();
    const editing=!$('draft').hidden;
    $('desk').inert=editing;
    $(editing?'eRide':'stub').focus({preventScroll:true});
  }
  function pause(){
    if(incident.active){incident.toggle();return;}
    if(ride&&run.p.outcome!=='running')return;
    playing=!playing;held.clear();$('hold').textContent=playing?'暂停':'继续';if(ride)monitor.display(true);
  }
  function toggle(chase=false){
    if(chase&&!ride)return;
    dirty=true;
    seat=chase?following:!seat&&!following;
    following=chase&&!seat;glance=tilt=0;drag=null;
    $('view').textContent=seat||following?'看全景':'坐进去';
    $('follow').textContent=following?'回前排':'侧面跟车';
    if(!seat&&playing)say('拖动画面旋转，滚轮调整远近',1800);
    else $('notice').hidden=true;
    morph=reduced.matches?1:0;pos.copy(camera.position);rot.copy(camera.quaternion);lens=camera.fov;near=camera.near;
  }
  $('revise').onclick=()=>$('return').click();$('repeat').onclick=reset;
  $('return').onclick=exit;$('view').onclick=()=>toggle();$('again').onclick=reset;$('hold').onclick=pause;
  $('follow').onclick=()=>toggle(true);
  addEventListener('keydown',e=>{
    if(stage.hidden||$('physicsHelp').open||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(e.target.id==='incidentSeek'&&k.startsWith('Arrow'))return;
    if(!['KeyP','KeyL','KeyV','KeyC','KeyR','Escape','KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(k))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='KeyL'){
      if(ride)selectLight(lightKeys[(lightKeys.findIndex(b=>b.dataset.light===lighting)+1)%lightKeys.length].dataset.light);
      return;
    }
    if(k==='Escape')exit();else if(k==='KeyP')pause();else if(k==='KeyV')toggle();else if(k==='KeyC')toggle(true);else if(k==='KeyR')reset();else held.add(k);
  });
  addEventListener('keyup',e=>held.delete(e.code));
  addEventListener('blur',()=>{held.clear();drag=null;});
  document.addEventListener('visibilitychange',()=>{if(!stage.hidden&&playing&&document.hidden)pause();});
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,glance,tilt,orbit,rise};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    dirty=true;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(seat){glance=clamp(drag.glance-dx*.005,-1.7,1.7);tilt=clamp(drag.tilt-dy*.004,-.65,.55);}
    else if(following){orbit=drag.orbit-dx*.006;rise=clamp(drag.rise+dy*.004,.08,1.4);}
    else{yaw=drag.yaw-dx*.006;pitch=clamp(drag.pitch+dy*.004,.12,1.49);}
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{
    if(seat)return;
    dirty=true;e.preventDefault();
    if(following)zoom=clamp(zoom*exp(e.deltaY*.001),4.6,15);
    else range=clamp(range*exp(e.deltaY*.001),21,92);
  };
  const outside=vec();
  function look(dt){
    let fov,clip=.06;
    camera.up.set(0,1,0);
    if(following){
      // Use a chord spanning the three cars to keep a level horizon at crests.
      const head=incident.pose?.s??run.p.s,s=head-PITCH;
      aim.copy(coaches[1].position).addScaledVector(up,.84);
      forward.copy(devicePose(run.road,s+2.6,head).position).sub(devicePose(run.road,s-2.6,head).position);
      const f=run.road.frame(s);
      if(f.heading){
        // Keep looking from the same side as the train goes over the crown.
        outside.fromArray(f.heading);forward.crossVectors(up,outside);
      }else{
        forward.y=0;
        if(forward.lengthSq()<.0001)forward.set(0,0,-1);
        forward.normalize();
        outside.crossVectors(forward,up);
      }
      const r=zoom*max(1,1.09/camera.aspect);
      camera.position.copy(aim).addScaledVector(outside,r*cos(orbit)*cos(rise))
        .addScaledVector(forward,r*sin(orbit)*cos(rise)).addScaledVector(up,r*sin(rise));
      camera.lookAt(aim);fov=49;
      // Let the camera pass past the nearest tools beyond the train.
      clip=max(.06,r-4.15);
    }else if(!seat){
      const r=range*max(1,min(1.68,1.42/camera.aspect));
      if(ride)clip=max(.06,r-38);
      camera.position.set(r*sin(yaw)*cos(pitch),4+r*sin(pitch),r*cos(yaw)*cos(pitch));
      camera.lookAt(0,4,0);fov=50;
    }else if(ride){
      const head=incident.pose?.s??run.p.s;
      camera.position.set(-.315,1.44,.27).applyQuaternion(cart.quaternion).add(cart.position);
      aim.copy(devicePose(run.road,head+2.5,head).position).addScaledVector(normal,1.10).addScaledVector(side,-.315);
      forward.copy(camera.position).addScaledVector(dir,2.5).addScaledVector(normal,-.24);
      aim.lerp(forward,incident.pose?.cars?1:.55);
      camera.up.copy(normal);camera.lookAt(aim);
      const v=incident.pose?.v??run.p.v;
      fov=reduced.matches?68:66.5+4.2*T.MathUtils.smoothstep(v,2,13);
    }else{
      camera.position.set(0,1.18,.56*boat.scale.z).applyQuaternion(boat.quaternion).add(boat.position);
      aim.set(0,.61,-6).applyQuaternion(boat.quaternion).add(boat.position);
      camera.lookAt(aim);fov=63;
    }
    if(seat){
      if(!drag){glance*=exp(-dt*9);tilt*=exp(-dt*9);}
      camera.rotateY(glance);camera.rotateX(tilt);
    }
    if(morph<1){
      morph=min(1,morph+dt/.62);
      const q=morph*morph*(3-2*morph);
      camera.position.lerp(pos,1-q);camera.quaternion.slerp(rot,1-q);fov=lerp(lens,fov,q);clip=lerp(near,clip,q);
    }
    if(fov!==camera.fov||clip!==camera.near){camera.fov=fov;camera.near=clip;camera.updateProjectionMatrix();}
  }
  const input=(a,b)=>Number(held.has(a)||held.has(b)),step=STEP;
  let raf,pausedFrame=false,priorIncident;
  function frame(now){
    if(stage.hidden)return;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
    const dt=clamp((now-last)*.001,0,.075);last=now;
    if(playing){
      t+=dt;acc+=dt;
      while(acc>=step){
        if(ride){
          run.step(held.has('Space'));
          recorder.record(run.p);
          if(run.p.outcome!=='running'){
            playing=false;acc=0;held.clear();
            clearTimeout(timer);$('notice').hidden=true;$('hold').textContent='已结束';$('hold').disabled=true;
            monitor.finish();incident.show(run,recorder.take());ping(run.p.outcome==='complete'?880:196);break;
          }
        }
        else sailing.advance(step,input('KeyW','ArrowUp')-input('KeyS','ArrowDown'),input('KeyD','ArrowRight')-input('KeyA','ArrowLeft'));
        acc-=step;
      }
    }
    if(ride){
      incident.tick(dt);
      // Keep the composited frame while stationary. Camera input, viewport
      // changes, new lighting and replay scrubbing invalidate it immediately.
      if(!playing&&pausedFrame&&!dirty&&priorIncident===incident.pose&&!drag&&
          morph>=1&&Math.abs(glance)+Math.abs(tilt)<.00001)return;
      pausedFrame=!playing;dirty=false;priorIncident=incident.pose;
      const pose=incident.pose??run.p;
      shop.userData.light.time(reduced.matches?0:pose.t);
      placeCoaches(pose);slip({road:run.road,p:pose});decor.tick(pose.s,pose.t,pose.v);
      if(playing)monitor.display();
    }
    else{
      sailing.pose(t);const before=bells.score;bells.update(t,playing?sailing.pos:null);
      if(before!==bells.score){ping([0,523,659,784][bells.score]);if(bells.score===3)say('三只浮铃都响了，沿着灯塔靠岸吧。');}
    }
    if(!ride){
      drawRoute(null,sailing,bells);
      const label='浮铃　'+bells.score+' / 3',speed=sailing.speed.toFixed(1)+' m/s';
      if($('tally').textContent!==label)$('tally').textContent=label;
      if($('speed').textContent!==speed)$('speed').textContent=speed;
    }
    if(!ride){water(t);drift(t);}look(dt);render(camera,t,ride,seat?12:following?zoom*1.3:range*1.55);
  }
  return {enter,resize,uses:road=>run?.road===road,get status(){return {playing,seat,following,ride,t,lighting,incident:incident.status,head:cart.position.toArray(),normal:normal.toArray(),cameraUp:camera.up.toArray(),bells:bells.score,boat:sailing.pos.toArray(),wind:sailing.wind.toArray(),lap:run?.p.outcome==='complete'?1:0,length:run?.road.length,speed:ride?run.p.v:sailing.speed,progress:run?.p,reading:run?.f,prediction:run?.future.end};}};
}
