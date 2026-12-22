import * as T from 'three';
import {makeDraftingBoard} from './draftingBoard.js';
import {makeTools} from './benchTools.js';
import {benchTexture} from './materials.js';
import {workshop} from './workshop.js';

const {cos,sin,PI,min,max}=Math,{clamp}=T.MathUtils;
const vec=(...p)=>new T.Vector3(...p);

function tabletop(){
  const table=new T.Group(),tools=new T.Group();
  makeTools(tools);tools.position.y=-.48;
  const map=benchTexture();map.repeat.set(16,16);
  const wood=new T.Mesh(new T.PlaneGeometry(1200,1200),new T.MeshLambertMaterial({map,color:0xc6ad97}));
  wood.position.y=-.48;wood.rotation.x=-PI/2;wood.receiveShadow=true;
  const pad=makeDraftingBoard();
  table.add(pad,tools,wood);
  let extra;
  table.userData.surface=(outside,fold)=>{
    if(outside&&!extra){
      extra=workshop(true);
      table.add(extra);
      // Ivory measuring thread defines the free drawing boundary.
      const p=[[-39,-.24,-19],[39,-.24,-19],[39,-.24,31],[-39,-.24,31],[-39,-.24,-19]];
      const cord=new T.Line(new T.BufferGeometry().setFromPoints(p.map(v=>vec(...v))),
        new T.LineDashedMaterial({color:0xffdfa0,dashSize:.68,gapSize:.34}));
      cord.computeLineDistances();extra.add(cord);
    }
    if(extra)extra.visible=!!outside;
    pad.userData.foldPage(fold);
  };
  return table;
}

// Orthographic drafting makes the scale consistent across the full sheet.
// Both the ink overlay and pointer picking use the very same camera basis.
export function editView(scene,renderer,glass){
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,1100);
  const board=tabletop(),focus=vec(),right=vec(),vertical=vec(),out=vec();
  const ctx=glass.getContext('2d');
  let w,h,k,zoom,yaw,pitch,view,unit,outside=false,inset=0;
  scene.add(board);board.visible=false;
  function update(){
    right.set(cos(yaw),0,-sin(yaw));
    out.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
    vertical.crossVectors(out,right);
    k=unit*zoom;
    camera.position.copy(focus).addScaledVector(out,490);
    camera.up.copy(vertical);camera.lookAt(focus);
    Object.assign(camera,{left:-w/(2*k),right:w/(2*k),top:h/(2*k),bottom:-h/(2*k)});
    camera.updateProjectionMatrix();
  }
  function fit(){
    unit=outside?min((w-112-inset)/85,(h-148)/(view==='Top'?54:view==='Side'?29:51)):
      min((w-74-inset)/52,(h-min(168,h*.20))/(view==='Top'?35.7:view==='Side'?20:29.6));
    update();
  }
  function preset(id){
    view=id;zoom=1;
    yaw=id==='Home'?-.205:0;
    pitch=id==='Top'?PI/2:id==='Side'?.14:.725;
    focus.set(0,id==='Side'?4.35:outside?3.2:.85,outside?5:-2);fit();
    if(inset)pan(inset*.45,0);
  }
  function resize(){
    w=glass.clientWidth;h=glass.clientHeight;
    if(!w||!h)return;
    const ratio=min(devicePixelRatio*1.25,2,2880/w);
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    const dpr=min(2,max(1.5,devicePixelRatio));
    glass.width=Math.round(dpr*w);glass.height=Math.round(dpr*h);
    ctx.setTransform(glass.width/w,0,0,glass.height/h,0,0);
    ctx.lineJoin=ctx.lineCap='round';
    if(view===undefined)preset('Home');else fit();
  }
  function project([x,y,z]){
    x-=focus.x;y-=focus.y;z-=focus.z;
    return [w*.5+k*(x*right.x+z*right.z),h*.5-k*(x*vertical.x+y*vertical.y+z*vertical.z)];
  }
  function plane([x,y],height){
    const dx=(x-w*.5)/k,dy=(h*.5-y)/k;
    const t=(height-focus.y-dy*vertical.y)/out.y;
    return [focus.x+dx*right.x+dy*vertical.x+t*out.x,height,focus.z+dx*right.z+dy*vertical.z+t*out.z];
  }
  function orbit(a,b){
    view='Free';yaw=a;pitch=clamp(b,.12,PI/2);update();
  }
  function pan(x,y){
    focus.addScaledVector(right,-x/k).addScaledVector(vertical,y/k);
    focus.clamp(vec(-43,-14,-32),vec(43,24,35));update();
  }
  function magnify(factor,x=w/2,y=h/2){
    const prev=zoom;
    zoom=clamp(zoom*factor,.58,4.8);
    update();
    pan((x-w/2)*(1-zoom/prev),(y-h/2)*(1-zoom/prev));
  }
  function save(){return {view,zoom,yaw,pitch,focus:focus.clone()};}
  function restore(mark){
    ({view,zoom,yaw,pitch}=mark);focus.copy(mark.focus);fit();
  }
  function inspect(segment,kind,inset){
    const axle=segment.find(p=>p.part)?.part.side||[0,0,1];
    // Expose the open side of the loop instead of looking down its entry.
    const heading=Math.atan2(axle[0],axle[2]);
    yaw=kind==='mix'?-.19:heading+(kind==='loop'?-.34:-.51);
    pitch=kind==='mix'?.53:kind==='helix'?.52:kind==='roll'?.38:.27;
    view='Free';zoom=1;focus.set(0,0,0);fit();
    const middle=vec();
    for(const p of segment)middle.add(vec(...p));
    focus.copy(middle.divideScalar(segment.length));update();
    const projected=segment.map(project),xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const reserve=inset?160:clamp(w*.195,180,330);
    zoom=clamp(min((w-inset-reserve)/(right-left+4*k),(.73*h)/(bottom-top+5*k)),.42,2.9);
    update();
    pan(inset*.46-zoom*((left+right-w)/2),-zoom*((top+bottom-h)/2));
  }
  return {save,restore,inspect,resize,preset,project,plane,orbit,pan,magnify,ctx,board,
    surface(line){
      const wide=!!line?.outside;
      board.userData.surface(wide,line?.fold);
      if(outside!==wide){outside=wide;if(w&&h)preset('Home');}
    },
    reserve(px){inset=px;if(w&&h)fit();},
    render(){renderer.render(scene,camera);},
    get info(){return {w,h,k,zoom,yaw,pitch,view};}
  };
}
