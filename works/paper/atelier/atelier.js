import * as T from 'three';
import {devicePose} from './devices.js';
import {dressCourse} from './labScene.js';
import {carry} from './lineTools.js';
import {makeCoach,couple} from './train.js';
import {makeMonitor} from './monitor.js';
import {example as preset,challenge,valley} from './physics.js';
const courses=[preset,challenge,valley];
import {pencil} from './pencils.js';
import {buildTrip} from './trip.js';
import {makeBoat} from '../src/vehicles.js';
import {buildRails} from '../src/track.js';
import {paperCamera,fitDesk,project,inkPath,closest,raise} from './spatial.js';
import {construction,interval} from './assembly.js';
import {trackEditor} from './editor.js';
import {paperRoute} from './paperRoute.js';
import {spawn,fromInk} from '../src/boat.js';
import {artist,lake,water} from './sketch.js';
const $=id=>document.getElementById(id);
const {min,max,abs,cos,sin,hypot,PI}=Math;
const {clamp}=T.MathUtils;
const desk=$('desk'),paper=$('drawing'),craft=$('miniature'),nib=$('nib'),note=$('line'),book=artist(paper);
const tools=['rail','boat','wind'],hues=['#b83822','#21659a','#20765c'],names=['画轨道','画纸船','画风向'];
const defaults={rail:preset,boat:spawn,wind:[[487,439],[762,414]]};
let x0=0,y0=0;
let state={...defaults,wind:null},tool='rail',points=[],pointer=null,xscale,yscale,timer,sound=false,audio,trip;
let animating=false,rubbing,grading=false,lift=null,pendingEntry=false;
const route=paperRoute($('marks'));

function pressure(value=0){
  if(!audio||!sound)return;
  if(!rubbing){
    const samples=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
    const ch=samples.getChannelData(0);
    for(let j=0;j<ch.length;j++)ch[j]=(Math.random()*2-1)*(.7+.25*Math.sin(j*.004)+.15*Math.cos(j*.001));
    const noise=audio.createBufferSource(),graphite=audio.createBiquadFilter(),gain=audio.createGain();
    graphite.type='bandpass';graphite.frequency.value=2180;graphite.Q.value=.95;
    noise.buffer=samples;noise.loop=true;gain.gain.value=0;
    noise.connect(graphite);graphite.connect(gain);gain.connect(audio.destination);noise.start();
    rubbing={noise,gain:gain.gain};
  }
  const t=audio.currentTime;
  rubbing.noise.playbackRate.value=.82+.23*value;
  rubbing.gain.cancelScheduledValues(t);rubbing.gain.setTargetAtTime(.092*value,t,.013);
  rubbing.gain.setTargetAtTime(0,t+.036,.035);
}
let editor=null;
const stack=[],future=[],motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
const active=()=>tool==='rail'?state.rail:state.boat;
function scale(){
  const w=innerWidth-($('record').hidden?0:$('record').getBoundingClientRect().width);
  xscale=w/1474;yscale=innerHeight/919;
  x0=(w-1586*xscale)/2;y0=(innerHeight-992*yscale)/2;
  trip?.resize();
  desk.style.transform='scale('+xscale+','+yscale+') translate(-50%,-50%)';
}
scale();addEventListener('resize',scale);
const monitor=makeMonitor({resize:scale,choose:shape=>save(shape),launch:embark});
async function expand(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{hint('浏览器限制全屏，请用窗口的全屏键');}
}
function icon(){
  const on=!!document.fullscreenElement;
  for(const btn of document.querySelectorAll('.expand')){
    btn.title=on?'退出全屏 F':'全屏 F';btn.setAttribute('aria-label',btn.title);
    const strokes=on?'M12 4V12H4M20 4V12H28M12 28V20H4M28 20H20V28':'M4 12V4H12M20 4H28V12M4 20V28H12M20 28H28V20';
    btn.innerHTML='<svg viewBox="0 0 32 32"><path d="'+strokes+'"/></svg>';btn.onclick=expand;
  }
}
icon();addEventListener('fullscreenchange',icon);
function instruction(){
  if(tool==='rail'&&state.draft)return '从红点接着画，或另起一笔';
  if(tool==='rail')return grading?'沿轨道上下拖，调节坡高':'落笔是起点，收笔是终点';
  if(tool==='boat')return '在湖里，一笔画出小船';
  return state.wind?'风画好了，点纸船去试试':'划一笔，让湖面起风';
}
function hint(msg,life=3000){
  clearTimeout(timer);note.textContent=msg||instruction();
  if(msg&&life)timer=setTimeout(()=>note.textContent=instruction(),life);
}
function ping(hz){
  if(!sound||!audio)return;
  const a=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
  a.frequency.value=hz;
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.08,t+.01);gain.gain.exponentialRampToValueAtTime(.0001,t+.88);
  a.connect(gain);gain.connect(audio.destination);a.start();a.stop(t+.9);
}
$('sound').onclick=()=>{
  if(!window.AudioContext)return hint('此浏览器不支持声音');
  audio??=new AudioContext();audio.resume();sound=!sound;
  $('sound').setAttribute('aria-pressed',String(sound));
  $('sound').title=sound?'关闭声音':'开启声音';$('sound').setAttribute('aria-label',$('sound').title);ping(659);
};
$('help').onclick=()=>$('instructions').showModal();$('close').onclick=()=>$('instructions').close();
const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.08,2.08,1.587,-1.587,.05,80);
const renderer=new T.WebGLRenderer({canvas:$('toy'),antialias:true,alpha:true});
const perspective=paperCamera();
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const paperShade=new T.Mesh(new T.PlaneGeometry(95,78),new T.ShadowMaterial({opacity:.21,color:0x4a2d19}));
paperShade.rotation.x=-PI/2;paperShade.receiveShadow=true;scene.add(paperShade);
const lamp=new T.DirectionalLight(0xfff1da,2.2);
lamp.position.set(-21,40,-14);lamp.castShadow=true;
Object.assign(lamp.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:.2,far:110});
lamp.shadow.mapSize.set(2048,2048);lamp.shadow.bias=-.0004;
const toys=[0,1,2].map(makeCoach),ship=makeBoat();
const railModel=new T.Group();
railModel.add(...toys);
scene.add(lamp,new T.HemisphereLight(0xfffaf0,0xffd9b6,2.0),railModel,ship);
const connect=couple(railModel,toys),up=new T.Vector3(0,1,0),rot=new T.Matrix4();
let lastRoad,bridge,decor,cancel=0;
const building=construction({toys,connect,ping,refresh(){
  renderer.shadowMap.needsUpdate=true;
  if(editor?.active)editor.updateBuild();else renderer.render(scene,perspective);
}});
function replay(){
  if(building.status)building.finish();
  else if(bridge&&state.rail)building.start(bridge,monitor.road,[0,1],true);
}
function trainPose(road,s){
  decor?.tick(s,0,0);
  const screen=[];
  toys.forEach((toy,i)=>{
    const d=s-i*2;
    toy.visible=d>=-.08;
    if(!toy.visible)return;
    const {dir,side,normal,position}=devicePose(road,d,s);
    toy.position.copy(position);toy.quaternion.setFromRotationMatrix(rot.makeBasis(side,normal,dir.negate()));
    screen.push(project(toy.position.clone().addScaledVector(normal,.78)));
  });
  const x=screen.map(a=>a[0]),y=screen.map(a=>a[1]),x0=min(...x)-40,y0=min(...y)-38;
  Object.assign(craft.style,{width:(max(...x)-x0+40)+'px',height:(max(...y)-y0+38)+'px',
    transform:'translate('+x0+'px,'+y0+'px)'});
  $('toy').style.transform='translate('+(-x0)+'px,'+(-y0)+'px)';
  connect();
  if(editor?.active)editor.sync(state.rail);else renderer.render(scene,perspective);
}
function miniature(preview=false){
  building.finish();
  const token=++cancel,rail=tool==='rail',road=monitor.road;
  $('annotation').hidden=!(rail&&state.rail===preset&&!grading);
  craft.hidden=!active();
  craft.classList.toggle('rail',rail);
  desk.classList.toggle('grading',rail&&grading);
  desk.classList.toggle('workbench',rail);
  $('stationName').textContent=rail?'工 具 房':'折 页 湖';
  desk.querySelector('.serial').textContent=rail?'Nº 01　/　微 缩 工 具 房':'Nº 02　/　折 页 湖';
  $('bench').hidden=!rail;$('sheet').hidden=rail;
  $('extendDesk').hidden=!rail;$('extendDesk').disabled=!state.rail;
  $('grade').hidden=!rail;$('grade').disabled=!state.rail;
  $('grade').setAttribute('aria-pressed',String(grading));
  $('grade').textContent=grading?'继续画线':'↕ 调高度';
  route.clear();
  if(!active()){
    if(editor?.active){
      if(bridge)bridge.visible=false;
      if(decor)decor.group.visible=false;
      ship.visible=false;
      for(const t of toys)t.visible=false;
      connect();editor.sync(null);
    }
    if(rail&&state.draft){
      const pts=state.draft;
      for(let j=1;j<pts.length;j++)book.stroke(pts[j-1],pts[j],tool);
      const c=paper.getContext('2d');
      c.beginPath();c.arc(...pts.at(-1),7,0,PI*2);c.fillStyle='#b83822';c.fill();
      c.strokeStyle='#fff2da';c.lineWidth=2;c.stroke();
    }
    return;
  }
  for(const toy of toys)toy.visible=rail;
  ship.visible=!rail;paperShade.visible=rail;lamp.castShadow=rail;
  if(bridge)bridge.visible=rail;
  if(decor)decor.group.visible=rail;
  if(rail){
    if(road!==lastRoad){
      if(bridge){
        railModel.remove(bridge);decor?.dispose();
        for(const o of bridge.children){o.dispose?.();o.geometry.dispose();o.material.dispose();}
      }
      lastRoad=road;bridge=buildRails(railModel,road.curve);decor=dressCourse(railModel,road);
    }
    if(!editor?.active&&renderer.domElement.width!==2538)renderer.setSize(2538,1587,false);
    route.annotate(state.rail,grading);
  }else{
    if(renderer.domElement.width!==810)renderer.setSize(810,618,false);
    craft.style.width=craft.style.height='';
    const shape=state.boat||spawn;
    ship.rotation.y=-1.18;ship.scale.set(shape.width*.82,.98,shape.length*.8);
    cam.position.set(0,4.5,8);cam.lookAt(0,.51,0);
    connect();renderer.render(scene,cam);
  }
  const begin=performance.now(),run=motion&&preview&&!grading&&!rail;
  function draw(now){
    if(token!==cancel||!$('trip').hidden)return;
    const age=(now-begin)/1000,u=run?min(1,age/1.35):1;
    if(rail){
      const dest=min(road.machines.length?4.2:max(5.1,road.release+1.4),road.length-.55),start=min(4.2,dest);
      trainPose(road,start+(dest-start)*(1-(1-u)**2));
    }else{
      const [x,y]=water([state.boat.x,state.boat.z]);
      if(motion){
        const bounce=2.5*sin(age*2.2)+(1-u)*(-30+15*sin(u*21));
        $('toy').style.transform='translateY('+bounce+'px) rotate('+(.032*sin(age*1.77))+'rad)';
      }else $('toy').style.transform='';
      craft.style.transform='translate('+(x-135)+'px,'+(y-120)+'px) rotate(-.07rad)';
    }
    if((!rail&&motion)||u<1)requestAnimationFrame(draw);
  }
  draw(begin);
}
$('grade').onclick=()=>{
  if(pointer!==null||!state.rail)return;
  grading=!grading;redraw();
};
function redraw(move=false){
  const rail=tool==='rail';
  if(!rail||!state.rail)grading=false;
  fitDesk(perspective,state.rail);
  monitor.edit(state.rail,tool);book.show(state,tool);miniature(move);
  $('undo').disabled=!stack.length;$('erase').disabled=!state[tool]&&!(rail&&state.draft);
  $('stub').disabled=!active();$('stub').setAttribute('aria-label',rail?'上车玩':'上船玩');
  $('board').textContent=rail?'乘车券':'登船券';
  $('train').textContent=rail?(state.rail&&!courses.includes(state.rail)?'我的轨道  '+monitor.road.length.toFixed(1)+' m':'ROLLER COASTER'):'LAKE CROSSING';$('number').textContent=rail?'0061':'0062';
  $('stub').style.setProperty('--a',rail?'#af321e':'#1c537b');
  craft.setAttribute('aria-label',rail?'点击过山车出发':'点击纸船出发');
  tools.forEach(name=>$(name).setAttribute('aria-pressed',String(name===tool)));
  const src=$(tool).firstElementChild;
  nib.width=src.width;nib.height=src.height;nib.getContext('2d').drawImage(src,0,0);
  hint();
}
function select(name){
  if(pointer!==null)return;
  if(name==='wind'&&!state.boat){tool='boat';redraw();hint('先在湖上画一艘船');return;}
  grading=false;tool=name;redraw();
}
tools.forEach((id,i)=>{
  const button=$(id);pencil(button.firstElementChild,hues[i],names[i]);
  button.onclick=()=>select(id);
});
function save(value,msg,draft=null,build='none',settings){
  const previous=state.rail;
  future.length=0;stack.push({tool,state,settings:settings&&monitor.cfg});if(stack.length>48)stack.shift();
  state={...state,[tool]:value};
  if(settings)monitor.configure(settings);
  if(tool==='rail')state.draft=draft;
  redraw(!!value);hint(msg);
  if(tool==='rail'&&value&&motion&&build!=='none'){
    building.start(bridge,monitor.road,interval(previous,value,monitor.road.curve,build==='reverse'));
  }
}
// Only a sample that changed the physics settings should restore them on undo.
function travel(from,to){
  const target=from.pop();
  to.push({state,tool,settings:target.settings&&monitor.cfg});
  ({state,tool}=target);
  if(target.settings)monitor.configure(target.settings);
  redraw();
}
function undo(){
  if(pointer!==null)return;
  if(!stack.length)return hint('已经回到第一页了');
  if(editor?.active&&stack.at(-1).tool!=='rail')return;
  travel(stack,future);
}
function redo(){
  if(pointer!==null||!future.length||(editor?.active&&future.at(-1).tool!=='rail'))return;
  travel(future,stack);
}
$('undo').onclick=undo;
$('example').onclick=()=>save(defaults[tool]);
$('erase').onclick=$('rubber').onclick=()=>{
  if(!state[tool]&&!(tool==='rail'&&state.draft))return hint('纸上已经擦干净了');
  save(null,tool==='wind'?'风停了':'擦好啦，重新画一笔吧');
};
function point(e){
  const rail=tool==='rail',x=(e.clientX-x0)/xscale,y=(e.clientY-y0)/yscale;
  if(rail&&state.rail&&pointer===null&&(grading||e.shiftKey))return [x,y];
  if(!rail)return [clamp(x,126,1448),clamp(y,196,724)];
  const depth=clamp(y,272,720),margin=244-(depth-272)*.26;
  return [clamp(x,margin,1586-margin),depth];
}
function onPage(e){
  const [x,y]=point(e);
  return abs(x-(e.clientX-x0)/xscale)<1&&abs(y-(e.clientY-y0)/yscale)<1;
}
function tip(e,writing){
  const x=(e.clientX-x0)/xscale,y=(e.clientY-y0)/yscale;
  const allowed=onPage(e);
  if(!allowed&&!writing){nib.hidden=true;paper.style.cursor='default';return;}
  paper.style.cursor='none';nib.hidden=false;
  nib.style.transform='translate('+(x-264)+'px,'+(y-27.5)+'px) rotate(213deg) scale('+(writing?1.03:1)+')';
}
function startInk(e){
  pendingEntry=false;
  const at=point(e),tail=tool==='rail'?state.draft?.at(-1):null;
  const resume=tail&&hypot(at[0]-tail[0],at[1]-tail[1])<43;
  points=resume?state.draft.slice():[at];
  route.clear();
  desk.classList.add('writing');++cancel;$('annotation').hidden=true;
  craft.hidden=tool!=='wind';
  if(!resume)book.show({...state,[tool]:null},tool);
  if(tool==='rail')hint('正在画轨道，松手生成',0);
  tip(e,true);
}
function begin(e){
  if(e.button!==0||pointer!==null||animating)return;
  building.finish();
  const rail=tool==='rail',at=point(e);
  if(rail&&state.rail&&(grading||e.shiftKey)){
    const pick=closest(state.rail,at);
    if(pick.distance<=38){
      lift={index:pick.index,y:at[1],nodes:state.rail};
      ++cancel;pointer=e.pointerId;paper.setPointerCapture(pointer);
      desk.classList.add('adjusting');nib.hidden=true;craft.hidden=true;
      route.annotate(lift.nodes,true,lift.index,true);
      return;
    }
    if(e.shiftKey){hint('按住轨道，向上抬或向下压');return;}
    // A pen stroke on empty paper should start a new line even after grading.
    grading=false;desk.classList.remove('grading');
  }
  if(!rail&&!onPage(e))return;
  e.preventDefault();pointer=e.pointerId;paper.setPointerCapture(pointer);
  points=[];
  // Wait for a stroke that started in the margin to cross onto the paper.
  pendingEntry=rail&&!onPage(e)?{clientX:e.clientX,clientY:e.clientY}:null;
  if(!pendingEntry)startInk(e);
}
function move(e){
  if(pointer!==null&&pointer!==e.pointerId)return;
  if(pendingEntry){
    if(!onPage(e)){
      pendingEntry={clientX:e.clientX,clientY:e.clientY};
      return;
    }
    let a=pendingEntry,b=e;
    for(let i=0;i<10;i++){
      const mid={clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2};
      if(onPage(mid))b=mid;else a=mid;
    }
    startInk(b);
    appendPoint(e);return;
  }
  if(lift){
    const dy=lift.y-(e.clientY-y0)/yscale;
    const original=new T.Vector3(...state.rail[lift.index]);
    const h=project(original)[1]-project(original.clone().add(up))[1];
    lift.nodes=raise(state.rail,lift.index,clamp(dy/max(12,h),-12,12));
    route.annotate(lift.nodes,true,lift.index,true);
    return;
  }
  if(tool==='rail'&&state.rail&&pointer===null&&(grading||e.shiftKey)){
    const hit=closest(state.rail,point(e));
    const index=hit.distance<38?hit.index:-1;
    nib.hidden=true;paper.style.cursor=index<0?'default':'ns-resize';
    route.annotate(state.rail,true,index);return;
  }
  tip(e,pointer!==null);
  if(pointer===null)return;
  for(const sample of e.getCoalescedEvents?.()||[])appendPoint(sample);
  appendPoint(e);
}
function appendPoint(e){
  const p=point(e),last=points.at(-1);
  if(hypot(last[0]-p[0],last[1]-p[1])<1.2)return;
  points.push(p);book.stroke(last,p,tool);pressure(min(1,hypot(last[0]-p[0],last[1]-p[1])*.105));
}
function finish(e,interrupted=false){
  if(pointer===null||e.pointerId!==pointer)return;
  if(!interrupted)move(e);
  nib.hidden=true;pointer=null;pressure();desk.classList.remove('writing');
  if(pendingEntry){
    pendingEntry=false;redraw();hint('在方格纸上画一笔');return;
  }
  if(lift){
    desk.classList.remove('adjusting');
    const {nodes,index}=lift;lift=null;
    if(abs(nodes[index][1]-state.rail[index][1])<.03){redraw();return;}
    save(carry(state.rail,nodes),'坡高 '+nodes[index][1].toFixed(1)+' 米，已重算受力');return;
  }
  const reject=msg=>{redraw();hint(msg);};
  if(points.length<2)return reject(instruction());
  if(tool==='rail'){
    const samples=inkPath(points);
    if(!samples){
      save(null,null,points.slice());
      return;
    }
    save(samples,null,null,'forward');
    hint('已生成 '+monitor.road.length.toFixed(1)+' 米轨道 · 可试车');
    ping(523);
  }else if(tool==='boat'){
    const hull=fromInk(points.map(lake));
    if(hull.error)return reject(hull.error.includes('岸')?'靠岸太近，往湖心画一点':'船太小了，画大一些');
    save(hull,'小船下水了，点它出发');ping(659);
  }else{
    const a=points[0],b=points.at(-1);
    if(hypot(a[0]-b[0],a[1]-b[1])<30)return reject('把风画长一些');
    save([a,b]);ping(784);
  }
}
paper.onpointerdown=begin;paper.onpointermove=move;paper.onpointerup=finish;
// A browser interrupt often reports (0,0). Commit only recorded points.
paper.onlostpointercapture=paper.onpointercancel=e=>finish(e,true);
function finishPending(){
  press=null;
  if(pointer!==null)finish({pointerId:pointer},true);
}
addEventListener('blur',finishPending);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishPending();});
paper.onpointerleave=()=>{
  if(pointer!==null)return;
  nib.hidden=true;
  if(tool==='rail')route.annotate(state.rail,grading);
};
addEventListener('keyup',e=>{if(e.key==='Shift'&&tool==='rail'&&pointer===null)route.annotate(state.rail,grading);});
function embark(){
  if(pointer!==null||!active()||animating)return;
  building.finish();
  editor?.stopPreview();
  animating=true;
  nib.hidden=true;
  const rect=(editor?.active?$('eRide'):craft).getBoundingClientRect();
  const origin=((rect.left+rect.width/2)/innerWidth*100)+'% '+((rect.top+rect.height/2)/innerHeight*100)+'%';
  ping(660);
  if(motion&&!editor?.active)$('stub').animate([{transform:'rotate(6deg)'},{transform:'translateY(-12px) rotate(-5deg)'},{transform:'rotate(6deg)'}],{duration:420});
  requestAnimationFrame(()=>{
    try{
      trip??=buildTrip(ping,monitor);trip.enter(state,tool,origin);
    }catch(e){console.error(e);hint('请用支持 WebGL 2 的浏览器打开');}
    finally{animating=false;}
  });
}
$('return').addEventListener('click',()=>requestAnimationFrame(()=>miniature()));
// A short click boards the vehicle. Let the pen cross the object without
// stealing the middle of the lake or the top of a hill from a drawing gesture.
let press=null;
craft.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return;
  e.preventDefault();craft.setPointerCapture(e.pointerId);
  press={clientX:e.clientX,clientY:e.clientY,pointerId:e.pointerId,shiftKey:e.shiftKey,button:0,preventDefault(){}};
};
craft.onpointermove=e=>{
  if(e.pointerId!==press?.pointerId||hypot(e.clientX-press.clientX,e.clientY-press.clientY)<6)return;
  const start=press;press=null;begin(start);
  if(pointer===e.pointerId)move(e);
};
craft.onlostpointercapture=craft.onpointercancel=()=>press=null;
craft.onpointerup=e=>{
  if(e.pointerId===press?.pointerId){
    const start=press;press=null;
    if(hypot(e.clientX-start.clientX,e.clientY-start.clientY)<6)embark();
    else {begin(start);finish(e);}
  }
  else if(pointer===e.pointerId)finish(e);
};
craft.onclick=e=>{if(!e.detail)embark();};
$('stub').onclick=embark;
addEventListener('keydown',e=>{
  if($('instructions').open||$('physicsHelp').open||e.repeat)return;
  if(editor?.active&&$('trip').hidden){editor.key(e);return;}
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&pointer===null){
    if(e.code==='KeyF'){expand();return;}
    if(e.code==='KeyM'){monitor.toggle();return;}
  }
  if(!$('trip').hidden){
    if(e.code==='Escape')requestAnimationFrame(()=>miniature());
    return;
  }
  if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo();}
  if(e.ctrlKey||e.metaKey||e.altKey||pointer!==null)return;
  if(e.code.startsWith('Digit')&&tools[Number(e.key)-1])select(tools[Number(e.key)-1]);
  if(e.code==='KeyP')embark();
});
function openEditor(){
  if(pointer!==null||animating||tool!=='rail'||!$('trip').hidden)return;
  building.finish();++cancel;grading=false;nib.hidden=true;
  editor??=trackEditor({scene,renderer,railModel,shade:paperShade,monitor,save,undo,redo,pressure,
    building,replay,history:dir=>(dir===1?future:stack).at(-1)?.tool==='rail',
    ride:embark,restore:()=>redraw()});
  editor.open(state.rail);
}
$('openEditor').onclick=openEditor;
$('extendDesk').onclick=()=>{
  openEditor();
  if(editor?.active)editor.choose('extend',true);
};
for(const target of [paper,craft]){
  target.addEventListener('contextmenu',e=>{if(tool==='rail')e.preventDefault();});
  target.addEventListener('pointerdown',e=>{
    if(e.button!==2||tool!=='rail'||pointer!==null||animating)return;
    e.preventDefault();openEditor();editor?.begin(e);
  });
  target.addEventListener('wheel',e=>{
    if(tool!=='rail'||pointer!==null||animating||!e.deltaY)return;
    openEditor();editor?.wheel(e);
  },{passive:false});
}
redraw();
if(document.body.dataset.start==='edit'){
  openEditor();
  if(motion)building.start(bridge,monitor.road);
}
document.fonts.ready.then(()=>{
  if(pointer!==null||!$('trip').hidden)return;
  if(editor?.active)editor.sync(state.rail);
  else if(tool==='rail')route.annotate(state.rail,grading);
  else book.show(state,tool);
});
if(new URLSearchParams(location.search).has('debug'))window.studio={get status(){return {tool,state,lab:{zones:state.rail?.zones||[],outside:!!state.rail?.outside,fold:state.rail?.fold,machines:monitor.road?.machines.map(m=>m.kind),cfg:monitor.cfg},grading,building:building.status,editor:editor?.status,forecast:monitor.preview,
  route:monitor.road?.profile, sameRoute:trip?.uses(monitor.road),trip:trip?.status,desk:$('trip').hidden};}};
