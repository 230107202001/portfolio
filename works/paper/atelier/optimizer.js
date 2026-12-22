// The same curve, drive settings, collision tests and 120 Hz integrator used by
// the ride evaluate every proposal. No server, model download or parameter edit.
import {G,standard,limits,makeCourse,forecast} from './physics.js';
import {floorAt,terrainHeight} from './paperSpace.js';
import {carry,pens} from './lineTools.js';

const {abs,min,max,exp,sqrt}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const bump=(s,center,width)=>exp(-(((s-center)/width)**2));
const load=(hi,lo,side)=>max((hi-1)/(limits.top-1),(1-lo)/(1-limits.bottom),side/limits.side);

// Relative material points, not a currency or a structural rating. Estimate
// upright length from the actual floor, including the bent paper and books.
function materials(road){
  const {profile,nodes,length}=road;
  let supports=0;
  for(let i=1;i<profile.length;i++){
    const {x,y,z,s}=profile[i];
    supports+=max(0,y-floorAt(nodes,x,z))*(s-profile[i-1].s);
  }
  const ink=(nodes.zones||[]).reduce((sum,z)=>sum+z.to-z.from,0);
  return length*(1+.4*ink)+.18*supports;
}

function evaluate(nodes,cfg){
  const road=makeCourse(nodes),{end,line}=forecast(road,cfg);
  const {s,t,v,outcome,peakG,lowG,sideG,peakSpeed}=end;
  let worst=0,hot=0,exposure=0,speedFloor=Infinity;
  for(let i=1;i<line.length;i++){
    const p=line[i],r=load(p.high,p.low,p.side);
    if(r>worst){worst=r;hot=p.s;}
    const dt=p.t-line[i-1].t;
    const accel=dt>0?(p.v-line[i-1].v)/(G*dt):0;
    exposure+=(r*r+.32*accel*accel)*dt;
    if(p.s>road.release)speedFloor=min(speedFloor,p.v);
  }
  const peak=load(peakG,lowG,sideG),rms=sqrt(exposure/max(.001,t));
  // Comfort rewards sustained gentle motion. Thrill rewards a mix of speed,
  // positive and negative load, and sustained changes in load. Passing also
  // rewards a speed margin against stalling or overrunning the station.
  const comfort=100*exp(-1.08*rms-.32*peak);
  const thrill=100*clamp(.32*s/max(.001,t)/11+.23*peak+.28*rms+.17*(peakG-lowG)/5.5);
  const reserve=outcome!=='complete'?0:100*clamp(1-.56*peak-.1*rms-.22*clamp(1-speedFloor/3)-.12*clamp((v-7)/3.5));
  const stats={outcome,progress:s/road.length,length:road.length,time:t,peakG,lowG,sideG,peakSpeed,
    thrill,comfort,reserve,cost:materials(road)};
  return {nodes,road,stats,hot,end};
}

// Array nodes and the route carry extra properties. Keep those properties and
// the exact identities of all untouched points, so history and rigid parts work.
function grade(parent,original,fn,passes=0){
  const {nodes,road}=parent,n=nodes.length;
  const s=nodes.map((p,i)=>road.curve.nodeU(i)*road.length);
  const fixed=i=>i<=0||i>=n-1||nodes[i].part||nodes[i-1].part||nodes[i+1].part;
  const room=[];
  for(let i=0;i<n;i++)room[i]=fixed(i)?0:room[i-1]+s[i]-s[i-1];
  for(let i=n-2;i>0;i--)room[i]=min(room[i],room[i+1]+s[i+1]-s[i]);
  const bases=nodes.map(([x,,z])=>floorAt(nodes,x,z));
  let h=nodes.map(([x,y,z],i)=>{
    const target=nodes.outside?max(bases[i],terrainHeight(x,z)):bases[i];
    return room[i]?fn(s[i],y,target):y;
  });
  for(let k=0;k<passes;k++){
    const prev=h;
    h=prev.map((y,i)=>room[i]?(prev[i-1]+2*y+prev[i+1])*.25:y);
  }
  let out;
  for(let i=1;i<n-1;i++){
    if(!room[i])continue;
    const p=nodes[i],y=p[1],u=clamp(room[i]/4);
    const lo=max(min(y,bases[i]+1.18),bases[i]+1.15,original[i][1]-4.5);
    const hi=min(nodes.fold||nodes.outside?18.5:12.5,original[i][1]+4.5);
    if(lo>hi)continue;
    const value=clamp(y+(h[i]-y)*u*u*(3-2*u),lo,hi);
    if(abs(value-y)<1e-5)continue;
    out??=Object.assign([],nodes);
    out[i]=Object.assign([],p,{1:value});
  }
  // Markings follow the same control points when hill lengths change.
  return out&&nodes.zones?.length?carry(nodes,out):out;
}

// Add pencil strips only on the free portions of the requested interval.
// Never silently erase or change the priority of the player's markings.
function paint({nodes,road},kind,a,b){
  const old=nodes.zones||[];
  let free=[[clamp(a/road.length),clamp(b/road.length)]];
  function exclude(from,to){
    free=free.flatMap(([l,r])=>to<=l||from>=r?[[l,r]]:[[l,from],[to,r]]);
  }
  for(const z of old){
    // Two adjacent springs would become one on the next paint edit.
    const pad=kind==='spring'&&z.kind===kind ? .1/road.length : 0;
    exclude(z.from-pad,z.to+pad);
  }
  for(const m of road.machines||[]){
    if(m.mobile)exclude(m.gate/road.length,m.lip/road.length);
    if(m.kind==='jump')exclude(m.pivot/road.length,m.release/road.length);
  }
  const strips=free.filter(([l,r])=>(r-l)*road.length>=.4).map(([from,to])=>({kind,from,to}));
  if(!strips.length)return;
  return Object.assign([],nodes,{zones:[...old,...strips]});
}

function mutate(parent,original,goal,k,generation){
  const {end,road,hot}=parent,{outcome,s}=end,{length:L,release}=road;
  const pen=(kind,a,b)=>paint(parent,kind,a,b);
  const shape=(fn,passes)=>grade(parent,original,fn,passes);
  const hill=(at,h,width)=>shape((d,y)=>y+h*bump(d,at,width));
  const flatten=(amount,extra=0,passes=3)=>shape((d,y,base)=>
    y+(base+1.8-y)*amount+extra*bump(d,max(4,release-2),7),passes);
  const scale=1/(1+.25*generation);
  if(outcome==='collision'){
    const {s:a,other:b}=road.collision;
    const [here,there]=k%2?[b,a]:[a,b];
    const delta=road.at(there).y-road.at(here).y;
    return hill(here,delta+1.95+k*.13,min((b-a)*.45,5+k));
  }
  if(outcome==='gap')return pen(k%2?'spring':'boost',s-2-k,s+.5);
  if(outcome==='overshoot')return pen('brake',s-2-k*1.4,s);
  if(outcome==='stalled'||outcome==='braked'||outcome==='timeout'){
    if(k===0)return pen('boost',s-4,s+3);
    if(k===4)return pen('boost',s-8,s+16);
    if(k===5)return pen('spring',s-2,s+.5);
    // Lift the first summit and ease later climbs. Estimate the height deficit
    // from the line ahead, then test actual energy losses with the whole train.
    let ahead=road.at(s).y;
    for(const p of road.profile)if(p.s>s&&p.s<s+20)ahead=max(ahead,p.y);
    const debt=clamp(ahead-road.at(max(0,release-2)).y+.4,.7,5);
    const reduction=[0,.46,.25,.67,0,0,.1,.58][k];
    return flatten(reduction,debt*(1-reduction));
  }
  if(outcome!=='complete'){
    if(k===0||k===4||k===6)return pen('brake',s-2.6-k,s-.25);
    if(k===1)return shape((d,y)=>y,12+generation*4);
    if(k===2&&outcome!=='high')return pen('magnet',s-3,s+6);
    return flatten(.08+.07*k);
  }

  if(goal==='thrill'){
    if(k===0)return flatten(-.18*scale);
    if(k===1||k===5)return pen('boost',L*(k===1 ? .18 : .61),L*(k===1 ? .27 : .73));
    const at=L*((.21*k+.17*generation)%.72+.14);
    return hill(at,(k===4?-1.1:1.2+.22*k)*scale,4+k%4);
  }
  if(goal==='cost'){
    if(k===0||k===3)return shape((d,y,base)=>y+(base+1.18-y)*(k===0 ? .58 : .22),4);
    if(k===5)return shape((d,y)=>y,18);
    return flatten((.12+.085*k)*scale,k%2 ? .6 : 0);
  }
  if(k===0||k===3||k===6)return flatten([.28,0,0,.55,0,0,.76][k]*scale);
  if(k===1)return shape((d,y)=>y,10+generation*5);
  if(k===2||k===4)return pen('brake',hot-k,hot-.2);
  if(k===5)return hill(hot,1.25*scale,6);
  return flatten(.42*scale,.7);
}

function rate(candidate,base,goal){
  const {nodes,stats}=candidate;
  let sum=0,peak=0;
  nodes.forEach((p,i)=>{
    const diff=abs(p[1]-base.nodes[i][1]);
    sum+=diff;peak=max(peak,diff);
  });
  const strips=nodes.zones?.slice(base.nodes.zones?.length||0)||[];
  // Prefer smaller interventions and fewer strips when scores are close.
  const penalty=.67*sum/nodes.length+.16*peak+strips.reduce((a,z)=>a+.35+6*(z.to-z.from),0);
  // In pass mode reaching a reasonable margin is enough. Avoid erasing the
  // player's hills to squeeze the last points out of an already good design.
  const objective=goal==='cost'?-100*stats.cost/base.stats.cost:
    goal==='pass'?min(52,stats.reserve)-1.5*peak-sum/nodes.length:stats[goal];
  candidate.score=(stats.outcome==='complete'?1000+objective:100*stats.progress)-penalty;
  candidate.delta=peak;
  candidate.strips=strips;
  return candidate;
}

function describe(best,changed){
  const pass=best.end.outcome==='complete';
  if(!changed&&best.end.outcome==='gap')return '飞跃速度不足，试着调高限速再试算';
  if(!changed)return pass?'原轨已通过，本轮保留原稿':'未找到更优解，保留原稿';
  const changes=[];
  if(best.delta>.005)changes.push('坡高最大改动 '+best.delta.toFixed(2)+' m');
  const colors=[...new Set(best.strips.map(z=>pens[z.kind].label))];
  if(colors.length)changes.push('补画'+colors.join('、')+'段');
  if(!pass)changes.push('仍未跑完');
  return changes.join(' · ')||'微调坡度';
}

// Deterministic (2 + 6) evolutionary search. Children of two leading designs
// compete with the parents; failed children never displace a working route.
// Yield between candidates so closing the notebook cancels even offline.
export async function optimize(nodes,cfg,{goal='pass',onProgress,signal}={}){
  const check=()=>{if(signal?.aborted)throw new DOMException('已取消试算','AbortError');};
  check();
  if(!Array.isArray(nodes)||nodes.length<2)throw new RangeError('请先画一段轨道');
  if(!['pass','cost','comfort','thrill'].includes(goal))throw new RangeError('请选择试算目标');
  const settings={...standard,...cfg},base=evaluate(nodes,settings);
  const total=base.road.length>400?12:base.road.length>200?18:30;
  let pool=[rate(base,base,goal)],done=0;
  const before=base.stats;
  const report=()=>onProgress?.({done,total,before,after:pool[0].stats});
  report();
  for(let g=0;done<total;g++){
    const parents=pool;
    for(let j=0;j<6;j++){
      check();
      await new Promise(resolve=>setTimeout(resolve,0));
      check();
      const parent=j>=4&&parents.length>1?parents[1]:parents[0];
      const child=mutate(parent,nodes,goal,(j+2*g)%8,g);
      if(child){
        const candidate=rate(evaluate(child,settings),base,goal);
        pool=[...pool,candidate].sort((a,b)=>b.score-a.score).slice(0,2);
      }
      done++;report();
    }
  }
  check();
  const best=pool[0],changed=best!==base;
  return {nodes:best.nodes,before,after:best.stats,done,total,changed,note:describe(best,changed)};
}
