import * as T from 'three';
import {machineScene} from './machineScene.js';
import {ridePage} from './draftingBoard.js';
import {pens} from './lineTools.js';

// A low-profile enamel strip between each pair of sleepers. White inlays
// distinguish braking, magnetic grip and launch even when the colours are hard to see.
function markings(group,road){
  const parts=[];
  for(const {from,to,kind} of road.nodes.zones||[]){
    const distance=(to-from)*road.length,n=Math.max(1,Math.ceil(distance/.68));
    for(let i=0;i<n;i++){
      const u=from+(to-from)*(i+.5)/n;
      if(road.curve.gapAt?.(u))continue;
      const s=u*road.length,{side,normal,dir}=road.frame(s);
      const frame=new T.Matrix4().makeBasis(side,normal,dir.negate()).setPosition(road.at(s));
      function bar(x,y,z,w,d,angle,color){
        const local=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,.043,d)).setPosition(x,y,z);
        parts.push([frame.clone().multiply(local),color,u]);
      }
      bar(0,-.112,0,.86,distance/n*.96,0,pens[kind].color);
      if(kind==='boost'||kind==='spring'){
        for(const sign of [-1,1])bar(sign*.145,-.082,0,.39,.082,-sign*.63,'#fff1af');
        if(kind==='spring')bar(0,-.077,.20,.58,.06,0,'#fff4c1');
      }else if(kind==='magnet'){
        for(const sign of [-1,1])bar(sign*.2,-.081,0,.08,.34,0,'#fff4d3');
        bar(0,-.075,.16,.48,.08,0,'#fff4d3');
      }else bar(0,-.082,0,.59,.13,0,'#fff7da');
    }
  }
  if(!parts.length)return;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),parts.length);
  parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
  mesh.receiveShadow=true;group.add(mesh);
  const base=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor.array.slice();
  mesh.computeBoundingSphere();
  // Reveal inlays only after their sleepers arrive, in either direction.
  function assemble(progress,from,to){
    if(progress===1){
      mesh.count=parts.length;mesh.instanceMatrix.array.set(base);mesh.instanceColor.array.set(colors);
    }else{
      let n=0;
      for(let i=0;i<parts.length;i++){
        const k=(parts[i][2]-from)/(to-from);
        if(k>=0&&k<=1&&progress<.23+.77*k)continue;
        mesh.instanceMatrix.array.set(base.subarray(i*16,i*16+16),n*16);
        mesh.instanceColor.array.set(colors.subarray(i*3,i*3+3),n++*3);
      }
      mesh.count=n;
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
  (road.curve.machineAssemblies??=new Set()).add(assemble);
  return ()=>road.curve.machineAssemblies.delete(assemble);
}
export function dressCourse(parent,road,{ride=false}={}){
  const group=new T.Group();parent.add(group);
  if(ride&&road.nodes.fold)group.add(ridePage(road.nodes.fold));
  const unmark=markings(group,road);
  const equipment=machineScene(group,road);
  return {group,tick(s,t,v){equipment.tick(s,t,v);},dispose(){
    unmark?.();equipment.dispose();
    group.remove(equipment.group);parent.remove(group);
    group.traverse(o=>{o.dispose?.();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
  }};
}
