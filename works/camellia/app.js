import { createAtelier } from './atelier.js';
import { createHandInput } from './hand.js';
import { createSkeleton } from './skeleton.js';
import { saveFlowerPrint } from './print.js';
import { species } from './species.js';

const $ = id => document.getElementById(id);
const canvas=$('canvas'), stage=$('stage'), cursor=$('cursor'), cameraButton=$('camera-btn'), demoButton=$('demo-btn');
const skeleton=createSkeleton($('hand-skeleton'),$('preview-skeleton'),$('hand-video'));
const paths={
  petal:'<path d="M6 18c-3-6-2-12 2-13 2-1 4 0 5 1 4-2 7-1 7 3 0 4-5 9-11 10m-4 2 9-11"/>',
  grains:'<path d="M3 17c5 2 5-4 9-4s4 3 9-3M4 13c4 1 5-4 9-4"/><circle cx="17" cy="5" r=".8"/><circle cx="20.5" cy="7" r=".5"/>',
  download:'<path d="M12 3v11m-4-4 4 4 4-4M4 15v5h16v-5"/>',
  book:'<path d="M3 5c4-1 6-.5 9 1 3-1.5 5-2 9-1v14c-4-1-6-.5-9 1-3-1.5-5-2-9-1zM12 6v14"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-9v.2"/>',
  camera:'<rect x="2.5" y="6.5" width="13" height="11" rx="2"/><path d="m15.5 10 5-3v10l-5-3"/>',
  play:'<path d="m8 5 10 7-10 7z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14m-7-7v14"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.7" transform="rotate(-31 12 12)"/><circle cx="12" cy="12" r="2.2"/>',
  home:'<path d="M4.3 10.8A7.8 7.8 0 1 1 6.4 18M4 5.5v5.8h5.8"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
function buttonLabel(button,icon,label='') {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.innerHTML=paths[icon];
  button.replaceChildren(svg);
  if(label) button.append(document.createTextNode(label));
}
document.querySelectorAll('button[data-icon]').forEach(b=>buttonLabel(b,b.dataset.icon,b.textContent.trim()));

function paperGrain() {
  const tile=document.createElement('canvas');tile.width=tile.height=280;
  const ctx=tile.getContext('2d'), pixels=ctx.createImageData(280,280);
  let seed=871921;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<pixels.data.length;i+=4) {
    const grain=random();
    pixels.data[i]=98;pixels.data[i+1]=84;pixels.data[i+2]=60;
    pixels.data[i+3]=Math.floor(grain*grain*38);
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<280;i++) {
    const x=random()*280,y=random()*280;
    ctx.strokeStyle='rgba(113,95,67,'+(random()*.08+.025)+')';ctx.lineWidth=random()*.55+.32;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-.8,x+4+random()*4,y+random()*2-1);ctx.stroke();
  }
  stage.style.setProperty('--grain','url('+tile.toDataURL()+')');
  return tile;
}
const paperTile=paperGrain();

let art, specimen, cameraState='off', cameraMessage='', demoRunning=false, pointerId=null;
let tool='harvest', overDish=false, count=0, notice='', noticeTimer;
const dish=$('dish-caption'), dishLabel=$('dish-label');
const defaultDemo=()=>tool==='harvest'?'演示摘瓣':'演示拈色';
const keyFor=id=>'nianhua.dish.v1.'+id;
let prevPinch=false,armed=false,lostTimer=null,lastPoint=null,hoverFrame=0,openSince=0;
const thumbs=new Map();
const isCameraOn=()=>!['off','error'].includes(cameraState);
const modalOpen=()=>Boolean(document.querySelector('dialog[open]'));
function setNotice(message) {
  clearTimeout(noticeTimer);
  notice=message;
  if(message)noticeTimer=setTimeout(()=>{notice='';status();},3900);
  status();
}
function status() {
  const block=$('mode-status');
  let text=notice;
  if(cameraState==='error' || cameraState==='loading') text=cameraMessage;
  else if(demoRunning) text=tool==='harvest'?'演示中 · 摘下一瓣，移进花盘后松手':'演示中 · 牵出'+specimen.pigment+'，再松手回色';
  else if(art?.owner==='hand' && ['no-hand','uncertain','wrong-hand'].includes(cameraState))text='左手跟踪中断 · 请将手移回镜头';
  else if(art?.mode==='pick') text=overDish?'可以松开 · 花瓣会落在这里':'已摘起 · 移到青瓷花盘上方';
  else if(art?.mode==='pull') text='正在牵色 · 松开后朱砂会回到花瓣';
  else if(!text && cameraState==='active')text='绿线已跟踪左手 · 对准花瓣，合拢拇指和食指';
  else if(!text && cameraState!=='off')text=cameraMessage;
  block.hidden=!text;
  if(block.textContent!==text)block.textContent=text;
}
function displayDish() {
  dish.hidden=tool!=='harvest';
  dish.dataset.accept=overDish?'yes':'no';
  dishLabel.dataset.count=String(count);
  dishLabel.textContent=overDish?'在此松开':('青瓷花盘 · '+count+' 瓣');
  $('return-all').hidden=!count || Boolean(overDish) || art?.mode==='pick';
  cursor.classList.toggle('on-dish',overDish);
}
function updateTool() {
  const picking=tool==='harvest', camera=isCameraOn();
  $('mode-harvest').setAttribute('aria-pressed',String(picking));
  $('mode-pigment').setAttribute('aria-pressed',String(!picking));
  stage.dataset.tool=tool;
  $('invitation').replaceChildren(document.createTextNode(picking?'拈一片山茶，':'拈住一片花瓣，'),
    document.createElement('br'),document.createTextNode(picking?'收进青瓷盘里。':'让朱砂随指尖流动。'));
  $('mode-caption').textContent=camera?'左手手势':'鼠标 / 触控';
  $('hint-grab').textContent=(camera?'捏住花瓣':'拖动花瓣')+(picking?'摘取':'牵色');
  $('hint-orbit').textContent=camera?'捏住留白转动':'拖动留白转动';
  $('hint-release').textContent=picking?'盘内松开收下':'松开回色';
  buttonLabel(demoButton,demoRunning?'stop':'play',demoRunning?'停止演示':defaultDemo());
  displayDish();status();
}
function harvestEvent(event) {
  count=event.count;overDish=event.overDish;
  if(event.kind==='placed' || event.kind==='reset') {
    let saved=true;
    try {localStorage.setItem(keyFor(specimen.id),JSON.stringify(art.arrangement));} catch {saved=false;}
    const message=event.kind==='reset'?'花瓣已送回原来的花托':
      event.fromDish?'已在盘中重新摆好':'花盘已收下 '+count+' 瓣，可以继续摘取';
    setNotice(saved?message:message+' · 此浏览器未能保存花盘');
  } else if(event.kind==='returned' && !event.cancelled) {
    setNotice(event.fromDish?'花瓣已回到盘中原位':'在盘外松开，花瓣已回到花枝');
  } else if(event.kind==='grabbed') setNotice('');
  displayDish();
}
function interaction(type,detail) {
  if(type==='layout') {
    dish.dataset.x=String(detail.x);dish.dataset.y=String(detail.y);
    dish.style.left=(detail.x*100)+'%';
    dish.style.top='calc('+(detail.y*100)+'% + '+(Math.round(detail.diameter*.23)+7)+'px)';
    return;
  }
  if(type==='harvest')harvestEvent(detail);
  if(type==='empty')setNotice('枝上花瓣已摘完，先从盘中送回花枝。');
  if(type==='demo-start'||type==='demo-end') {
    demoRunning=type==='demo-start';
    demoButton.setAttribute('aria-pressed',String(demoRunning));
    buttonLabel(demoButton,demoRunning?'stop':'play',demoRunning?'停止演示':defaultDemo());
  }
  if(type==='spin'||type==='spin-off') $('rotate').setAttribute('aria-pressed',String(type==='spin'));
  if(type==='end'||type==='pick')displayDish();
  status();
}
function loadSpecimen(entry) {
  specimen=entry;
  art.mount(entry.create);
  $('species-title').textContent=entry.name;$('latin').textContent=entry.latin;
  $('family').textContent=entry.family+'  /  '+entry.genus;
  $('pigment-name').textContent=entry.pigment;
  document.documentElement.style.setProperty('--swatch',entry.swatch);
  canvas.setAttribute('aria-label','立体花卉，'+entry.name+'。方向键旋转，加减键缩放，空格演示当前玩法，Home 键复位。');
  thumbs.set(entry.id,art.thumbnail());
  let arrangement=[];
  try { arrangement=JSON.parse(localStorage.getItem(keyFor(entry.id))||'[]'); } catch {}
  art.restoreDish(arrangement);
  updateTool();
}
function library() {
  const section=$('entries');section.replaceChildren();
  for(const entry of species) {
    const card=document.createElement('button');card.className='specimen';
    const picture=thumbs.get(entry.id)||entry.thumbnail;
    if(picture) {const img=document.createElement('img');img.alt='';img.src=picture;card.append(img);}
    const label=document.createElement('span'),name=document.createElement('strong'),latin=document.createElement('em');
    name.textContent=entry.name;latin.textContent=entry.latin;label.append(name,latin);
    const selection=document.createElement('small');selection.textContent=specimen===entry?'展出中':'观看';
    card.append(label,selection);
    card.onclick=()=>{if(art && specimen!==entry)loadSpecimen(entry);$('library').close();};
    const desc=document.createElement('p');desc.className='species-description';desc.textContent=entry.description;
    section.append(card,desc);
  }
}
function present(id) {
  if(id==='library') library();
  abandonInputs();
  $(id).showModal();
}
$('library-btn').onclick=()=>present('library');$('help-btn').onclick=()=>present('help');
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close();});
  dialog.addEventListener('close',()=>{armed=false;prevPinch=false;});
});
function clearLost(){if(lostTimer!==null){clearTimeout(lostTimer);lostTimer=null;}}
function dropHand(clearDrawing=true) {
  if(clearDrawing) skeleton.clear();
  clearLost();art?.end('hand',{cancel:true});cursor.hidden=true;armed=false;prevPinch=false;lastPoint=null;openSince=0;
}
function abandonInputs() {
  dropHand();
  if(art?.owner==='pointer')art.end('pointer',{cancel:true});
  if(pointerId!==null && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  pointerId=null;
  if (demoRunning) art.toggleDemo();
}
function reticle(x,y,pinch,hit) {
  cursor.hidden=false;cursor.style.left=(x*100)+'%';cursor.style.top=(y*100)+'%';
  cursor.classList.toggle('grab',pinch);cursor.classList.toggle('hit',hit);
}
function handFrame(frame) {
  if (!art || modalOpen() || document.hidden || !isCameraOn()) {dropHand();return;}
  skeleton.draw(frame);
  if(pointerId!==null || demoRunning) {dropHand(false);return;}
  if (!frame) {
    openSince=0;
    if(lostTimer===null) lostTimer=setTimeout(dropHand,art.owner==='hand'?460:160);
    return;
  }
  clearLost();
  const {x,y,pinch}=frame;
  if(!pinch && prevPinch && art.owner==='hand') {
    const now=performance.now();
    if(!openSince){openSince=now;return;}
    if(now-openSince<45)return;
  }
  openSince=0;
  if(!pinch) armed=true;
  if(pinch && !prevPinch && armed) {art.begin(x,y,'hand');armed=false;}
  if(!pinch && prevPinch)art.end('hand');
  if(pinch && art.owner==='hand') art.move(x,y,'hand');
  const changed=!lastPoint||Math.hypot(x-lastPoint.x,y-lastPoint.y)>.0035||pinch!==prevPinch;
  if(changed) {
    const hit=art.owner==='hand' ? ['pull','pick'].includes(art.mode) : Boolean(art.hitTest(x,y));
    reticle(x,y,pinch,hit);lastPoint={x,y};
  }
  prevPinch=pinch;
}
function handStatus({state,message}) {
  cameraState=state;cameraMessage=message;
  const on=isCameraOn();
  cameraButton.setAttribute('aria-pressed',String(on));
  buttonLabel(cameraButton,'camera',on?(state==='loading'?'取消开启':'关闭相机'):(state==='error'?'重试左手相机':'开启左手相机'));
  $('camera-panel').hidden=!['active','ready','wrong-hand','no-hand','uncertain'].includes(state);
  updateTool();
  if(!on || (state==='wrong-hand' && art?.owner!=='hand'))dropHand();
  status();
}
const hand=createHandInput({video:$('hand-video'),onFrame:handFrame,onStatus:handStatus});
cameraButton.onclick=()=>{if(isCameraOn()){hand.stop();return;}abandonInputs();hand.start();};
demoButton.onclick=()=>{dropHand();art?.toggleDemo();};
$('rotate').onclick=()=>{abandonInputs();art?.setSpin(!art.spinning);};
$('home').onclick=()=>{abandonInputs();art?.reset();};
$('zoom-in').onclick=()=>art?.stepZoom(1.12);$('zoom-out').onclick=()=>art?.stepZoom(1/1.12);
for(const [id,next] of [['mode-harvest','harvest'],['mode-pigment','pigment']]) {
  $(id).onclick=()=>{
    if(!art || tool===next)return;
    abandonInputs();setNotice('');
    art.chooseTool(next);tool=next;overDish=false;updateTool();
  };
}
$('return-all').onclick=()=>{abandonInputs();art?.emptyDish();};
$('save-print').onclick=async()=>{
  if(!art || !specimen)return;
  const button=$('save-print');button.disabled=true;
  try {
    abandonInputs();
    await saveFlowerPrint({capture:art.print,specimen,count,tool,paperTile});
    setNotice('花笺已生成 · 可在浏览器下载中查看');
  } catch(error) {
    console.warn('花笺导出失败',error);
    setNotice('花笺生成失败，请重试');
  } finally {button.disabled=false;}
};
function coords(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
canvas.addEventListener('pointerdown',e=>{
  if(!art || pointerId!==null || ![0,2].includes(e.button))return;
  const p=coords(e);dropHand();
  if(!art.begin(p.x,p.y,'pointer',e.button===2))return;
  canvas.focus({preventScroll:true});pointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
  if(!art)return;
  const p=coords(e);
  if(e.pointerId===pointerId) {art.move(p.x,p.y,'pointer');return;}
  if(pointerId===null && e.pointerType==='mouse' && !hoverFrame) {
    hoverFrame=requestAnimationFrame(()=>{hoverFrame=0;canvas.dataset.hover=art.hitTest(p.x,p.y)?'petal':'space';});
  }
});
function pointerEnd(e){
  if(e.pointerId!==pointerId)return;
  if(e.type==='pointerup' && art?.mode==='pick') {
    const p=coords(e);art.move(p.x,p.y,'pointer');
  }
  art?.end('pointer',{cancel:e.type!=='pointerup'});pointerId=null;
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,pointerEnd);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{
  if(!art)return;e.preventDefault();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
  art.stepZoom(Math.exp(-Math.max(-160,Math.min(160,pixels))*.0018));
},{passive:false});
canvas.addEventListener('keydown',e=>{
  const keys={ArrowLeft:()=>art.orbit(-.14,0),ArrowRight:()=>art.orbit(.14,0),ArrowUp:()=>art.orbit(0,-.12),
    ArrowDown:()=>art.orbit(0,.12),'+':()=>art.stepZoom(1.12),'=':()=>art.stepZoom(1.12),'-':()=>art.stepZoom(1/1.12),
    ' ':()=>art.toggleDemo(),Home:()=>art.reset(),Escape:abandonInputs};
  if(art && Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) abandonInputs();else art?.resize();
});
window.addEventListener('blur',abandonInputs);
function startupError(message) {
  stage.dispatchEvent(new CustomEvent('atelier-error',{detail:message}));
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();hand.stop();abandonInputs();startupError('图形上下文已暂停，正在恢复。');
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
try {
  art=createAtelier(canvas,interaction);
  loadSpecimen(species[0]);
  if (!canvas.getContext('webgl2').isContextLost()) stage.dataset.ready='true';
} catch(error) {
  console.error(error);
  startupError('无法启动立体画布。请在支持 WebGL 2 的浏览器中开启硬件加速后重试。');
  for(const button of [cameraButton,demoButton,$('mode-harvest'),$('mode-pigment'),$('save-print'),...document.querySelectorAll('.viewbar button')])button.disabled=true;
}
