import {notebook} from './notebook.js';
import {carry,across} from './lineTools.js';
import {bench,sheet,invalidTerrain} from './paperSpace.js';
import {base,raise} from './spatial.js';
import {drawPath,extendPath,replacePath,movePoint} from './editGeometry.js';
import {handbook} from './handbook.js';
import {editView} from './editView.js';
import {editInk} from './editInk.js';

const $=id=>document.getElementById(id);
const {hypot,abs,cos,min,max,exp,round}=Math;
const clamp=(x,lo,hi)=>min(hi,max(lo,x));

const help={
  move:'拖动轨道改走向，按住 Shift 拖动调高度',
  height:'按住轨道上下拖动，调整这一段的坡高',
  extend:'从起点或终点的 ＋ 号接着画',
  patch:'从轨道上起笔，画回另一处松手接上',
  draw:'画一条新轨道，松手后替换旧线，可撤销'
};
export function trackEditor({scene,renderer,railModel,shade,monitor,save,undo,redo,history,ride,restore,pressure,building,replay}){
  const root=$('draft'),glass=$('editGlass'),buttons=[...root.querySelectorAll('[data-edit]')];
  const view=editView(scene,renderer,glass),paint=editInk(view);
  let mode='move',nodes=null,pts=[],g=null,hot=-1,space=false,tipTimer,frame,dirty=false;
  const clip=([x,y,z])=>{
    const [l,r,b,t]=nodes?.outside?bench:sheet;
    return [clamp(x,l,r),y,clamp(z,b,t)];
  };
  const guide=handbook({scene,view,renderer,getNodes:()=>nodes,refresh:redraw,
    apply(line,reverse,label){
      mode='move';
      save(line,null,null,reverse?'reverse':'forward');
      hint('已装好'+label+'，可在试车预判中调节动力');
    }});
  const lab=notebook({view,scene,renderer,monitor,line:()=>nodes,mode:()=>mode,refresh:redraw,stats,hint,
    commit(line,build=false,settings){
      mode='move';hot=-1;
      save(line,null,null,build?'forward':'none',settings);
    },
    prepare(){
      if(g)return false;
      building.finish();hot=-1;guide.close();
      if(!$('record').hidden){monitor.toggle();resize();}
      return true;
    }});
  function rideNow(){
    if(g)return;
    if(lab.preview)lab.accept();else lab.close();
    if(nodes)ride();
  }
  const active=()=>!root.hidden;
  const visible=()=>active()&&$('trip').hidden;
  const action=e=>lab.page==='color'?'color':e.shiftKey&&nodes?'height':mode;
  function hint(msg,warn=false){
    clearTimeout(tipTimer);
    $('eHint').textContent=msg||lab.instruction||help[mode];
    $('eHint').dataset.warn=String(warn);
    if(msg)tipTimer=setTimeout(()=>hint(),warn?3200:2100);
  }
  function render(){
    if(!visible())return;
    const {view:name,zoom}=view.info;
    $('eZoom').textContent=round(zoom*100)+'%';
    for(const id of ['Top','Home','Side'])$('e'+id).setAttribute('aria-pressed',String(id===name));
    view.render();dirty=false;
  }
  function redraw(){
    if(!visible())return;
    pts=nodes?.map(view.project)||[];
    dirty=true;
    overlay();
  }
  // Never rebuild the heavy rail meshes for camera motion or a pencil preview.
  function overlay(){
    const show=g?.type!=='draw'&&!guide.replacesModel&&!lab.preview;
    if(railModel.visible!==show){
      railModel.visible=show;renderer.shadowMap.needsUpdate=dirty=true;
    }
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=null;if(!visible())return;
      if(dirty)render();
      if(guide.active)view.ctx.clearRect(0,0,view.info.w,view.info.h);
      else if(lab.preview){
        const {nodes:line,road,end}=lab.preview;
        paint(line,line.map(view.project),'preview',-1,null,null,road.curve,lab,end);
      }else paint(nodes,pts,lab.page?(lab.page==='color'?'color':'preview'):mode,hot,g,building.status,monitor.road?.curve,lab,monitor.preview);
    });
  }
  function resize(){
    if(!visible())return;
    const {w,h}=view.info;
    if(w===glass.clientWidth&&h===glass.clientHeight)return;
    if(g)cancel();
    view.resize();redraw();
  }
  new ResizeObserver(resize).observe(glass);
  function choose(name,align=false){
    if(g)return;
    if(align)lab.close();
    hot=-1;mode=nodes?name:'draw';
    if(nodes?.fold&&['extend','patch','move'].includes(mode)){
      mode='height';
      if(align)hint('先在「折纸」里展平画纸，再改平面走向',true);
    }
    for(const b of buttons){
      b.setAttribute('aria-pressed',String(!lab.page&&b.dataset.edit===mode));
      b.disabled=!nodes&&b.dataset.edit!=='draw';
    }
    if(align&&mode==='height'&&view.info.pitch>1.45){view.preset('Side');redraw();}
    else if(align&&mode!=='height'&&view.info.pitch<.24){view.preset('Home');redraw();}
    glass.style.cursor=['move','height'].includes(mode)?'grab':'crosshair';
    if(!(align&&nodes?.fold&&mode!==name))hint();overlay();
  }
  function stats(){
    const length=monitor.road?.length;
    $('eLength').textContent=length?length.toFixed(1)+' m':'—';
    $('eForecast').textContent=length?$('estimate').textContent:'尚未画线';
    $('eForecast').dataset.risk=$('prediction').dataset.risk;
    $('eBuild').disabled=$('eRide').disabled=$('eMeter').disabled=!nodes;
    $('eUndo').disabled=!history(-1);$('eRedo').disabled=!history(1);
  }
  function sync(rail){
    if(guide.active&&guide.prior!==rail)guide.close();
    nodes=rail;
    if(!active())return;
    $('desk').inert=true;shade.visible=false;
    renderer.shadowMap.needsUpdate=true;
    view.surface(nodes);lab.sync();stats();resize();choose(mode);redraw();
  }
  function open(rail){
    if(active())return;
    root.hidden=false;root.prepend(renderer.domElement);
    view.board.visible=true;
    renderer.shadowMap.autoUpdate=false;
    view.resize();sync(rail);
    if(!rail)hint('在方格里画第一段，松手后可接着画');
  }
  function close(){
    building.finish();guide.close();lab.close();cancel();space=false;root.hidden=true;
    view.board.visible=false;shade.visible=true;
    renderer.shadowMap.autoUpdate=true;
    $('miniature').append(renderer.domElement);
    $('desk').inert=false;restore();
    $('openEditor').focus({preventScroll:true});
  }
  function cancel(){
    const id=g?.id;
    g=null;hot=-1;
    if(id!=null&&glass.hasPointerCapture(id))glass.releasePointerCapture(id);
    choose(mode);
  }
  function nearest(p,endpoints=false){
    let distance=endpoints?29:max(22,min(44,view.info.k*.8)),index=-1;
    for(let i=0;i<pts.length;i++){
      if(endpoints&&i!==0&&i!==pts.length-1)continue;
      const d=hypot(p[0]-pts[i][0],p[1]-pts[i][1]);
      if(d<distance){index=i;distance=d;}
    }
    return index;
  }
  function begin(e){
    if(!visible()||g||e.button>2)return;
    e.preventDefault();
    const p=[e.clientX,e.clientY];
    let type=space||e.button===1?'pan':e.button===2||guide.active||(lab.page&&lab.page!=='color')?'orbit':action(e);
    if(type!=='pan'&&type!=='orbit')building.finish();
    const i=nearest(p,type==='extend');
    if((type==='height'||type==='move')&&i<0)type='orbit';
    if(type==='patch'&&i<0)return hint('请从要替换的轨道上起笔',true);
    if(type==='patch'&&nodes[i].part)return hint('特殊结构可整体拖动，请在普通轨道上重画',true);
    if(type==='extend'&&i<0)return hint('把笔放在起点或终点的 ＋ 号上',true);
    if(type==='color'&&i<0)return hint('在轨道上落笔，按住沿轨道拖动',true);
    if(type==='color'&&monitor.road.curve.gapAt?.(monitor.road.curve.nodeU(i)))return hint('在固定轨道上涂色，避开断口和移动平台',true);
    const level=type==='draw'?base:nodes?.[i]?.[1]??base;
    const origin=view.plane(p,level);
    if(type==='draw'&&clip(origin).some((x,j)=>x!==origin[j]))return hint(nodes?.outside?'请在木桌虚线内起笔':'请从蓝色方格区域内起笔',true);
    const {yaw,pitch,k}=view.info;
    g={id:e.pointerId,type,p,last:p,i,yaw,pitch,level,k,origin,end:-1};
    hot=-1;glass.setPointerCapture(e.pointerId);
    if(type==='color'){
      g.end=i;g.from=i;g.to=i;glass.style.cursor='crosshair';
    }else if(type==='pan'||type==='orbit')glass.style.cursor='grabbing';
    else if(type==='move'||type==='height'){
      g.preview=nodes;
      glass.style.cursor=type==='move'?'move':'ns-resize';
    }else{
      g.path=[type==='draw'?p:pts[i]];
      g.raw=[origin];glass.style.cursor='none';
    }
    if(g.preview&&nodes[i].part)hint('整段结构一起移动，保留翻转角度');
    else hint();
    overlay();
  }
  function move(e){
    const p=[e.clientX,e.clientY];
    if(!g){
      if(guide.active||(lab.page&&lab.page!=='color')){glass.style.cursor='grab';return;}
      const type=action(e);
      const i=type==='draw'||space?-1:nearest(p,type==='extend');
      glass.style.cursor=space?'grab':i<0?(['height','move'].includes(type)?'grab':'crosshair'):
        type==='height'?'ns-resize':type==='move'?'move':'crosshair';
      if(hot!==i){hot=i;overlay();}
      return;
    }
    if(e.pointerId!==g.id)return;
    const [x,y]=p,dx=x-g.p[0],dy=y-g.p[1],{type,i}=g;
    if(type==='orbit')view.orbit(g.yaw-dx*.007,g.pitch+dy*.006);
    else if(type==='pan')view.pan(x-g.last[0],y-g.last[1]);
    else if(type==='color'){
      // Avoid jumping to the other rail where two strokes cross on screen.
      const curve=monitor.road.curve;
      const j=nearest(p);
      if(j>=0){
        const gap=abs(curve.nodeU(j)-curve.nodeU(g.end))*monitor.road.length;
        if(gap<=max(3.5,4*hypot(x-g.last[0],y-g.last[1])/g.k)){
          g.end=j;g.from=min(g.from,j);g.to=max(g.to,j);pressure(.5);
        }
      }
      g.last=p;overlay();return;
    }else if(type==='height'){
      g.preview=raise(nodes,i,-dy/(g.k*max(.48,cos(g.pitch))),false);
    }else if(type==='move'){
      const q=view.plane(p,g.level),a=nodes[i];
      const d=clip([a[0]+q[0]-g.origin[0],a[1],a[2]+q[2]-g.origin[2]]);
      const changed=movePoint(nodes,i,d[0]-a[0],d[2]-a[2],5.5);
      if(changed&&changed.every((p,j)=>nodes[j]===p||clip(p).every((v,k)=>abs(v-p[k])<.001)))g.preview=changed;
    }else{
      if(type==='patch'){
        g.end=nearest(p);
        if(g.end===i)g.end=-1;
      }
      const q=clip(view.plane(p,g.level)),tip=view.project(q);
      const step=hypot(x-g.last[0],y-g.last[1]);
      if(step<1)return;
      pressure(min(1,step*.1));
      g.path.push(tip);g.raw.push(q);
    }
    g.last=p;
    if(g.preview||g.raw)overlay();else redraw();
  }
  function finish(e){
    if(!g||e.pointerId!==g.id)return;
    move(e);
    const {type,i,end,raw,preview,p,last,path,from,to}=g;
    g=null;hot=-1;
    if(type==='color'){lab.paintStroke(from,to);overlay();return;}
    if(type==='orbit'||type==='pan'){glass.style.cursor='grab';overlay();return;}
    if(raw)glass.style.cursor='crosshair';
    let result=preview;
    if(type==='patch'&&end<0){
      overlay();hint('还没接回轨道，原线已保留',true);return;
    }
    if(type==='draw')result=drawPath(raw);
    if(type==='extend')result=extendPath(nodes,raw,i===0);
    if(type==='patch'){
      // The connection may be higher than the first pin. Reproject the
      // drawn path at the old profile height to avoid a kink at the join.
      const a=min(i,end),b=max(i,end);
      const old=nodes.slice(a,b+1);
      if(old.some(n=>n.part)){
        overlay();hint('这一段经过特殊结构，请在普通轨道上接回',true);return;
      }
      if(i>end)old.reverse();
      result=replacePath(nodes,i,end,elevatedStroke(path,old));
    }
    if(!result){overlay();hint('这一笔太短，请拉长一点再松手',true);return;}
    if(preview){
      glass.style.cursor=type==='move'?'move':'ns-resize';
      const moved=hypot(...nodes[i].map((v,k)=>result[i][k]-v));
      if(moved<.001||hypot(p[0]-last[0],p[1]-last[1])<1.5){
        if(hypot(p[0]-last[0],p[1]-last[1])>8)hint('已到调整边界，试试往另一侧拖动',true);
        overlay();return;
      }
    }
    if(nodes?.outside&&(type==='draw'||type==='extend'))result=across(nodes,result,type,i===0);
    if(type!=='draw')carry(nodes,result);
    const why=invalidTerrain(result);
    if(why){overlay();hint(why,true);return;}
    if(type==='draw')mode='extend';
    save(result,null,null,!raw?'none':(type==='extend'&&i===0)||(type==='patch'&&i>end)?'reverse':'forward');
    const msg=type==='draw'?'已画好第一段，从两端的 ＋ 号续画':
      type==='extend'?'已连接，可以从两端继续画':
      type==='patch'?'已替换这一段，其余轨道保持原样':
      type==='height'?'坡高 '+result[i][1].toFixed(1)+' 米':'已调整这一段的走向';
    hint(msg);
  }
  function elevatedStroke(path,old){
    const d=[0];
    for(let j=1;j<path.length;j++)d.push(d[j-1]+hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]));
    return path.map((p,j)=>{
      const f=d[j]/max(.001,d.at(-1))*(old.length-1),a=min(Math.floor(f),old.length-1),h=old[a][1];
      return clip(view.plane(p,h+((old[a+1]?.[1]??h)-h)*(f-a)));
    });
  }
  function wheel(e){
    e.preventDefault();if(g||!visible())return;
    hot=-1;view.magnify(exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.00165),e.clientX,e.clientY);redraw();
  }
  function key(e){
    if(e.target.matches('input')&&['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
    if(e.code==='Space'){e.preventDefault();space=true;glass.style.cursor='grab';return;}
    if(e.code==='Escape'){e.preventDefault();if(g)cancel();else if(guide.active)guide.close();else if(lab.page)lab.close();else close();return;}
    if(g||guide.active)return;
    if((e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){e.preventDefault();if(lab.page!=='color')lab.close();e.shiftKey?redo():undo();return;}
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='KeyP')rideNow();
    if(e.code==='KeyM'){lab.close();monitor.toggle();}
    if(e.code==='KeyF')$('topTools').querySelector('.expand').click();
  }
  glass.onpointerdown=begin;glass.onpointerup=finish;
  glass.onpointermove=e=>{
    if(g?.raw)for(const sample of e.getCoalescedEvents?.()||[])move(sample);
    move(e);
  };
  glass.onpointercancel=glass.onlostpointercapture=e=>{if(g?.id===e.pointerId)cancel();};
  glass.onpointerleave=()=>{if(!g){hot=-1;overlay();}};
  glass.oncontextmenu=e=>e.preventDefault();
  glass.addEventListener('wheel',wheel,{passive:false});
  addEventListener('blur',()=>{space=false;if(g)cancel();});
  addEventListener('keyup',e=>{if(e.code==='Space')space=false;});
  buttons.forEach(b=>b.onclick=()=>choose(b.dataset.edit,true));
  $('eParts').onclick=()=>{
    if(g)return;
    lab.close();building.finish();hot=-1;
    if(!$('record').hidden){monitor.toggle();resize();}
    guide.open();
  };
  $('eBuild').onclick=()=>{if(!g&&nodes)replay();};
  $('eUndo').onclick=()=>{if(!g){if(lab.page!=='color')lab.close();undo();}};
  $('eRedo').onclick=()=>{if(!g){if(lab.page!=='color')lab.close();redo();}};
  $('eClose').onclick=close;$('eRide').onclick=rideNow;
  $('eMeter').onclick=()=>{if(!g){lab.close();monitor.toggle();}};
  for(const id of ['Home','Top','Side'])$('e'+id).onclick=()=>{
    if(g)return;
    view.preset(id);
    if(guide.active||lab.page){redraw();return;}
    choose(id==='Side'?'height':id==='Top'&&mode==='height'?'move':mode);redraw();
  };
  for(const [id,f] of [['In',1.2],['Out',1/1.2]])$('e'+id).onclick=()=>{
    if(!g){view.magnify(f);hot=-1;redraw();}
  };
  new MutationObserver(()=>{if(visible()&&!lab.preview){stats();overlay();}}).observe($('estimate'),{childList:true});
  return {open,choose,sync,begin,wheel,key,stopPreview:()=>{guide.close();lab.close();},
    updateBuild(){dirty=true;overlay();},get active(){return active();},
    get status(){return {active:active(),mode,lab:lab.status,guide:guide.status,...view.info,projected:pts};}};
}
