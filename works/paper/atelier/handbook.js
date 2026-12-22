import {carry} from './lineTools.js';
import {invalidTerrain} from './paperSpace.js';
import {makeCourse} from './physics.js';
import {dressCourse} from './labScene.js';
import {moduleSketch} from './moduleSketch.js';
import {attach,sample,combination} from './modules.js';
import {partNames} from './frames.js';
import {curveOf} from './spatial.js';
import {buildRails} from '../src/track.js';
const $=id=>document.getElementById(id);

export function handbook({scene,view,renderer,getNodes,refresh,apply}){
  const book=$('partsBook'),root=$('draft');
  let kind='loop',where='end',size=1,mirror=false,down=false;
  let current,model,bookmark,prior,decor;
  const tabs=selector=>Array.from(book.querySelectorAll(selector));
  const set=(b,val)=>b.setAttribute('aria-pressed',String(val));
  moduleSketch($('eParts').firstElementChild,'loop');
  $('pMix').onclick=()=>{kind=kind==='mix'?'loop':'mix';preview();};
  for(const b of tabs('[data-kind]')){
    moduleSketch(b.firstElementChild,b.dataset.kind);
    b.onclick=()=>{kind=b.dataset.kind;preview();};
  }
  for(const b of tabs('[data-size]'))b.onclick=()=>{size=Number(b.dataset.size);preview();};
  for(const b of tabs('[data-where]'))b.onclick=()=>{where=b.dataset.where;preview();};
  $('pMirror').onclick=()=>{mirror=!mirror;preview();};
  $('pDown').onclick=()=>{down=!down;preview();};
  function release(){
    if(!model)return;
    scene.remove(model);decor.dispose();
    for(const obj of model.children){obj.dispose?.();obj.geometry.dispose();obj.material.dispose();}
    model=null;
  }
  function preview(){
    release();
    const original=getNodes(),opts={atStart:where==='start',size,mirror,down};
    if(!original)where='sample';
    const mixed=kind==='mix',demo=mixed||where==='sample';
    set($('pMix'),mixed);book.querySelector('.specs').hidden=mixed;
    for(const b of tabs('[data-kind]'))set(b,kind===b.dataset.kind);
    for(const b of tabs('[data-size]'))set(b,size===Number(b.dataset.size));
    for(const b of tabs('[data-where]')){
      set(b,where===b.dataset.where);b.disabled=!original&&b.dataset.where!=='sample';
    }
    set($('pMirror'),mirror);set($('pDown'),down);
    $('pDown').hidden=kind!=='helix';
    current=mixed?{nodes:combination()}:demo?{nodes:sample(kind,opts)}:attach(original,kind,opts);
    if(!demo&&original?.fold)current.error='请先展平画纸';
    if(!demo&&!current.error){
      carry(original,current.nodes);
      current.error=invalidTerrain(current.nodes)||undefined;
    }
    const info=$('pInfo');
    info.dataset.error=String(!!current.error);
    $('pApply').disabled=!!current.error;
    $('pApply').textContent=mixed?'换成三段连乘':demo?'换成这条示例':'接到'+(opts.atStart?'起点':'终点');
    if(current.error){
      info.textContent=current.error+'。也可选「单独示例」。';
      view.surface(original);view.restore(bookmark);
    }else{
      const road=makeCourse(current.nodes),{curve}=road;
      view.surface(current.nodes);model=buildRails(scene,curve);decor=dressCourse(scene,road);
      const segment=demo?current.nodes:current.nodes.slice(current.start,current.end+1);
      const length=curve.getLength()-(demo?0:curveOf(original).getLength());
      if(mixed)info.textContent='回环 → 桶滚 → 螺旋上升\n全长 '+length.toFixed(1)+' m · 替换整条线路，可撤销';
      else info.textContent=(demo?'全长 ':'新增 ')+length.toFixed(1)+' m · '+partNames[kind]+'\n'+
        (demo?'替换整条线路，可撤销':'沿原方向连接，保留已有线路');
      view.inspect(segment,kind,book.getBoundingClientRect().right);
    }
    renderer.shadowMap.needsUpdate=true;refresh();
  }
  function open(){
    if(!book.hidden)return;
    prior=getNodes();bookmark=view.save();
    root.classList.add('consulting');book.hidden=false;$('eParts').setAttribute('aria-expanded','true');
    if(!prior)where='sample';
    preview();
  }
  function close(commit=false){
    if(book.hidden)return;
    release();
    root.classList.remove('consulting');book.hidden=true;$('eParts').setAttribute('aria-expanded','false');
    view.surface(prior);view.restore(bookmark);
    if(commit&&current?.nodes){
      if(kind==='mix'||where==='sample')view.inspect(current.nodes,kind,0);
      else view.preset('Home');
      apply(current.nodes,kind!=='mix'&&where==='start',kind==='mix'?'三段连乘':partNames[kind]);
    }
    current=null;renderer.shadowMap.needsUpdate=true;refresh();
  }
  $('pCancel').onclick=()=>close();
  $('pApply').onclick=()=>close(true);
  return {open,close,
    get active(){return !book.hidden;},
    get replacesModel(){return !!model;},
    get prior(){return prior;},
    get status(){return !book.hidden?{kind,where,size,mirror,down,error:current?.error}:null;}};
}
