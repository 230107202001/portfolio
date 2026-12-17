// Render a high resolution botanical print directly from the current 3D scene.
export async function saveFlowerPrint({capture,specimen,count,tool,paperTile}) {
  const art=capture();
  const page=document.createElement('canvas');
  page.width=art.width;page.height=art.height;
  const w=page.width,h=page.height,ctx=page.getContext('2d');
  const base=Math.min(w,h),margin=base*.044,small=Math.round(base*.020);
  const wash=ctx.createRadialGradient(w*.34,h*.26,0,w*.44,h*.43,Math.max(w,h)*.8);
  wash.addColorStop(0,'#faf4e7');wash.addColorStop(.66,'#f2e9d6');wash.addColorStop(1,'#e8ddc9');
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.globalAlpha=.30;ctx.fillStyle=ctx.createPattern(paperTile,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();
  ctx.drawImage(art,0,0);
  const border=Math.max(1,base*.001);
  ctx.strokeStyle='#aa9e83';ctx.lineWidth=border;ctx.strokeRect(margin*.5,margin*.5,w-margin,h-margin);
  ctx.fillStyle='#24261e';ctx.textBaseline='top';
  ctx.font='600 '+Math.round(base*.073)+'px "Songti SC", "STSong", serif';
  ctx.fillText(specimen.name,margin*1.32,margin*1.35,w*.53);
  ctx.fillStyle='#655c49';ctx.font='italic '+Math.round(base*.033)+'px Baskerville, Georgia, serif';
  ctx.fillText(specimen.latin,margin*1.36,margin*1.35+base*.093,w*.55);
  const date=new Date();
  const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('.');
  ctx.font='500 '+small+'px "Songti SC", serif';
  ctx.textBaseline='bottom';ctx.fillStyle='#793e2c';ctx.fillText('拈花成画',margin*1.3,h-margin*.85);
  ctx.textAlign='right';ctx.fillStyle='#585745';
  const caption=tool==='harvest'?'青瓷盘 · '+count+' 瓣   /   '+day:day;
  ctx.fillText(caption,w-margin*1.3,h-margin*.85);
  const blob=await new Promise((resolve,reject)=>page.toBlob(result=>result?resolve(result):reject(new Error('PNG 编码失败')),'image/png'));
  const link=document.createElement('a'),url=URL.createObjectURL(blob);
  link.href=url;link.download=specimen.name+'-花笺-'+day+'.png';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
