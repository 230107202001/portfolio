import {marks} from './bells.js';
const ctx=document.getElementById('route').getContext('2d');
const cream='#fff9e9',red='#d14227',ink='#193447';
function dot(x,y,color,r){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;
  ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=cream;ctx.stroke();
}
function map(track){
  const n=track.profile.length;
  const xy=i=>[12+288*i/n,114-track.profile[i%n].y*7.2];
  const split=track.profile.findIndex(p=>p.auto);
  ctx.lineJoin=ctx.lineCap='round';
  for(const [a,b,col] of [[0,split,ink],[split,n,'#698f94']]){
    ctx.beginPath();
    for(let i=a;i<=b;i++)ctx.lineTo(...xy(i));
    ctx.lineWidth=5;ctx.strokeStyle=col;ctx.stroke();
    ctx.lineTo(xy(b)[0],114);ctx.lineTo(xy(a)[0],114);ctx.fillStyle=col+'17';ctx.fill();
  }
  const i=track.distance*n/track.length;
  dot(12+288*i/n,114-track.at().y*7.2,red,10);
}
function compass(sailing,bells){
  ctx.translate(156,64);ctx.scale(1.28,1);
  ctx.beginPath();ctx.ellipse(0,0,94,60,0,0,2*Math.PI);
  ctx.fillStyle='#a7e1e1';ctx.fill();
  ctx.lineWidth=3;ctx.strokeStyle='#489899';ctx.stroke();
  marks.forEach(([x,z],i)=>dot(x*3.18,z*3.18,bells.lit(i)?'#f9b72f':red,6));
  ctx.translate(sailing.pos.x*3.18,sailing.pos.z*3.18);
  ctx.rotate(sailing.angle);
  ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();
  ctx.fillStyle=ink;ctx.fill();ctx.strokeStyle=cream;ctx.stroke();
}
export function drawRoute(track,sailing,bells){
  ctx.clearRect(0,0,312,128);ctx.save();
  if(track)map(track);else compass(sailing,bells);
  ctx.restore();
}
