// MediaPipe HandLandmarker indices. The last chain closes the outline of the palm.
const chains = [[0,1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,16],[17,18,19,20],[0,5,9,13,17,0]];
const tips = new Set([4,8,12,16,20]);

function surface(canvas, preview) {
  const ctx=canvas.getContext('2d');
  function clear() {
    if (canvas.hidden) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    canvas.hidden=true;
  }
  function draw(frame,videoWidth,videoHeight) {
    canvas.hidden=false;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const ratio=Math.min(window.devicePixelRatio || 1,2.4);
    if (canvas.width!==Math.round(w*ratio) || canvas.height!==Math.round(h*ratio)) {
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    // Preview follows object-fit:contain. In the scene, preserve hand proportions while
    // letting the midpoint of the thumb and index finger reach the entire interaction area.
    const fit=Math.min(w/videoWidth,h/videoHeight);
    const handW=videoWidth*fit, handH=videoHeight*fit;
    if (preview && frame.sample) {
      const marginX=(w-handW)*.5, marginY=(h-handH)*.5;
      ctx.save();
      ctx.translate(marginX+handW,marginY);ctx.scale(-1,1);
      ctx.drawImage(frame.sample,0,0,handW,handH);
      ctx.restore();
    }
    const p=frame.landmarks;
    const left=preview ? (w-handW)*.5 : frame.x*w-(p[4].x+p[8].x)*.5*handW;
    const top=preview ? (h-handH)*.5 : frame.y*h-(p[4].y+p[8].y)*.5*handH;
    const points=p.map(v=>[left+v.x*handW,top+v.y*handH]);
    const scale=preview ? Math.max(.36,Math.min(.66,w/290)) : Math.max(.70,Math.min(1.12,w/910));
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    for (const [first,...rest] of chains) {
      ctx.moveTo(...points[first]);
      for (const index of rest) ctx.lineTo(...points[index]);
    }
    ctx.strokeStyle='#104836';ctx.lineWidth=4.7*scale;ctx.stroke();
    ctx.strokeStyle='#45f680';ctx.lineWidth=2.65*scale;ctx.stroke();
    for(let i=0;i<21;i++) {
      const [x,y]=points[i],pinching=frame.pinch && (i===4 || i===8);
      ctx.beginPath();ctx.arc(x,y,(pinching?5.0:tips.has(i)?3.95:2.9)*scale,0,Math.PI*2);
      ctx.fillStyle=pinching?'#f1ffad':tips.has(i)?'#a6ffc3':'#57fa91';ctx.fill();
      ctx.strokeStyle='#15553b';ctx.lineWidth=1.2*scale;ctx.stroke();
    }
    if (frame.pinch) {
      const a=points[4],b=points[8],cx=(a[0]+b[0])*.5,cy=(a[1]+b[1])*.5;
      ctx.beginPath();ctx.arc(cx,cy,Math.max(8*scale,Math.hypot(a[0]-b[0],a[1]-b[1])*.5+4*scale),0,Math.PI*2);
      ctx.strokeStyle='#26db70';ctx.lineWidth=1.8*scale;ctx.stroke();
    }
  }
  return {draw,clear};
}

export function createSkeleton(stageCanvas,previewCanvas,video) {
  const stage=surface(stageCanvas,false),preview=surface(previewCanvas,true);
  function clear(){stage.clear();preview.clear();}
  function draw(frame) {
    if (!frame?.landmarks || frame.landmarks.length!==21 || !video.videoWidth || !video.videoHeight) {clear();return;}
    stage.draw(frame,video.videoWidth,video.videoHeight);
    preview.draw(frame,video.videoWidth,video.videoHeight);
  }
  return {draw,clear};
}
