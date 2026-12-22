import * as T from 'three';
import {G,STEP,PITCH,station} from './physics.js';
import {devicePose} from './devices.js';

const {max,min,sqrt,abs,ceil,floor,exp}=Math;
const V=(...v)=>new T.Vector3(...v);
const {lerp,clamp}=T.MathUtils;
const up=V(0,1,0);
const labels={stalled:'失速回滑',high:'谷底脱轨',low:'坡顶脱轨',side:'弯道脱轨',
  collision:'交叉碰撞',overshoot:'冲出车站',gap:'断轨坠落'};

// Keep only the actual last two seconds, including manual braking. Seeking
// never runs the current controls through a second, hypothetical simulation.
export function flightRecorder(){
  const ring=Array(1+Math.round(2/STEP));
  let count=0;
  function record({s,v,t}){ring[count++%ring.length]={s,v,t};}
  function take(){
    const list=[];
    for(let i=max(0,count-ring.length);i<count;i++)list.push(ring[i%ring.length]);
    return list;
  }
  return {record,take};
}

// The forecast and the run stop at the same incident. Any following motion
// is integrated separately to keep the event data and its location exact.
function rollback({road,p,cfg}){
  let {s,v}=p;
  const frames=[{s,v:0}];
  const ratchet=min(s,road.release);
  const hill=()=>road.read(s).reduce((sum,car)=>sum+car.dy,0)*G/3;
  for(let i=0;i<3/STEP;i++){
    // Signed velocity on the original rail. The anti-return brake clamps
    // after a short delay, or immediately on meeting the lift mechanism.
    const brake=i*STEP>1.53?11:0;
    const a=-hill()+G*cfg.roll+.72*v*v/cfg.mass+brake;
    const nv=min(0,v+a*STEP);
    s=max(ratchet,s+(v+nv)*.5*STEP);
    v=s===ratchet?0:nv;
    frames.push({s,v});
    if(!v)break;
  }
  return frames;
}

function detached({road,p,f}){
  const origin=new T.Matrix4();
  const collision=p.outcome==='collision';
  const gap=p.outcome==='gap';
  const over=p.outcome==='overshoot';
  const residual=sqrt(max(0,p.v*p.v-2*station.stroke*station.brake));
  const lateral=p.outcome==='side'?-Math.sign(f.side[p.car-1]):0;
  let rebound;
  if(collision){
    // Glance away into the open angle on the approach side of the crossing.
    const entry=road.tangent(p.s),other=road.tangent(road.collision.other);
    if(other.dot(entry)<0)other.negate();
    rebound=other.sub(entry);
    if(rebound.lengthSq()<.04)rebound.copy(road.frame(p.s).side);
    rebound.setLength(min(5,p.v*.78));
  }
  const bodies=Array.from({length:3},(_,i)=>{
    const {dir,side,normal,position}=devicePose(road,p.s-PITCH*i,p.s);
    const quat=new T.Quaternion().setFromRotationMatrix(origin.makeBasis(side,normal,dir.clone().negate()));
    // A missed jump hits the lip, dissipating forward momentum before falling.
    const speed=over?residual:gap?min(1.9,p.v*.29):p.v;
    const vel=dir.clone().multiplyScalar(speed).addScaledVector(side,lateral*min(2.2,p.v*.32));
    if(collision)vel.copy(rebound).addScaledVector(up,min(p.v*.54,2.25));
    else if(!over&&!gap)vel.addScaledVector(normal,1.25/(i+1));
    if(gap)vel.y=min(vel.y,-1);
    const spin=V(-.4-(i?.65:1.25),.15*(i-1),lateral*(2.05-.41*i)+(gap?.25:.08));
    return {pos:position.clone().addScaledVector(normal,.66),vel,spin,quat};
  });
  // A compact body per paper carriage, linked by distance constraints.
  // Each body tumbles about its centre, rebounds and loses energy on wood.
  const frames=[];
  const axis=V(),delta=V(),dq=new T.Quaternion();
  const store=()=>frames.push({s:p.s,v:bodies[0].vel.length(),cars:bodies.map(b=>({
    pos:V(0,-.66,0).applyQuaternion(b.quat).add(b.pos),quat:b.quat.clone()
  }))});
  store();
  for(let j=0;j<2.8/STEP;j++){
    for(const b of bodies){
      b.vel.y-=G*STEP;
      b.pos.addScaledVector(b.vel,STEP);
      dq.setFromAxisAngle(axis.copy(b.spin).normalize(),b.spin.length()*STEP);
      b.quat.multiply(dq).normalize();
    }
    for(let pass=0;pass<3;pass++)for(let i=1;i<3;i++){
      const a=bodies[i-1],b=bodies[i];
      delta.subVectors(a.pos,b.pos);
      const d=delta.length();
      if(d<1e-6)continue;
      delta.divideScalar(d);
      const corr=(d-clamp(d,1.81,2.14))*.5;
      a.pos.addScaledVector(delta,-corr);
      b.pos.addScaledVector(delta,corr);
      const diff=(a.vel.dot(delta)-b.vel.dot(delta))*.5;
      a.vel.addScaledVector(delta,-diff);
      b.vel.addScaledVector(delta,diff);
    }
    let resting=true;
    for(const b of bodies){
      const ground=road.curve.floorAt?.(b.pos.x,b.pos.z)??0;
      const bottom=ground+.885+.1*abs(axis.copy(up).applyQuaternion(b.quat).y);
      if(b.pos.y<=bottom){
        b.pos.y=bottom;
        b.vel.y=b.vel.y<-.7?-b.vel.y*.21:max(0,b.vel.y);
        b.vel.x*=exp(-4.2*STEP);b.vel.z*=exp(-4.2*STEP);
        b.spin.multiplyScalar(exp(-6*STEP));
      }
      if(b.vel.lengthSq()>.01||b.pos.y>bottom+.005)resting=false;
    }
    store();
    if(resting)break;
  }
  return frames;
}

export function incidentTape(run,history){
  const {p}=run;
  const title=labels[p.outcome];
  if(!title)return null;
  const path=p.outcome==='stalled'?rollback(run):detached(run);
  const start=history[0].t-p.t,end=(path.length-1)*STEP;
  function pose(time){
    time=clamp(time,start,end);
    if(time<0){
      const t=p.t+time;
      let lo=0,hi=history.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(history[mid].t<t)lo=mid;else hi=mid;
      }
      const a=history[lo],b=history[hi],u=(t-a.t)/max(1e-9,b.t-a.t);
      return {s:lerp(a.s,b.s,u),v:lerp(a.v,b.v,u),t};
    }
    const n=clamp(time/STEP,0,path.length-1),i=floor(n);
    const a=path[i],b=path[ceil(n)],u=n-i;
    const cars=a.cars?.map((car,k)=>({pos:car.pos.clone().lerp(b.cars[k].pos,u),
      quat:car.quat.clone().slerp(b.cars[k].quat,u)}));
    return {s:lerp(a.s,b.s,u),v:lerp(a.v,b.v,u),t:p.t+time,cars};
  }
  return {title,start,end,pose};
}

// The little strip under the scene is also a scrubber. Its red mark is t=0,
// the instant at which the simulation's verdict and load record were frozen.
export function incidentPlayer(stage,reduced,follow){
  const note=document.getElementById('endNote');
  const repeat=document.createElement('button');
  repeat.id='replayIncident';repeat.textContent='慢放回看';repeat.hidden=true;
  note.querySelector('div').append(repeat);
  const strip=document.createElement('div');
  strip.id='incident';strip.hidden=true;
  strip.innerHTML='<div><strong></strong><small></small><output></output></div>'+
    '<div><button id="incidentPause" title="暂停或继续 P">暂停</button>'+
    '<label><input id="incidentSeek" type="range" aria-label="回看进度" step="any"></label>'+
    '<button id="incidentRate" title="切换回放速度"></button><button id="incidentEnd">结束回看</button></div>';
  stage.append(strip);
  const find=selector=>strip.querySelector(selector);
  const slider=find('input'),pause=find('#incidentPause'),speed=find('#incidentRate');
  const title=find('strong'),phase=find('small'),output=find('output');
  let tape,time,paused,rate,current;
  function clear(){
    strip.hidden=repeat.hidden=true;
    tape=current=null;
  }
  function playState(hold){
    paused=hold;
    pause.textContent=paused?'继续':'暂停';
  }
  function render(){
    slider.value=time;
    current=tape.pose(time);
    output.textContent=(time>0?'+':'')+time.toFixed(2)+' s';
    phase.textContent=(time<0?'事发前':current.v<-.01?'回滑中':'事发后')+'　'+abs(current.v).toFixed(1)+' m/s';
    speed.textContent=rate+'×';
  }
  function begin(replay){
    time=replay?tape.start:0;
    rate=replay?.5:.8;
    playState(false);
    note.hidden=true;strip.hidden=false;
    title.textContent=tape.title;
    slider.min=tape.start;slider.max=tape.end;
    strip.style.setProperty('--trigger',(-100*tape.start/(tape.end-tape.start))+'%');
    follow();
    render();
  }
  function finish(){
    time=tape.end;
    render();
    strip.hidden=true;note.hidden=false;
  }
  function show(run,history){
    tape=incidentTape(run,history);
    if(!tape)return;
    repeat.hidden=false;
    if(!reduced.matches&&tape.end>.03)begin(false);
  }
  function tick(dt){
    if(strip.hidden||paused)return;
    time+=dt*rate;
    if(time>=tape.end)finish();
    else render();
  }
  function toggle(){if(!strip.hidden)playState(!paused);}
  pause.onclick=toggle;
  speed.onclick=()=>{rate=rate===.5?.25:rate===.25?1:.5;render();};
  find('#incidentEnd').onclick=finish;
  slider.oninput=()=>{
    time=Number(slider.value);
    playState(true);
    render();
  };
  repeat.onclick=()=>begin(true);
  return {show,clear,tick,toggle,get active(){return !strip.hidden;},get pose(){return current;},
    get status(){return tape?{title:tape.title,active:!strip.hidden,time,paused,rate,s:current?.s,v:current?.v}:null;}};
}
