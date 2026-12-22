import * as T from 'three';
export const pens={
  boost:{label:'加速',color:'#168451',tip:'出弯或上坡前涂一段，给列车持续推力。'},
  brake:{label:'制动',color:'#2469b7',tip:'在急弯或进站前减速，留出足够的刹车距离。'},
  magnet:{label:'磁吸',color:'#864d9c',tip:'涂在急弯和倒挂段，增加夹轨轮能承受的侧向与负向载荷。'},
  spring:{label:'弹力',color:'#d77a14',tip:'从涂色起点短促弹射，放在陡坡或断轨前试试。'},
  erase:{label:'橡皮',color:'#76503b',tip:'沿轨擦掉该段笔迹，轨道本身保留。'}
};

export function tinter(zones){
  const colors=zones.map(z=>new T.Color(pens[z.kind].color));
  const red=new T.Color(0xce3926);
  return (geo,material,n,k)=>{
    const array=new Float32Array(3*(n+1)*k);
    for(let j=0;j<=n;j++){
      const u=j/n,i=zones.findLastIndex(z=>u>=z.from&&u<=z.to);
      for(let a=0;a<k;a++)(colors[i]||red).toArray(array,3*(j*k+a));
    }
    material.color.set(0xffffff);material.vertexColors=true;
    geo.setAttribute('color',new T.BufferAttribute(array,3));
  };
}
