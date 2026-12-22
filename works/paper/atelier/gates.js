import * as T from 'three';

// The gate centres sit on the exact same two frames as the flags on paper.
// Their local -Z is the direction of travel, with no added ride distance.
export function gates(scene){
  const root=new T.Group();scene.add(root);
  const gold=new T.MeshPhongMaterial({color:0xe9aa4d,specular:0xf3e1a2,shininess:34});
  const ivory=new T.MeshLambertMaterial({color:0xffe4a5});
  const mast=new T.CylinderGeometry(.054,.072,3.48,12);
  const base=new T.CylinderGeometry(.125,.15,.39,12);
  const tip=new T.SphereGeometry(.104,14,10);
  const beam=new T.BoxGeometry(3.08,.076,.14);
  const banner=new T.BoxGeometry(2.76,.68,.09);
  function place(group,geo,mat,x,y,z=0){
    const mesh=new T.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  const stations=[0,1].map(finish=>{
    const g=new T.Group();root.add(g);
    const paint=new T.MeshLambertMaterial({color:finish?0x16585c:0xbb3527});
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
    const c=canvas.getContext('2d');
    c.fillStyle=finish?'#18555c':'#b9381c';c.fillRect(0,0,768,192);
    c.fillStyle='#fff0cc';
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2===0){
      for(const offset of [0,576])c.fillRect(offset+i*48,j*48,48,48);
    }
    c.textBaseline='middle';c.textAlign='center';c.font='135px ink,serif';c.fillText(finish?'终 点':'起 点',384,104);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const face=new T.MeshLambertMaterial({map});
    place(g,banner,[paint,paint,paint,paint,face,face],0,2.79);
    for(const s of [-1,1]){
      place(g,mast,paint,1.405*s,1.46);
      place(g,base,gold,1.405*s,-.10);
      place(g,tip,gold,1.405*s,3.24);
      place(g,beam,ivory,0,2.79+s*.365);
    }
    place(g,beam,gold,0,-.31);
    // The finish flag marks the centre of the lead carriage. Support the
    // forward wheel set beyond it without extending the playable itinerary.
    if(finish){
      const steel=new T.MeshLambertMaterial({color:0xcd3923});
      const nosing=new T.BoxGeometry(.16,.16,1.13);
      for(const sign of [-1,1])place(g,nosing,steel,.61*sign,-.08,-.565);
      place(g,new T.BoxGeometry(2.72,.22,1.2),paint,0,-.47,-.57);
      place(g,new T.BoxGeometry(2.72,.13,.12),gold,0,-.35,-1.13);
    }
    return g;
  });
  return road=>{
    root.visible=!!road;
    if(!road)return;
    stations.forEach((g,i)=>{
      const s=i?road.length:0;
      const {dir:f,side,normal}=road.frame(s);
      g.position.copy(road.at(s));
      g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,normal,f.negate()));
    });
  };
}
