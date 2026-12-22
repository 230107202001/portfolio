import {buildRails} from '../src/track.js';
import {makeCourse,forecast,standard,example,challenge,valley} from './physics.js';
import {labels} from './monitor.js';
import {machines,attachMachine,sampleMachine} from './devices.js';
import {dressCourse} from './labScene.js';
import {optimize} from './optimizer.js';
import {pencil} from './pencils.js';
import {carry,paintBand,pens,folded,shelfRide,incidentRide} from './lineTools.js';
import {invalidTerrain} from './paperSpace.js';

const $=id=>document.getElementById(id),all=sel=>Array.from(document.querySelectorAll(sel));
const mark=(b,active)=>b.setAttribute('aria-pressed',String(active));
const {min,max,abs}=Math;
const names={color:'动力彩铅盒',mechanical:'机械零件盒',outside:'越出画纸',paper:'折一折画纸',search:'智能试算',failure:'事故实验'};
const instructions={
  color:'点一下涂一小段，也可以顺着轨道拖动',
  mechanical:'转动画板看接头，选好后装上轨道',
  outside:'沿着书脊与线轴，把轨道画出纸面',
  paper:'移动折痕或改变折角，预看轨道的起伏',
  search:'选择目标，试算后可预览新轨道',
  failure:'选好样轨，上车试跑，事后可慢放'
};
const icons={
  launch:'M1 12h3l2-7 4 14 4-14 3 7h6m-4-4 4 4-4 4',
  lift:'M3 21V3h18v18M1 21h22M5 15h14v3H5zm7-3V5m-3 3 3-3 3 3',
  drop:'M3 21V3h18v18M1 21h22M5 5h14v3H5zm7 5v8m-3-3 3 3 3-3',
  turn:'M2 13a10 6 0 1 1 4 4M2 8v5h5M8 14l8-5M8 17l8-5',
  switch:'M2 20h4Q11 20 12 13T21 3M2 17h4Q10 17 10 12T1 3M14 14q3-7 8-7M9 9Q7 3 3 1',
  tilt:'M1 6l22 9M1 3l22 9M12 11l5 9H7z',
  jump:'M1 16l6-3m10 0 6 3M1 19l6-3m10 0 6 3M7 9l2-1m2-1h2m2 1 2 1'
};
const cases=[
  ['stalled','失速回滑',()=>challenge,10,'双峰之间动能不足。试着在第二个坡前涂加速段。'],
  ['high','谷底脱轨',()=>valley,10,'急弯谷的正向载荷过大。提前制动，或把谷底垫高。'],
  ['side','弯道脱轨',()=>example,10.5,'侧向载荷超过轮组极限。急弯处可以试试紫色磁吸笔。'],
  ['collision','交叉撞轨',()=>incidentRide('collision'),10,'同一高度的两股轨道交叉。换一个角度，抬起其中一段。'],
  ['gap','飞跃落空',()=>sampleMachine('jump'),7,'限速只有 7 m/s，达不到起跳要求。将限速调回 10 m/s 再试。'],
  ['overshoot','冲出车站',()=>incidentRide('overshoot'),13,'列车进站速度过高。在终点前补一段蓝色制动带。']
];
const edges={east:['x',1],west:['x',-1],north:['z',-1],south:['z',1]};
export function notebook({view,scene,renderer,monitor,line,mode,refresh,stats,hint,commit,prepare}){
  const root=$('draft'),book=$('labBook'),apply=$('lApply'),note=$('lNote'),ride=$('eRide');
  let page,pen='boost',machine='lift',mount='sample',mirror=false,goal='pass',edge='east';
  let prior,bookmark,preview,job,request,keepView=false;
  function status(message='',warn=false){
    note.dataset.risk=String(warn);note.textContent=message;
  }
  function release(){
    if(!preview)return;
    const {rails,decor}=preview;
    preview=null;
    decor.dispose();scene.remove(rails);
    for(const o of rails.children){o.dispose?.();o.geometry.dispose();o.material.dispose();}
    view.surface(line());renderer.shadowMap.needsUpdate=true;
    root.classList.remove('previewing');
    ride.firstChild.data='上车试跑 ';
    stats();apply.hidden=true;refresh();
  }
  function propose(nodes,title,reason='',settings,inspect=false,build=false){
    release();
    const why=nodes?invalidTerrain(nodes):'缺少轨道';
    if(why){status(why,true);return;}
    const road=makeCourse(nodes),end=forecast(road,settings||monitor.cfg).end;
    const rails=buildRails(scene,road.curve),decor=dressCourse(scene,road);
    preview={nodes,road,rails,decor,settings,build,end};
    view.surface(nodes);
    if(inspect)view.inspect(nodes,'mix',book.getBoundingClientRect().right);
    const pass=end.outcome==='complete';
    if(page==='paper')reason='峰值 '+monitor.preview.peakG.toFixed(2)+' → '+end.peakG.toFixed(2)+' g · '+(end.peakSpeed*3.6).toFixed(1)+' km/h';
    status([reason,'预览 '+road.length.toFixed(1)+' m · '+labels[end.outcome]+
      (pass?' · '+end.t.toFixed(1)+' 秒':' · '+end.s.toFixed(1)+' m')].filter(Boolean).join('\n'),!pass);
    apply.textContent=title;apply.hidden=false;
    root.classList.add('previewing');
    ride.disabled=false;ride.firstChild.data='采用并试跑 ';
    $('eMeter').disabled=true;$('eLength').textContent=road.length.toFixed(1)+' m';
    $('eForecast').textContent='预览 · '+labels[end.outcome];$('eForecast').dataset.risk=String(!pass);
    renderer.shadowMap.needsUpdate=true;refresh();
  }
  function cancel(){
    job?.abort();job=null;cancelAnimationFrame(request);request=null;
    $('lRun').textContent='开始试算';
  }
  function close(){
    if(!page)return;
    page=null;cancel();release();book.hidden=true;root.classList.remove('labOpen');
    view.reserve(0);view.surface(line());
    if(!keepView)view.restore(bookmark);
    else view.preset('Home');
    keepView=false;
    activeTool(false);
    hint();refresh();
  }
  function accept(){
    if(request){cancelAnimationFrame(request);request=null;sheetPreview();}
    if(!preview)return false;
    const {nodes,settings,build}=preview;
    const mode=page,focus=mode==='mechanical'&&mount==='sample';
    keepView=mode==='outside'||mode==='failure'||mode==='paper'||focus;
    close();
    commit(nodes,build,settings);
    if(focus){view.inspect(nodes,'mix',0);refresh();}
    hint(mode==='failure'?'已装好样轨，点「上车试跑」观察事故':
      mode==='outside'?'选「接着画」或「另画一条」，向木桌延伸':
      mode==='search'?'已采用方案，可撤销回到原稿':'已装好，试跑看看');
    return true;
  }
  $('lClose').onclick=close;apply.onclick=accept;
  // Paint the actual arc-length interval between two picked control points.
  function band(i,j){
    const road=monitor.road,a=road.curve.nodeU(i),b=road.curve.nodeU(j),l=road.length;
    const radius=(abs(a-b)*l<.55?2.1:.22)/l;
    return {from:max(0,min(a,b)-radius),to:min(1,max(a,b)+radius)};
  }
  function color(){
    all('[data-pen]').forEach(b=>mark(b,b.dataset.pen===pen));
    $('lPaintTip').textContent=pens[pen].tip;
    const zones=line()?.zones||[];
    $('lCoverage').textContent=zones.length?'已涂 '+zones.length+' 段 · '+
      (monitor.road.length*zones.reduce((a,z)=>a+z.to-z.from,0)).toFixed(1)+' m':'在轨道上点一下，或沿轨涂色。';
    $('lClear').disabled=!zones.length;
    status();refresh();
  }
  for(const [kind,{color:ink,label}] of Object.entries(pens)){
    if(kind==='erase')continue;
    const b=document.createElement('button'),c=document.createElement('canvas');
    b.append(c);b.dataset.pen=kind;b.setAttribute('aria-label',label+'笔');
    b.title=label+' · '+pens[kind].tip;
    pencil(c,ink,label);$('lColors').append(b);
  }
  all('[data-pen]').forEach(b=>b.onclick=()=>{pen=b.dataset.pen;color();});
  $('lClear').onclick=()=>commit(paintBand(line(),'erase',0,1));
  function paintStroke(i,j){
    const {from,to}=band(i,j);
    const road=monitor.road;
    let painted=paintBand(line(),pen,from,to);
    // Never leave a hidden drive strip across an absent or moving deck.
    for(const m of road.machines){
      if(m.mobile)painted=paintBand(painted,'erase',m.gate/road.length,m.lip/road.length);
      if(m.kind==='jump')painted=paintBand(painted,'erase',m.pivot/road.length,m.release/road.length);
    }
    if(JSON.stringify(painted.zones)===JSON.stringify(line().zones||[]))return hint('这段笔迹没有变化');
    commit(painted);
    hint((pen==='erase'?'擦除':pens[pen].label)+' '+((to-from)*monitor.road.length).toFixed(1)+' 米 · 已重算受力');
  }
  function selectMachine(){
    const spec=machines.find(m=>m.kind===machine);
    if(!line())mount='sample';
    all('[data-machine]').forEach(b=>mark(b,b.dataset.machine===machine));
    all('[data-mount]').forEach(b=>{b.disabled=b.dataset.mount==='end'&&!line();mark(b,b.dataset.mount===mount);});
    $('lMirror').hidden=!spec.mirror;mark($('lMirror'),mirror);
    $('lPartTip').textContent=spec.tip;
    const opts={mirror:mirror&&spec.mirror},demo=mount==='sample';
    const selection=demo?{nodes:sampleMachine(machine,opts)}:attachMachine(line(),machine,opts);
    if(!demo&&line().fold)selection.error='先把画纸展平，再接机械件';
    if(selection.error){release();status(selection.error,true);return;}
    const nodes=demo?selection.nodes:carry(line(),selection.nodes);
    propose(nodes,demo?'换成单件样轨':'接到终点',demo?'替换原轨 · 可撤销':'保留原轨并延长',undefined,demo,true);
    if(!demo&&preview){
      view.inspect(nodes.slice(max(0,line().length-16)),'mix',book.getBoundingClientRect().right);
      refresh();
    }
  }
  for(const {kind,name} of machines){
    const b=document.createElement('button');
    b.dataset.machine=kind;
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[kind]+'"/></svg>'+name;
    b.onclick=()=>{machine=kind;selectMachine();};
    $('lParts').append(b);
  }
  all('[data-mount]').forEach(b=>b.onclick=()=>{mount=b.dataset.mount;selectMachine();});
  $('lMirror').onclick=()=>{mirror=!mirror;selectMachine();};
  for(const [id,name,make,limit,tip] of cases){
    const b=document.createElement('button');b.dataset.accident=id;b.textContent=name;
    b.onclick=()=>{
      all('[data-accident]').forEach(k=>mark(k,k===b));
      $('lCaseTip').textContent=tip;
      propose(make(),'换成事故样轨','示例限速 '+limit+' m/s · 可撤销',{...standard,limit,assist:true},true);
    };
    $('lCases').append(b);
  }
  function sheetPreview(){
    const [axis,sign]=edges[edge],f={axis,sign,angle:+$('lAngle').value,at:+$('lCrease').value};
    const change=folded(line(),f);
    if(change.error){release();status(change.error,true);return;}
    propose(change.nodes,f.angle?'按折痕抬起':'展平这张纸');
  }
  function crease(){
    $('lCrease').nextElementSibling.value=$('lCrease').value+' m';
    $('lAngle').nextElementSibling.value=$('lAngle').value+'°';
    cancelAnimationFrame(request);request=requestAnimationFrame(()=>{request=null;sheetPreview();});
  }
  function setEdge(name,at){
    edge=name;
    const [axis,sign]=edges[name],h=axis==='x'?15:11,c=axis==='x'?0:-2;
    all('[data-edge]').forEach(b=>mark(b,b.dataset.edge===name));
    Object.assign($('lCrease'),{min:c-h,max:c+h,value:at??c+sign*3});
    crease();
  }
  all('[data-edge]').forEach(b=>b.onclick=()=>setEdge(b.dataset.edge));
  $('lCrease').oninput=$('lAngle').oninput=crease;
  $('lFlat').onclick=()=>{$('lAngle').value=0;crease();};
  $('lShelf').onclick=()=>propose(shelfRide(),'换成书脊快线','跨过书堆与线轴 · 可撤销',undefined,false,true);
  $('lWide').onclick=()=>{
    if(!line())return;
    if(line().fold)return status('先展平画纸，再把木桌铺开。',true);
    if(line().outside&&line().some(([x,,z])=>abs(x)>22||z< -18||z>14))return status('还有轨道在纸外。先在纸上另画一条，或撤销越界操作。',true);
    const nodes=Object.assign([],line(),{outside:!line().outside});
    release();keepView=true;close();commit(nodes);
    view.preset(nodes.outside?'Top':'Home');refresh();
    hint(nodes.outside?'木桌已铺开，选「接着画」或「另画一条」':'已回到方格纸');
  };
  function selectGoal(name){
    goal=name;cancel();release();status();
    all('[data-goal]').forEach(b=>mark(b,b.dataset.goal===goal));
    $('lCompare').hidden=true;
  }
  all('[data-goal]').forEach(b=>b.onclick=()=>selectGoal(b.dataset.goal));
  function progress({done,total,before,after}){
    $('lCompare').hidden=false;
    $('lProgress').style.setProperty('--fill',100*done/total+'%');
    const rows=[['outcome','预判'],['progress','到达'],['peakG','正向峰值'],['sideG','侧向峰值'],['reserve','通关余量'],
      ['thrill','刺激'],['comfort','平稳'],['cost','用料估值']];
    const val=(k,v)=>k==='outcome'?labels[v]:k==='progress'?Math.floor(100*v+.00001)+'%':k.endsWith('G')?v.toFixed(2)+' g':v.toFixed(1);
    $('lTable').innerHTML=rows.map(([k,n])=>'<tr class="'+(k===(goal==='pass'?'reserve':goal)?'focus':'')+'"><td>'+n+'</td><td>'+
      val(k,before[k])+'</td><td>'+val(k,after[k])+'</td></tr>').join('');
    $('lRun').textContent='停止试算　'+done+' / '+total;
  }
  $('lRun').onclick=async()=>{
    if(job){cancel();status('已停止，保留原稿');return;}
    release();status();
    const task=job=new AbortController();
    try{
      const best=await optimize(line(),monitor.cfg,{goal,onProgress:progress,signal:task.signal});
      if(task!==job)return;
      if(best.changed)propose(best.nodes,'采用试算方案',best.note);
      else status(best.note);
      if(book.scrollHeight>book.clientHeight)book.scrollTop=book.scrollHeight;
    }catch(e){
      if(e.name!=='AbortError'){console.error(e);status('无法完成试算，原稿已保留。',true);}
    }finally{
      if(task===job){job=null;$('lRun').textContent='重新试算';}
    }
  };
  function activeTool(on){
    for(const b of all('[data-edit]'))mark(b,!on&&b.dataset.edit===mode());
  }
  function open(name){
    if(!prepare())return;
    if(!line()&&!['failure','mechanical','outside'].includes(name))return hint('先在纸上画一条轨道',true);
    page=name;prior=line();bookmark=view.save();activeTool(true);
    book.hidden=false;root.classList.add('labOpen');
    $('lTitle').textContent=names[name];status();apply.hidden=true;
    all('[data-page]').forEach(p=>p.hidden=p.dataset.page!==page);
    view.reserve(book.offsetWidth+22);
    view.preset(name==='paper'?'Side':'Home');
    if(name==='color')color();
    if(name==='mechanical')selectMachine();
    if(name==='failure')$('lCases').firstElementChild.click();
    if(name==='search')selectGoal(goal);
    if(name==='paper'){
      view.orbit(-.35,.49);
      const f=line().fold;
      $('lAngle').value=f?.angle??24;
      setEdge(f?Object.keys(edges).find(k=>edges[k][0]===f.axis&&edges[k][1]===f.sign):'east',f?.at);
    }
    if(name==='outside'){
      $('lWide').disabled=!line();
      $('lWide').textContent=line()?.outside?'收起木桌':'铺开木桌 · 保留原轨';
      if(!line()?.outside)$('lShelf').click();
    }
    book.scrollTop=0;hint();refresh();
  }
  all('[data-lab]').forEach(b=>b.onclick=()=>open(b.dataset.lab));
  return {close,accept,paintStroke,band,
    sync(){
      mark(document.querySelector('[data-lab=outside]'),!!line()?.outside);
      if(!page)return;
      if(page==='color'&&line()){prior=line();color();}
      else if(prior!==line())close();
    },
    get original(){return prior;},get pen(){return pen;},get page(){return page;},get preview(){return preview;},
    get instruction(){return instructions[page];},
    get status(){return {page,pen,calculating:!!job,preview:preview?.road.length};}};
}
