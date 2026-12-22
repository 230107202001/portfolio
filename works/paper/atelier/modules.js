// Local coordinates are forward, height, right. The three coordinates stay
// compatible with the pencil editor. Extra frame hints live on new nodes only.
const {PI,sin,cos,hypot,max,min,ceil,sqrt,abs}=Math;
const tau=2*PI, rise=4.2;
const smooth=t=>t*t*(3-2*t);
const easeTurn=t=>t-sin(tau*t)/tau;
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);

// Short ease-in/out, nearly constant angular speed for most of a barrel roll.
function turn(t){
  const a=.18,u=min(t,1-t);
  const distance=u<a ? .5*(u-a/PI*sin(PI*u/a)) : u-a*.5;
  return t<=.5 ? distance/(1-a) : 1-distance/(1-a);
}

export function attach(nodes,kind,opts={}){
  if(!Array.isArray(nodes)||nodes.length<2||!nodes.every(valid))return {error:'请先画一段轨道'};
  if(!['loop','helix','roll'].includes(kind))return {error:'请选择一种轨道结构'};
  const {atStart=false,mirror=false,size=1,down=false}=opts;
  if(!Number.isFinite(size)||size<.85||size>1.15)return {error:'请重新选择尺寸'};
  const origin=nodes.at(atStart?0:-1),near=nodes.at(atStart?1:-2);
  const dx=origin[0]-near[0],dz=origin[2]-near[2],flat=hypot(dx,dz);
  const slope=(origin[1]-near[1])/flat;
  if(flat<.001||abs(slope)>1.2)return {error:'接点太陡，先把末段调平'};
  const fx=dx/flat,fz=dz/flat,sign=atStart?-1:1,hand=mirror?-1:1;
  const added=[];
  function add(x,y,z,heading=0,roll=0){
    const p=[origin[0]+fx*x-fz*z,y,origin[2]+fz*x+fx*z];
    const a=sign*cos(heading),b=sign*sin(heading);
    // A loop keeps its entry lateral even when going backwards over the top.
    p.part={kind,side:[-fz*a-fx*b,0,fx*a-fz*b],roll};
    added.push(p);
  }
  function span(length,fn,spacing=.34){
    const n=ceil(length/spacing);
    for(let i=1;i<=n;i++)fn(i/n);
  }

  // Fade the existing grade to zero before the special piece. A low entrance
  // gets a longer smooth ramp to give an upside-down car room above the sheet.
  const y0=origin[1],ramp=kind==='roll'?max(0,3.55-y0):0;
  const lead=max(2.2+abs(slope)*2.5,sqrt(16*ramp)+abs(slope)*2);
  const level=max(y0+.5*lead*slope,kind==='roll'?3.55:1.15);
  const startRoll=kind==='roll'&&atStart?hand*tau:0;
  span(lead,t=>{
    const y=y0+(level-y0)*smooth(t)+slope*lead*t*(1-t)**2;
    add(lead*t,y,0,0,startRoll);
  });
  let run,lateral=0,exit=level;
  if(kind==='loop'){
    // Integrate the rotating tangent with radius R(1 + e*cos(a)).
    // Broad feet, a tighter crown and a sideways offset clear the entry.
    const r=4.2*size,e=.20,steps=4*ceil(tau*r/(4*.37));
    lateral=hand*2.8;
    for(let j=1;j<=steps;j++){
      const t=j/steps,a=tau*t;
      add(lead+r*(sin(a)+e*(a*.5+sin(2*a)*.25)),
        level+r*(1-cos(a)+e*.5*sin(a)**2),lateral*easeTurn(t));
    }
    run=lead+PI*e*r;
  }else if(kind==='helix'){
    const r=4.8*size,dy=sign*(down?-rise:rise);
    span(tau*r,t=>{
      const a=tau*t;
      add(lead+r*sin(a),level+dy*easeTurn(t),hand*r*(1-cos(a)),hand*a);
    });
    run=lead;exit+=dy;
  }else{
    const length=12.4*size;
    span(length,t=>add(lead+length*t,level+.38*(1-cos(tau*t)),0,0,
      hand*tau*turn(atStart?1-t:t)),.27);
    run=lead+length;
  }
  // Keep a tangent for the next pencil stroke. A reversed build must have
  // the same direction and end roll as one constructed in travel order.
  const tail=kind==='roll'?1:1.2;
  span(tail,t=>add(run+tail*t,exit,lateral,0,kind==='roll'&&!atStart?hand*tau:0));
  if(added.some(([,y])=>y>12.5))return {error:'超出限高，降低接点或缩小结构'};
  if(added.some(([,y])=>y<1.15))return {error:'会穿过纸面，请抬高接点或换方向'};
  if(added.some(([x,,z])=>nodes.outside?abs(x)>39||z< -19||z>31:abs(x)>22||z< -18||z>14))return {error:'超出画纸，试试换端、镜像或缩小'};
  const start=atStart?0:nodes.length;
  return {nodes:atStart?added.reverse().concat(nodes):nodes.concat(added),start,end:start+added.length-1};
}

// Build a self-contained, centered example with a straight station at both
// ends. The examples use exactly the same geometry as user-installed parts.
export function sample(kind,opts={}){
  const y=kind==='helix'&&opts.down?1.8+rise:1.8;
  const approach=Array.from({length:21},(_,i)=>[-12+.4*i,y,0]);
  const result=attach(approach,kind,{...opts,atStart:false});
  if(result.error)throw new Error(result.error);
  const line=result.nodes,[x1,y1,z1]=line.at(-1);
  for(let j=1;j<=20;j++)line.push([x1+.4*j,y1,z1]);
  for(const [axis,center] of [[0,0],[2,-2]]){
    const a=line.map(p=>p[axis]),shift=center-(min(...a)+max(...a))/2;
    for(const p of line)p[axis]+=shift;
  }
  return line;
}

// A single ticket for all three rides. The loop leaves the entry lane,
// the roll brings the train onto the raised straight and the helix climbs
// away from both. It uses the exact same pieces as the field guide.
export function combination(){
  let nodes=Array.from({length:17},(_,i)=>[-20.6+i*.4,1.8,-8.1]);
  for(const kind of ['loop','roll','helix']){
    const result=attach(nodes,kind);
    if(result.error)throw new Error(result.error);
    nodes=result.nodes;
  }
  const [x,y,z]=nodes.at(-1);
  for(let j=1;j<=15;j++)nodes.push([x+j*.4,y,z]);
  return nodes;
}
