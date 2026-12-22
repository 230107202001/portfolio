import {G,PITCH,standard,limits,makeCourse,createRun,forecast,example,challenge,valley} from './physics.js';
import {project} from './spatial.js';
import {drawPlate} from './forceplate.js';
const $=id=>document.getElementById(id);
const {abs,min,max,round,PI}=Math;
const fmt=(n,d=1)=>n.toFixed(d).replace(/^-0\.0+$/,s=>s.slice(1));
const signed=(n,d=1)=>(n>0&&+n.toFixed(d)>0?'+':'')+fmt(n,d);
const kn=x=>signed(x/1000,2)+' kN';
const set=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
export const labels={collision:'交叉撞轨',gap:'断轨坠落',overshoot:'冲出车站',complete:'完成全程',stalled:'爬坡失速',braked:'制动停车',high:'正向过载',low:'负向过载',side:'侧向过载',timeout:'运行超时'};
const courses={classic:example,twin:challenge,drop:valley};
const marker={collision:'交叉轨道净空不足，抬高一侧或绕开交点。',gap:'起跳速度不足，调高限速并检查弹射段。',overshoot:'进站超过 10.5 m/s，在终点前涂制动带或调低限速。',high:'谷底过急，试着放缓坡度或降低限速。',low:'坡顶太尖，降低牵引速度或画缓坡。',side:'弯道过快，降低限速后再出发。',stalled:'动能不足，抬高首坡或降低后面的坡。',braked:'制动耗尽了动能，试着提前松开刹车。',timeout:'90 秒内没有到达终点。'};
function diagnosis(end){
  return (end.car?'第 '+end.car+' 节 · ':'')+(marker[end.outcome]||'');
}
function loadValue(value,cap){
  // Keep a small overshoot visible even if it would round down to the limit.
  let label=fmt(value,2);
  if(value/cap>1&&Number(label)===cap){
    label=fmt(value,3);
    if(Number(label)===cap)label=(cap>0?'>':'<')+fmt(cap,2);
  }
  return label+' / '+fmt(cap,1)+' g';
}
function markPaper(stroke,run){
  const el=$('hazard');
  if(!stroke||run.future.end.outcome==='complete'){el.hidden=true;return;}
  const {road,future:{end}}=run;
  const pos=road.at(end.s-max(0,end.car-1)*PITCH);
  const [x,y]=project(pos);
  el.style.left=x+'px';el.style.top=y+'px';
  el.querySelector('span').textContent=fmt(end.s)+' m　'+labels[end.outcome];
}
function graph(run,live){
  const canvas=$('chart'),w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<=0||h<=0)return;
  if(canvas.width!==w*2||canvas.height!==h*2){canvas.width=w*2;canvas.height=h*2;}
  const c=canvas.getContext('2d'),{road,p,f,trail,future}=run;
  const maxY=road.nodes?.fold||road.nodes?.outside?20:16;
  const width=w-37,height=h-25,X=s=>23+width*s/road.length,Y=n=>8+height*(1-n/maxY);
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,w,h);
  c.lineCap='round';c.lineJoin='round';c.font='10px Menlo,monospace';c.fillStyle='#6a6255';c.textAlign='right';
  function line(points,color,thick,dash=[]){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
    c.lineWidth=thick;c.strokeStyle=color;c.setLineDash(dash);c.stroke();c.setLineDash([]);
  }
  const guide='#d6cdbd';
  for(const z of road.nodes?.zones||[]){
    c.fillStyle=({boost:'#16845125',brake:'#2469b72d',spring:'#d77a142d',magnet:'#864d9c2c'})[z.kind];
    c.fillRect(X(z.from*road.length),8,width*(z.to-z.from),height);
  }
  for(let i=0;i<=maxY;i+=maxY/2){
    line([[X(0),Y(i)],[X(road.length),Y(i)]],guide,.9);
    c.fillText(i,16,Y(i)+3);
  }
  c.textAlign='center';
  for(const d of [0,road.length*.25,road.length*.5,road.length*.75,road.length]){
    line([[X(d),Y(0)],[X(d),Y(maxY)]],guide,.8,[2,3]);
    c.fillText(round(d)+(d===road.length?'m':''),X(d),h-3);
  }
  const alt=road.profile.map(a=>[X(a.s),Y(a.y)]);
  line(alt,'#204e65',1.65);c.lineTo(X(road.length),Y(0));c.lineTo(X(0),Y(0));c.closePath();c.fillStyle='#28597a13';c.fill();
  const velocity=a=>[X(a.s),Y(a.v)];
  line(future.line.map(velocity),'#c34a20',1.7,[4,3]);
  if(live)line(trail.map(velocity),'#c34a20',2.35);
  if(future.end.outcome!=='complete'){
    const x=X(future.end.s),y=Y(future.end.v);
    line([[x,Y(0)],[x,Y(maxY)]],'#9d2920',1,[3,2]);
    line([[x-3,y-3],[x+3,y+3]],'#a22f1a',2);
    line([[x+3,y-3],[x-3,y+3]],'#a22f1a',2);
  }
  if(live){
    line([[X(p.s),Y(0)],[X(p.s),Y(maxY)]],'#37342a',1.25);
    for(const [v,col] of [[p.v,'#ce441b'],[f.height,'#1f4e65']]){
      c.beginPath();c.arc(X(p.s),Y(v),3.35,0,PI*2);c.fillStyle=col;c.fill();c.lineWidth=1;c.strokeStyle='#fff4df';c.stroke();
    }
  }
}
function bars(id,list){
  return list.map(name=>{
    const row=document.createElement('div');row.innerHTML='<span>'+name+'</span><em><i></i></em><b></b>';$(id).append(row);
    const bar=row.querySelector('i'),text=row.querySelector('b');
    return (n,label,center=false)=>{
      const w=min(1,abs(n))*(center?50:100);
      bar.style.left=(center?(n>=0?50:50-w):0)+'%';bar.style.width=w+'%';
      bar.className=center?(n<0?'warn':''):abs(n)>1?'over':abs(n)>.86?'warn':'';
      if(text.textContent!==label)text.textContent=label;
    };
  });
}
export function makeMonitor({resize,choose,launch}){
  const parameters={...standard,assist:true};
  const F=bars('forces',['重力分量','链条牵引','滚阻与风阻','制动']);
  const gauges=bars('gages',['正向','负向','侧向']);
  let course,stroke,preview,running,show=false,deskOpen=false,last=0,rail=true,trialTimer;
  const view=()=>running||preview;
  const visible=()=>show&&rail;
  function display(force=false){
    if(!visible()||!view())return;
    const stamp=performance.now();
    const {p,f,future,road,cfg,braking}=view();
    const done=p.outcome!=='running',live=!!running;
    if(!force&&!done&&stamp-last<65)return;
    last=stamp;
    const end=future.end,pass=end.outcome==='complete';
    set('feed',!live?'全程预演':done?'试车结束':$('hold').textContent==='继续'?'已暂停':'实时计算');
    set('verdict',done?labels[p.outcome]:pass?'预计能跑完':'预计'+labels[end.outcome]);
    $('conclusion').dataset.risk=String(!pass);
    set('distance',live?fmt(p.s)+' / '+fmt(road.length)+' m':fmt(road.length)+' m');
    set('reason',pass?(done?'已到达终点，用时 '+fmt(p.t,2)+' 秒。':'预计 '+fmt(end.t,2)+' 秒到终点，峰值速度 '+fmt(end.peakSpeed)+' m/s。'):(braking&&!done&&end.outcome==='braked'?'持续刹车将停在 '+fmt(end.s)+' m，可松开空格。':fmt(end.s)+' m · '+diagnosis(end)));
    set('legendText',done?'实线为实测速度':live?'实线已行 · 虚线预测':'虚线为预计速度');
    set('elapsed',live?fmt(p.t,1)+' s':'脱钩 '+fmt(road.release)+' m');
    graph(view(),live);
    if(live){
      set('velocity',fmt(p.v));set('elev',fmt(f.height));set('incline',signed(f.angle*180/PI));
      set('phase',done?'试车定格':f.phase);
      $('forces').children[1].firstElementChild.textContent=f.assist?'动力轨牵引':'链条牵引';
      const forces=[f.gravity,f.chain,-f.rolling-f.air,-f.stopping];
      forces.forEach((a,i)=>F[i](a/max(9300,cfg.mass*G),kn(a),true));
      set('net',kn(f.total));set('acceleration',signed(f.accel,2)+' m/s²');
      set('normal','法向 '+kn(f.normalG*G*cfg.mass/3));
      drawPlate($('plate'),f);
    }
    set('loadTitle',!live?'预计峰值':done?'实测峰值':'此刻载荷');
    set('watch',live&&!done&&f.magnet?'磁吸夹轨生效':live&&!done?'第 '+(f.worst+1)+' 节最接近限值':'三节取极值 / 游戏限值');
    const reading=live&&!done?[f.high,f.low,f.sideG]:[end.peakG,end.lowG,end.sideG];
    const values=[max(0,reading[0]),min(0,reading[1]),reading[2]];
    const active=live&&!done;
    const bottom=active?(f.magnet&(1<<f.normal.indexOf(f.low))?-3:limits.bottom):(end.lowCap??limits.bottom);
    const side=active?(f.magnet&(1<<f.side.findIndex(v=>abs(v)===f.sideG))?3.7:limits.side):(end.sideCap??limits.side);
    [limits.top,bottom,side].forEach((cap,i)=>gauges[i](values[i]/cap,loadValue(values[i],cap)));
    set('conditions',cfg.mass+' kg　μ '+fmt(cfg.roll,3)+'　限 '+fmt(cfg.limit,1)+' m/s');
  }
  function layout(open){
    show=!!open;
    const live=!!running;
    $('record').hidden=!visible();$('controls').hidden=live;$('live').hidden=!live;
    $('prediction').hidden=live||!rail||!stroke;
    $('hazard').hidden=live||!rail||!stroke||preview.future.end.outcome==='complete';
    $('prediction').setAttribute('aria-expanded',String(visible()));
    $('prediction').querySelector('small').textContent=deskOpen?'收起记录 ↙':'查看受力 ↗';
    $('unfold').hidden=!live||visible();
    document.body.classList.toggle('open',visible());
    document.body.classList.toggle('journey',live);
    resize();display(true);
  }
  function toggle(){
    if(!rail||!stroke)return;
    if(!running)deskOpen=!show;
    layout(!show);
  }
  // Offer a change only after a complete simulated lap at that setting.
  // Delay the optional search until the user stops dragging the slider.
  function findTrial(){
    const issue=preview.future.end.outcome;
    const directions=issue==='gap'?[['limit',1]]:issue==='stalled'?[['limit',1],['chain',1]]:
      issue==='low'?[['chain',-1],['limit',-1]]:[['limit',-1],['chain',-1]];
    for(let i=1;i<=5;i++)for(const [id,sign] of directions){
      const input=$(id),value=parameters[id]+i*sign*Number(input.step);
      if(value<Number(input.min)||value>Number(input.max))continue;
      const {end}=forecast(course,{...parameters,[id]:value});
      if(end.outcome!=='complete')continue;
      set('trial','预计可跑完 · 将'+(id==='chain'?'牵引速度':'限速')+'调至 '+fmt(value)+' m/s ↗');
      $('trial').hidden=false;
      $('trial').onclick=()=>{parameters[id]=value;sync();};
      return;
    }
  }
  function plan(){
    clearTimeout(trialTimer);$('trial').hidden=true;
    preview=course?createRun(course,{...parameters}):null;
    markPaper(stroke,preview);
    if(!preview)return;
    $('hazard').hidden=!rail||preview.future.end.outcome==='complete';
    const end=preview.future.end,pass=end.outcome==='complete';
    if(!pass)trialTimer=setTimeout(findTrial,170);
    $('assistBox').hidden=!course.curve.hasParts;
    $('prediction').dataset.risk=String(!pass);
    set('estimate',pass?'可跑完全程':labels[end.outcome]);
    for(const [id,shape] of Object.entries(courses))$(id).setAttribute('aria-pressed',String(stroke===shape));
    display(true);
  }
  function edit(line,mode){
    const changed=stroke!==line;
    rail=mode==='rail';
    if(changed){stroke=line;course=line?makeCourse(line):null;plan();}
    layout(rail&&stroke&&deskOpen);
  }
  function start(){
    running=createRun(course,{...parameters});layout(true);
    $('record').scrollTop=0;
    return running;
  }
  function leave(){
    running=null;layout(rail&&stroke&&deskOpen);
  }
  function sync(){
    for(const [id,unit] of Object.entries({mass:' kg',roll:'',chain:' m/s',limit:' m/s'})){
      $(id).value=parameters[id];
      $(id).nextElementSibling.value=fmt(parameters[id],id==='mass'?0:id==='roll'?3:1)+unit;
    }
    plan();
  }
  for(const id of Object.keys(standard))$(id).oninput=()=>{parameters[id]=Number($(id).value);sync();};
  for(const [id,shape] of Object.entries(courses))$(id).onclick=()=>choose(shape);
  $('assist').onchange=()=>{parameters.assist=$('assist').checked;sync();};
  $('factory').onclick=()=>{Object.assign(parameters,standard);parameters.assist=$('assist').checked=true;sync();};
  $('launch').onclick=launch;
  $('prediction').onclick=$('fold').onclick=$('unfold').onclick=toggle;
  $('doneHelp').onclick=()=>$('physicsHelp').close();
  $('explain').onclick=()=>{
    if(running&&running.p.outcome==='running'&&$('hold').textContent==='暂停')$('hold').click();
    $('physicsHelp').showModal();
  };
  sync();addEventListener('resize',()=>display(true));
  return {edit,start,display,leave,toggle,
    get cfg(){return {...parameters};},
    configure(cfg){Object.assign(parameters,cfg);$('assist').checked=parameters.assist;sync();},
    get road(){return course;},get preview(){return preview?.future.end;},
    finish(){
      const {p}=running,pass=p.outcome==='complete';
      display(true);
      $('endNote').dataset.risk=String(!pass);
      $('endNote').querySelector('h2').textContent=pass?'全程通过':labels[p.outcome];
      $('endNote').querySelector('p').textContent=pass?
       '用时 '+fmt(p.t,2)+' 秒 · 全程 '+fmt(p.s)+' 米 · 最高 '+fmt(p.peakG,2)+' g':
       '第 '+fmt(p.s)+' 米 · '+diagnosis(p);
      $('endNote').hidden=false;
    }
  };
}
