// Small ink plates for the three pages of the track manual. Each section
// carries a projected centre and half-gauge, so the ties rotate with the rail.
export function moduleSketch(canvas,kind){
  const {sin,cos,PI}=Math,tau=PI*2;
  const ink='#4b3024',red='#ba3421',blue='#125666',brass='#f3b43d',paper='#fff0cb';
  canvas.width=640;canvas.height=352;
  const c=canvas.getContext('2d');c.scale(4,4);c.lineCap=c.lineJoin='round';
  const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  function stroke(pts,color,width,dash=[]){
    c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));
    c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([]);
  }
  function circle([x,y],r,color,border){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
    if(border){c.lineWidth=.82;c.strokeStyle=border;c.stroke();}
  }
  function arrow(x,y,rx,ry,a,b){
    const points=series(32,t=>[x+rx*cos(a+(b-a)*t),y+ry*sin(a+(b-a)*t)]);
    stroke(points,paper,3.3);stroke(points,blue,1.65);
    const [u,v]=points.at(-1),dx=u-points.at(-3)[0],dy=v-points.at(-3)[1];
    c.save();c.translate(u,v);c.rotate(Math.atan2(dy,dx));
    c.beginPath();c.moveTo(3,0);c.lineTo(-4,-3);c.lineTo(-2.9,0);c.lineTo(-4,3);c.closePath();
    c.fillStyle=blue;c.fill();c.restore();
  }
  function axis(a,b){
    stroke([a,b],'#27596499',.75,[6,2,1,2]);
    for(const [x,y] of [a,b])stroke([[x-2,y+2],[x+2,y-2]],blue,.7);
  }
  function foot(x,y,h,lean){
    const top=[x,y],bottom=[x+lean,h];
    stroke([top,bottom],ink,3.6);stroke([top,bottom],'#d69a43',2.1);
    stroke([[bottom[0]-3,h],[bottom[0]+3,h]],blue,2.8);
    stroke([[bottom[0]-4,h+2],[bottom[0]+5,h+2]],ink,.6);
  }
  // Fine longitudinal scratches and tiny registration errors distinguish
  // the draughtsman's red pencil from the thinner construction lines.
  function rails(n,f){
    const gauge=([x,y,dx,dy],s)=>[x+dx*s,y+dy*s];
    const samples=series(n*5,f);
    const rail=(s)=>samples.map((p,i)=>{
      const [x,y]=gauge(p,s);
      return [x+.14*sin(i*.79+s),y+.16*cos(i*.43+s)];
    });
    const back=rail(-1),front=rail(1);
    c.beginPath();
    for(const [x,y] of [...back,...front.slice().reverse()])c.lineTo(x,y);
    c.fillStyle='#ffe6ad9c';c.fill();
    const draw=r=>{
      stroke(r,ink,3.65);stroke(r,red,2.62);
      stroke(r.map(([x,y])=>[x+.15,y-.64]),'#ff9772',.62);
    };
    draw(back);
    for(let i=0;i<=n;i++){
      const q=f(i/n),a=gauge(q,-1.08),b=gauge(q,1.08);
      stroke([a,b],ink,2.5);
      stroke([a,b],i%4?'#efb35f':'#ffda74',1.35);
    }
    draw(front);
    for(let i=0;i<=n;i+=4)circle(gauge(f(i/n),1),.79,brass);
  }
  function terminal(p){
    for(const s of [-1,1]){
      const [x,y,dx,dy]=p;
      circle([x+s*dx,y+s*dy],2.25,brass,ink);
      circle([x+s*dx-.3,y+s*dy-.3],.8,paper);
    }
  }
  if(kind==='loop'){
    axis([78,4],[78,82]);axis([33,47],[123,40]);
    axis([9,79],[150,70]);
    foot(22,69,77,-1);foot(129,67,75,2);
    const entry=t=>[12+57*t,70-4*t,-5,3.6];
    const loop=t=>[69+21*t+30*sin(tau*t),39+27*cos(tau*t)+5*t-2.5*sin(tau*t),-5,3.6];
    const exit=t=>[90+55*t,71-4*t,-5,3.6];
    rails(9,entry);rails(28,loop);rails(9,exit);
    terminal(entry(0));terminal(exit(1));
    arrow(79,41,14,15,.52,-2.65);
  }else if(kind==='helix'){
    axis([80,4],[80,80]);axis([14,38],[146,38]);
    const entry=t=>[14+66*t,73-6*t,-1,3.1];
    const coil=t=>{
      const a=tau*t,r=50;
      return [80+r*sin(a),51-34*t+16*cos(a),8.7*sin(a),3.1*cos(a)];
    };
    const exit=t=>[80+65*t,33-7*t,0,3.1];
    stroke(series(64,t=>[80+50*sin(tau*t),60+16*cos(tau*t)]),'#77553999',.9,[3,3]);
    foot(31,25,61,-3);foot(130,42,61,2);foot(109,30,54,2);
    rails(10,entry);rails(16,t=>coil(.5+.5*t));rails(16,t=>coil(.5*t));rails(10,exit);
    terminal(entry(0));terminal(exit(1));
    arrow(78,49,26,8,2.8,.23);
  }else if(kind==='roll'){
    axis([7,54],[154,35]);axis([79,9],[79,81]);
    const twist=t=>{
      const a=tau*t;
      return [15+130*t,55-19*t-4*sin(PI*t),-5*cos(a),5*cos(a)+13*sin(a)];
    };
    foot(25,56,72,-1);foot(137,39,57,2);
    axis([12,76],[149,57]);
    rails(24,twist);
    terminal(twist(0));terminal(twist(1));
    arrow(80,43,13,29,-2.55,1.9);
  }
}
