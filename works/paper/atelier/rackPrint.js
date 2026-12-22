// Original pen-and-ink drawings, spruce tool panel, and contact shadows for
// the workshop wall. Rasterise just once, at the scale of the closest ride.
import * as T from 'three';

const {PI,sin,cos}=Math;
const TAU=2*PI;
const dice=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  return el.getContext('2d');
}
function map(c){
  const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}
function line(c,x,y,u,v,col,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function ellipse(c,x,y,a,b,col,w=2){
  c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function path(c,d,col,w=2){
  c.strokeStyle=col;c.lineWidth=w;c.stroke(new Path2D(d));
}
function text(c,a,x,y,size,col,face='Georgia,serif'){
  c.fillStyle=col;c.font='bold '+size+'px '+face;c.fillText(a,x,y);
}
function rollerDiagram(c,ink,red){
  text(c,'06',50,92,42,red);
  text(c,'LOOP  /  SIDE ELEVATION',126,79,18,ink,'monospace');
  text(c,'1 : 24',632,79,18,ink,'monospace');
  line(c,112,50,112,91,ink,2);
  line(c,44,106,724,106,ink,2);
  c.setLineDash([8,6]);
  for(const x of [60,219,346,473,697])line(c,x,134,x,419,ink+'94',1.8);
  for(const y of [159,280,401])line(c,54,y,703,y,ink+'94',1.8);
  c.setLineDash([]);
  // A vertical loop on timber trestles, with a dimensioned turn at right.
  for(const sign of [-1,1]){
    c.save();c.translate(346,280);c.scale(sign,1);
    for(const t of [0,.28,.56,.84,1.12]){
      const z=cos(t)*127,h=sin(t)*121;
      line(c,z,h,z+12,151,ink,3);
      line(c,z,h,z-12,151,ink,3);
      line(c,z-14,151,z+14,151,ink,5);
    }
    c.restore();
  }
  path(c,'M49 273 Q140 316 213 367T346 394 C524 394 502 139 343 151 C176 164 188 390 346 401 C504 411 564 265 714 339',ink,6);
  path(c,'M49 288 Q140 334 213 381T346 408 C540 408 520 125 343 137 C159 151 171 405 346 415 C504 425 564 279 714 353',ink,3);
  for(let i=0;i<54;i++){
    const a=TAU*i/54;
    line(c,346+124*cos(a),275+122*sin(a),346+144*cos(a),275+142*sin(a),ink,2.2);
  }
  for(const [x,y] of [[68,293],[114,319],[159,347],[509,370],[568,339],[636,328],[702,346]]){
    line(c,x,y,x-9,432,ink,3);line(c,x,y,x+9,432,ink,3);
    line(c,x-13,432,x+13,432,ink,4);
  }
  line(c,44,433,720,433,ink,2);
  path(c,'M80 259 Q162 296 201 334l-4-19m4 19-21-4M311 122 Q188 144 183 249l-11-23m11 23 18-19',red,4);
  path(c,'M220 450v30m0-15h253m0-15v30m-242-22-11 7 11 7m231-14 11 7-11 7',ink,2);
  text(c,'Ø  8.4',319,489,16,ink,'monospace');
  ellipse(c,346,276,89,88,red+'ba',2);
  line(c,346,276,399,207,red,2);
  text(c,'R 4.2',353,257,17,red);
  c.save();c.translate(607,202);c.rotate(-.27);
  path(c,'M-65 13h122l18-34H37v12H13v-15h-33v14h-18v-13h-32z',red,6);
  for(const x of [-45,0,45]){
    ellipse(c,x,27,10,10,ink,4);
    ellipse(c,x,27,4,4,ink,2);
  }
  c.restore();
  text(c,'T.06',636,477,23,red);
  c.strokeStyle=red;c.lineWidth=3;c.strokeRect(626,451,76,35);
}
function gear(c,x,y,r,n,ink){
  c.save();c.translate(x,y);
  const tooth=new Path2D();
  for(let i=0;i<n;i++){
    for(const [a,k] of [[0,.9],[.18,1],[.6,1],[.75,.9]]){
      const t=TAU*(i+a)/n;
      tooth.lineTo(k*r*cos(t),k*r*sin(t));
    }
  }
  tooth.closePath();c.strokeStyle=ink;c.lineWidth=5;c.stroke(tooth);
  for(const k of [.14,.22,.76,.81])ellipse(c,0,0,r*k,r*k,ink,3);
  for(let i=0;i<6;i++){
    c.rotate(TAU/6);
    for(const s of [-1,1])line(c,.22*r,s*.058*r,.76*r,s*.058*r,ink,3);
  }
  c.restore();
}
function gearing(c,ink,red){
  text(c,'B — 07',54,83,29,ink);
  text(c,'WINDING   GEAR',488,82,24,ink,'monospace');
  line(c,44,99,724,99,ink,2);
  gear(c,247,299,164,28,ink);
  gear(c,463,181,94,16,ink);
  gear(c,463,181,38,10,ink);
  path(c,'M66 300h381M247 118v361M463 71v265M342 182h239M323 253l290 151h87',red,2.4);
  line(c,247,299,463,181,red,3);
  ellipse(c,247,299,48,48,red,4);
  text(c,'24 T',606,390,26,red,'monospace');
  for(let i=0;i<6;i++)line(c,538,228+i*15,682+22*cos(i*2),228+i*15,ink,2);
}
export function drawing(blue){
  const c=canvas(768,528),rand=dice(17365);
  c.lineCap=c.lineJoin='round';
  const ink=blue?'#e4eee2':'#293942',red=blue?'#ffc590':'#aa3827';
  const wash=c.createLinearGradient(0,0,470,560);
  const hues=blue?['#3d6b74','#16425c','#194961','#133848']:['#ae824f','#f0d8a0','#f0deb5','#c69865'];
  [0,.16,.76,1].forEach((v,i)=>wash.addColorStop(v,hues[i]));
  c.fillStyle=wash;c.fillRect(0,0,768,528);
  for(let i=0;i<3600;i++){
    c.fillStyle=i%2?'#fff3ab29':'#35160714';
    c.fillRect(rand()*768,rand()*528,rand()*6+.5,rand()*1.8+.65);
  }
  for(let x=24;x<747;x+=18)line(c,x,24,x,504,ink+'22',.8);
  for(let y=24;y<505;y+=18)line(c,24,y,744,y,ink+'22',.8);
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(24,24,720,480);
  if(blue)gearing(c,ink,red);else rollerDiagram(c,ink,red);
  for(const x of [196,381,574]){
    const crease=c.createLinearGradient(x-10,0,x+12,0);
    crease.addColorStop(0,'#35281300');crease.addColorStop(.43,'#3528132f');
    crease.addColorStop(.44,'#ffedbf42');crease.addColorStop(1,'#fff2c600');
    c.fillStyle=crease;c.fillRect(x-10,0,22,528);
  }
  // Rubber stamps, rubbed ink, and a faded ring from the workbench.
  for(let i=0;i<3;i++)ellipse(c,684+i,537,73+i,69+i,'#60260719',1+rand()*4);
  for(const [x,y] of [[0,0],[.84*768,530],[165,0],[590,519]]){
    const g=c.createRadialGradient(x,y,4,x,y,64);
    g.addColorStop(0,'#78350646');g.addColorStop(1,'#78350600');
    c.fillStyle=g;c.fillRect(x-65,y-65,130,130);
  }
  return map(c);
}

// Shade in the negative spaces between real tools. This retains the soft
// shadow around each peg without another shadow-casting light or render pass.
export function backboard(bins){
  const W=1536,H=672,scale=W/50;
  const c=canvas(W,H),silhouette=canvas(W,H),rand=dice(17182);
  for(let j=0;j<5;j++){
    const y=j*H/5;
    const stain=c.createLinearGradient(0,y,0,y+H/5);
    for(const [k,col] of [[0,'#432416'],[.014,'#b48150'],[.06,'#9b6037'],[.64,'#a46a3e'],[.97,'#905532'],[1,'#482318']])stain.addColorStop(k,col);
    c.fillStyle=stain;c.fillRect(0,y,W,H/5+1);
    c.fillStyle=j%2?'#58190712':'#ffedc40b';c.fillRect(0,y,W,H/5);
    const knot=rand()*W;
    for(let i=0;i<470;i++){
      const x=rand()*W-160,v=y+1+rand()*(H/5-2),d=rand()*404;
      c.beginPath();c.moveTo(x,v);
      const dy=(v-y-63)*Math.exp(-((v-y-63)**2)/348);
      for(let z=x;z<x+d;z+=12){
        const g=1.4*dy*Math.exp(-((z-knot)**2)/6000);
        c.lineTo(z,v+sin(v*.16+z*.024)*1.3+sin(z*.0042)*.68+g);
      }
      c.strokeStyle=i%3?'#46190a2a':'#f8c7863a';c.lineWidth=.3+rand()*1.45;c.stroke();
    }
    for(let k=0;k<6;k++)ellipse(c,knot,y+63,5+4*k,1+.96*k,'#3d130e55',.62+rand()*1.35);
  }
  for(let i=0;i<2600;i++){
    const x=rand()*W,y=rand()*H;
    line(c,x,y,x+rand()**4*22,y+(rand()-.5)*8,i%3?'#30170d2b':'#f5e29743',.36+rand());
  }
  // Stamp only front-facing triangles in a temporary silhouette. All
  // projection and grain generation runs at load time.
  silhouette.setTransform(scale,0,0,-H/22,23.5*scale,28*H/22);
  silhouette.fillStyle='#210f08';silhouette.beginPath();
  for(const {position:p,index:ids} of bins){
    for(let j=0;j<ids.length;j+=3){
      const a=ids[j]*3,b=ids[j+1]*3,d=ids[j+2]*3;
      if((p[b]-p[a])*(p[d+1]-p[a+1])-(p[d]-p[a])*(p[b+1]-p[a+1])<.001)continue;
      silhouette.moveTo(p[a],p[a+1]);silhouette.lineTo(p[b],p[b+1]);silhouette.lineTo(p[d],p[d+1]);
      silhouette.closePath();
    }
  }
  silhouette.fill();
  for(const [x,y,r,a] of [[13,18,12,.62],[2,5,6,.7]]){
    c.globalAlpha=a;c.filter='blur('+r+'px)';c.drawImage(silhouette.canvas,x,y);
  }
  c.filter='none';c.globalAlpha=1;
  const shadow=c.createLinearGradient(0,0,0,H);
  for(const [k,col] of [[0,'#180d08eb'],[.09,'#180d0835'],[.40,'#180d080d'],[.90,'#180d0842'],[1,'#180d0890']])shadow.addColorStop(k,col);
  c.fillStyle=shadow;c.fillRect(0,0,W,H);
  const vignette=c.createRadialGradient(500,200,105,635,300,810);
  vignette.addColorStop(0,'#fff4c912');vignette.addColorStop(1,'#411d0c82');
  c.fillStyle=vignette;c.fillRect(0,0,W,H);
  return map(c);
}

export function toolFinish(){
  const c=canvas(256,256),rand=dice(927);
  c.fillStyle='#f0eee6';c.fillRect(0,0,256,256);
  const sheen=c.createLinearGradient(0,0,220,44);
  for(const [k,col] of [[0,'#fffde6ad'],[.23,'#fffdef04'],[.40,'#5d6c7352'],[.48,'#6463642d'],[.53,'#fffdeae6'],[.70,'#e4e4e402'],[.82,'#42372a2d'],[1,'#fff3d72c']])sheen.addColorStop(k,col);
  c.fillStyle=sheen;c.fillRect(0,0,256,256);
  for(let j=0;j<1040;j++){
    const x=rand()*274-24,y=rand()*256;
    line(c,x,y,x+rand()*68,y+(rand()-.5)*3,j%3?'#fff8cf53':'#50331c2f',rand()*1.2);
  }
  const t=map(c);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;return t;
}
