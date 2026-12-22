// Identity of the unchanged nodes gives a precise build span for extensions
// and splices. Use curve arc lengths so tightly sampled loops lay evenly.
export function interval(previous,next,curve,reverse){
  if(!previous)return [0,1];
  let a=0,b=0;
  while(a<next.length&&previous[a]===next[a])a++;
  while(b<next.length-a&&previous.at(-1-b)===next.at(-1-b))b++;
  const from=curve.nodeU(Math.max(0,a-1));
  const to=curve.nodeU(Math.min(next.length-1,next.length-b));
  return reverse?[to,from]:[from,to];
}

export function construction({toys,connect,refresh,ping}){
  let pending=null;
  const btn=document.getElementById('eBuild');
  function finish(){
    if(!pending)return;
    const {bridge,show,raf}=pending;
    cancelAnimationFrame(raf);pending=null;
    bridge.userData.assemble(1);
    toys.forEach((toy,i)=>toy.visible=show[i]);connect();
    btn.classList.remove('running');
    btn.querySelector('span').textContent='重放搭建';
    refresh();
  }
  function start(bridge,road,span=[0,1],replay=false){
    finish();
    const [from,to]=span,run=Math.abs(to-from)*road.length;
    if(run<.5)return;
    const duration=replay?2600:Math.min(1850,540+Math.sqrt(run)*105);
    const show=toys.map(t=>t.visible);
    const trainEnd=Math.min(Math.max(5.1,road.release+1.4),road.length-.55);
    if(Math.min(from,to)*road.length<=trainEnd+1&&Math.max(from,to)*road.length>=trainEnd-5){
      for(const toy of toys)toy.visible=false;
      connect();
    }
    btn.classList.add('running');btn.querySelector('span').textContent='完成搭建';
    const begin=performance.now();
    pending={bridge,from,to,show,progress:0};
    function frame(now){
      const p=Math.max(0,Math.min(1,(now-begin)/duration));
      if(p>=1){finish();ping(673);return;}
      pending.progress=p;
      bridge.userData.assemble(p,from,to);
      refresh();
      pending.raf=requestAnimationFrame(frame);
    }
    frame(begin);
  }
  return {start,finish,get status(){
    if(!pending)return null;
    const {from,to,progress}=pending;
    return {from,to,progress};
  }};
}
