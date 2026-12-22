import {marks} from '../src/bells.js';

const {sin,cos,PI,abs,hypot,round,min,max,atan2}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
export const lake=([x,y])=>[(x-801)/21.36,(y-571)/6.05];
export const water=([x,z])=>[801+x*21.36,571+z*6.05];
export function artist(canvas){
  const c=canvas.getContext('2d');c.scale(2,2);c.lineJoin=c.lineCap='round';
  let seed=0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const jitter=()=>rand()+rand()-1;
  const black='#302820',red='#b73722',sepia='#624528';
  function line(pts,hue=black,w=1,spread=.7,n=3,alpha=.75){
    if(!pts.length)return;
    c.save();c.strokeStyle=hue;
    for(let j=0;j<n;j++){
      c.beginPath();
      c.globalAlpha=alpha*(.54+rand()*.46);
      c.lineWidth=w*(.55+rand()*.56);
      const [x,y]=pts[0];
      c.moveTo(x+jitter()*spread,y+jitter()*spread);
      for(let i=1;i<pts.length;i++){
        const [x,y]=pts[i-1],[ex,ey]=pts[i];
        const L=max(1,round(hypot(ex-x,ey-y)/10));
        for(let k=1;k<=L;k++)c.lineTo(x+(ex-x)*k/L+jitter()*spread,y+(ey-y)*k/L+jitter()*spread);
      }
      c.stroke();
    }
    c.restore();
  }
  function patch(pts,color){
    c.beginPath();for(const pt of pts)c.lineTo(...pt);c.closePath();c.fillStyle=color;c.fill();
  }
  function shore(mark){
    const [x,z]=water([mark.x,mark.z]);
    line([[x-130,z+21],[x-60,z+18],[x-25,z+20],[x+58,z+17],[x+101,z+18]],'#f6ffff',2.1,1.4,3);
    for(let i=0;i<24;i++){
      const a=rand()*PI*2;const px=x+95*cos(a),py=z+18+sin(a)*14;
      line([[px-12,py+1],[px+rand()*25,py]],i%3?'#1a5b7d':'#ffffff',1.1,1,2,.65);
    }
  }
  function journey(){
    for(const [i,p] of marks.entries()){
      const [x,y]=water(p);
      c.save();c.translate(x,y);
      c.beginPath();c.ellipse(2,2,19,5,0,0,PI*2);c.fillStyle='#104a7970';c.fill();
      c.beginPath();c.ellipse(0,0,14,3,0,0,PI*2);c.fillStyle='#faf1d1';c.fill();
      patch([[-9,-6],[-6,-16],[0,-19],[6,-16],[9,-6],[12,-3],[-12,-3]],'#d34121');
      line([[-9,-6],[9,-6]],'#ffbf49',2.8,.8);
      line([[-5,-11],[-4,-15]],'#ffbd7e',2.3,.7);
      line([[0,-19],[0,-24]],'#553925',2,1);
      line([[-24,4],[-14,5],[18,6]],'#f4f6db',1.5,1.1);c.restore();
    }
  }
  function arrow(a,b,hue=red){
    const q=atan2(b[1]-a[1],b[0]-a[0]);
    const heads=[q+.53,q-.53].map(alpha=>[b[0]-24*cos(alpha),b[1]-24*sin(alpha)]);
    line([a,b,...[heads[0],b,heads[1]]],'#fff9d9',7,1.3,3,.89);
    line([a,b,heads[0],b,heads[1]],hue,2.5,1.3,3,.96);
  }
  function clear(){seed=451;c.clearRect(0,0,1586,992);}
  function show(state,tool){
    clear();
    if(tool!=='rail'){
      journey();
      if(state.boat)shore(state.boat);
      if(state.wind)arrow(state.wind[0],state.wind.at(-1),'#1a7051');
    }
  }
  function stroke(a,b,tool){
    line([a,b],tool==='boat'?'#f9f3d6':tool==='wind'?'#fcfbd5':'#382a21',6,1.6,2,.77);
    line([a,b],tool==='boat'?'#0a467a':tool==='wind'?'#195840':red,2.6,1.2,4,.84);
  }
  return {show,stroke};
}
