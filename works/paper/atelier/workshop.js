import * as T from 'three';
import {makeLamp} from './benchLamp.js';
import {makeTools} from './benchTools.js';
import {windowFrame,fitLighting} from './sunlight.js';
import {makeLibrary} from './library.js';
import {benchTexture,benchShadows,paintGrain,endpaper} from './materials.js';
import {makeLabels} from './labels.js';
import {makeRack} from './toolRack.js';

const {sin,cos,PI}=Math;
const V=(...p)=>new T.Vector3(...p);
const iron=0x384344,copper=0xbe7433,brass=0xe8ad53,wood=0x845436,light=0xcd8d53,red=0xaa2f1f,cream=0xf5e6cc,deep=0x342421;
const paints=[red,0x1b5556,0xd58b35,0x724234,0x3d4d63,0xae492b];
let seed=4177;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function texture(n,paint){
  const sheet=document.createElement('canvas');sheet.width=sheet.height=n;
  const ctx=sheet.getContext('2d');paint(ctx,n);
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;return map;
}
function grid(c,n){
  c.fillStyle='#e8d8b8';c.fillRect(0,0,n,n);
  c.fillStyle='#94703c';
  for(let i=0;i<135000;i++){
    c.globalAlpha=random()*.15;c.fillRect(random()*n,random()*n,.5+random()*4,random()*2.3);
  }
  c.globalAlpha=1;
  for(let i=0;i<=48;i++){
    const x=i*n/48;
    c.fillStyle=i%5?'#4168793b':'#4261706b';c.fillRect(x,0,1.25,n);
  }
  for(let i=0;i<=38;i++){
    c.fillStyle=i%5?'#4168793b':'#4261706b';c.fillRect(0,i*n/38,n,1.45);
  }
  c.lineWidth=2.3;c.strokeStyle='#7b482777';c.strokeRect(23,23,n-46,n-46);
  c.font='bold 18px Georgia,serif';c.fillStyle='#5d4c3fb9';c.textAlign='center';
  for(let i=1;i<48;i++){
    c.fillRect(i*n/48,23,2,i%5?8:17);
    if(i%5===0)c.fillText(i,i*n/48,61);
  }
  const fade=c.createRadialGradient(n*.45,n*.45,0,n*.5,n*.5,n*.71);
  fade.addColorStop(0,'#fffcea30');fade.addColorStop(.68,'#ffdb8800');fade.addColorStop(1,'#a7592538');
  c.fillStyle=fade;c.fillRect(0,0,n,n);
}
export function workshop(tableOnly=false){
  let collecting=!tableOnly;
  const parent=new T.Group();parent.name='微缩工具房';seed=4177;
  function surface(geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;
  }
  const plain=new T.MeshLambertMaterial(),metal=new T.MeshPhongMaterial({specular:0xffddb0,shininess:45});
  const timber=tableOnly?null:benchTexture(),board=new T.MeshLambertMaterial({map:timber});
  const upright=tableOnly?null:timber.clone();
  if(upright){upright.rotation=PI/2;upright.repeat.set(1,.118);upright.offset.y=.243;}
  const wall=new T.MeshLambertMaterial({map:upright});
  const enamel=new T.MeshPhongMaterial({map:texture(512,paintGrain),specular:0x6a5744,shininess:28});
  const pages=new T.MeshLambertMaterial({map:texture(384,endpaper)});
  const cans=[],tags=[];
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,24),prism=new T.CylinderGeometry(1,1,1,6);
  const ball=new T.SphereGeometry(1,14,10),point=new T.CylinderGeometry(.09,1,1,6);
  const ring=new T.TorusGeometry(1,.08,8,32);
  const batches=new Map();
  function item(geo,material,color,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    if(!collecting)return;
    const key=geo.id+'/'+material.id;
    if(!batches.has(key))batches.set(key,{geo,material,items:[]});
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
    matrix.scale(V(w,h,d));matrix.setPosition(x,y,z);
    batches.get(key).items.push([matrix,new T.Color(color)]);
  }
  const block=(color,x,y,z,w,h,d,rz=0,rx=0,ry=0,m=plain)=>item(cube,m,color,x,y,z,w,h,d,rz,rx,ry);
  const cyl=(color,x,y,z,r,h,mat=metal,rz=0,rx=0)=>item(cylinder,mat,color,x,y,z,r,h,r,rz,rx);
  const stud=(color,x,y,z,r)=>item(ball,metal,color,x,y,z,r,r,r);
  const hoop=(color,x,y,z,r)=>item(ring,metal,color,x,y,z,r,r,r,0,PI/2);
  const plank=(x,y,z,w,h,d,tint=0xffffff)=>block(tint,x,y,z,w,h,d,0,0,0,h>3*w?wall:board);
  // A real finite workbench. One grid interval is one equivalent track metre.
  plank(0,-1.57,0,88,3,68);
  if(!tableOnly){
    benchShadows(parent);
    const paper=surface(new T.PlaneGeometry(48,38),new T.MeshLambertMaterial({map:texture(2048,grid)}),0,0,0);
    paper.rotation.x=-PI/2;paper.name='原纸面';
  }
  for(const sign of [-1,1])for(const dir of [-1,1]){
    block(0xdbc398,sign*23.6,.018,dir*18.65,4.6,.018,1.45,0,0,sign*dir*-.58);
    plank(sign*39,-15,dir*26,5,25,5);
  }
  plank(0,-29,4,134,1,130,0x9c8b7b);
  // Recessed carpentry and staggered wood panelling around all four walls.
  for(const z of [-39,60]){
    block(deep,0,12,z+(z>0?1.2:-1.2),126,81,.35);
    for(let i=-10;i<=10;i++)plank(i*5.9,12,z,5.87,81,1.94,
      [0x8e7461,0xa58971,0x886f61,0x977363][(i+10)%4]);
    for(let j=0;j<3;j++)plank(0,1+j*29,z===60?58:-37.4,125,1.2,1.1);
  }
  for(const side of [-1,1]){
    for(let i=-7;i<12;i++)plank(57*side,12,i*5.6,1,81,5.58,0x937b6b);
    for(let i=-4;i<=4;i++)plank(side*55.8,12,i*11,1.6,79,.68);
  }
  plank(0,53,5,120,1.3,118,0xa98c76);
  for(let i=-3;i<=4;i++)plank(0,50.4,i*13,123,4,2,0xaa856b);
  const pane=tableOnly?null:windowFrame(parent,block,cyl,stud,hoop);
  function drawers(x,y,z,w,h,n,color){
    block(deep,x,y+h/2,z,w,h,8);block(color,x,y+h/2,z+.20,w-.25,h-.25,8.3);
    for(let i=0;i<n;i++){
      const Y=y+(i+.5)*h/n,Z=z+4.63+(i===n-2?.67:0);
      block(deep,x,Y,z+4.35,w-.82,h/n-.085,.3);
      block(color,x,Y,Z,w-1,h/n-.28,.68,0,0,0,enamel);
      if(collecting)tags.push({x,y:Y,z:Z+.34,w:w-1,h:h/n-.28,i});
      for(const j of [-1,1]){
        block(0x563421,x+j*(w/2-.79),Y,Z+.35,.12,h/n-.55,.09);
        for(const s of [-1,1])stud(copper,x+j*(w/2-1.14),Y+s*(h/n/2-.58),Z+.32,.093);
      }
      block(0xdd7943,x,Y+h/n/2-.25,Z+.36,w-1.2,.085,.09);
      block(0x562b21,x,Y-.28,Z+.39,3.47,.5,.21);
      block(0x90572f,x,Y,Z+.45,3.67,.64,.16,0,0,0,metal);
      for(const j of [-1,1])stud(brass,x+1.5*j,Y,Z+.5,.24);
      cyl(brass,x,Y,Z+.94,.17,3.1,metal,PI/2);
      for(const j of [-1,1])cyl(copper,x+1.5*j,Y,Z+.7,.18,.58,metal,0,PI/2);
    }
    plank(x,y+h+.3,z+.2,w+.58,.69,9.05);
  }
  drawers(-25,0,-29,19,14,5,red);drawers(34,0,-30,14,19,7,0x205960);
  drawers(-42,-24,44,25,34,7,0x47605f);drawers(35,-21,44,26,39,10,0x982f24);
  if(!tableOnly)makeLibrary(parent);
  function can(x,y,z,r,h,tone,cup=false){
    if(collecting)cans.push({x,y,z,r,h,tone,cup});
    cyl(tone,x,y+h*.5,z,r,h,enamel);cyl(cup?0x231714:iron,x,y+h+.04,z,r*.96,.1);
    if(!cup){
      cyl(0xb4824c,x,y+h+.12,z,r*.82,.1);
      cyl(0x6b3924,x,y+h+.18,z,r*.74,.065);
      cyl(tone,x,y+h+.21,z,r*.68,.065,enamel);
    }
    for(const j of [.04,.12,.86,.99])hoop(j>.9?brass:copper,x,y+h*j,z,r*.995);
  }
  for(let i=0;i<4;i++)can(-30+3.35*i,14.65,-29,1.5,2.8+i%3,paints[4-i]);
  for(let i=0;i<5;i++)can(-12+i*3.4,0,-31.4,1.52,3+random()*3,paints[(i+2)%6]);
  function pencils(x,z){
    can(x,0,z,3.25,7.3,0x2e6465,true);
    for(let i=0;i<14;i++){
      const a=i*2.4,b=i*.154+.32,rad=b/7.9;
      const dx=sin(a),dz=cos(a),h=11+random()*6;
      const pen=(geo,t,y,r,l)=>item(geo,plain,t,x+y*rad*dx+.45*dx,1+y,z+y*rad*dz+.45*dz,r,l,r,-rad*dx,rad*dz);
      pen(prism,paints[i%6],h/2,.52,h);
      if(i%3===0)for(const gap of [1.38,1.62])pen(prism,brass,h-gap,.528,.104);
      pen(point,0xf5c079,h+.88,.52,1.85);
      pen(point,iron,h+1.78,.15,.65);
    }
  }
  collecting=true;seed=9567;
  pencils(30,-17);pencils(-31,17);
  // A full-size spool, a vertical paint can, and a folded pair of sketchbooks.
  can(-35,0,-10,3,7.2,0x366876);can(33,0,16,3.8,8.4,red);
  for(const x of [-17,15]){
    for(const h of [0,2.1,4.2]){
      const a=.1*sin(h+x);
      block(cream,x,h+.95,25,14,1.68,9,0,0,a,pages);
      for(const off of [.11,1.9])block(paints[Math.abs(x+h*10)%6],x,h+off,25,14.4,.22,9.25,0,0,a);
      const bound=(u,c,w,d)=>block(c,x+4.6*sin(a)+u*cos(a),h+1,25+4.6*cos(a)-u*sin(a),w,1.98,d,0,0,a);
      bound(0,0x6e3927,14.4,.21);
      for(const j of [-6.28,-5.98,-2.47,2.47,5.98,6.28])bound(j,brass,.087,.23);
      if(h>4)for(const k of [-1,1]){
        block(brass,x+k*3.87*sin(a),h+2.02,25+k*3.87*cos(a),13,.018,.051,0,0,a);
        block(brass,x+k*6.46*cos(a),h+2.02,25-k*6.46*sin(a),.051,.018,7.78,0,0,a);
      }
    }
  }
  for(const x of [-8,5]){
    const z=23;
    cyl(light,x,2.9,z,2.3,5.6);
    for(const h of [.3,5.8])cyl(wood,x,h,z,3.1,.56);
    cyl(0x543722,x,6.085,z,.79,.016,plain);
    cyl(0x201711,x,6.096,z,.52,.013,plain);
    for(const r of [.82,2.76])item(ring,metal,brass,x,6.096,z,r,r,.24,0,PI/2);
    for(let j=0;j<24;j++)hoop(x>0?0x315670:0xb33623,x,.62+.21*j,z,2.48);
  }
  for(const {geo,material,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.castShadow=material!==board&&material!==wall;mesh.receiveShadow=true;parent.add(mesh);
  }
  makeLabels(parent,cans,tags);
  if(tableOnly)return parent;
  makeTools(parent);makeRack(parent);
  const bulb=makeLamp(parent);
  parent.userData.light=fitLighting(parent,pane,bulb);
  return parent;
}
