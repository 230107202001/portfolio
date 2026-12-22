// Draw once per pencil. All markings and grain stay registered as the page moves.
export function pencil(canvas,color,label){
  const scale=3,w=224,h=34;
  canvas.width=w*scale;canvas.height=h*scale;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.scale(scale,scale);
  let seed=parseInt(color.slice(1),16)||127;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rgb=[seed>>16,seed>>8&255,seed&255];
  function tone(amt){
    return 'rgb('+rgb.map((v,i)=>Math.round(amt>0?v+([255,239,198][i]-v)*amt:v*(1+amt))).join(',')+')';
  }
  function wash(a,b,spots,sideways=false){
    const g=sideways?c.createLinearGradient(a,0,b,0):c.createLinearGradient(0,a,0,b);
    for(const [t,k] of spots)g.addColorStop(t,k);
    return g;
  }
  const paint=(p,k)=>{c.fillStyle=k;c.fill(new Path2D(p));};
  const line=(p,k,width=.4)=>{
    c.lineWidth=width;c.strokeStyle=k;c.stroke(new Path2D(p));
  };
  function grain(x,y,x2,y2,n,lo,hi,bright,dark,jitter){
    for(let i=0;i<n;i++){
      const u=x+(x2-x)*rand(),v=y+(y2-y)*rand();
      const d=lo+(hi-lo)*rand();
      c.globalAlpha=.1+.8*rand();
      line('M'+u+' '+v+' l'+d+' '+(jitter*(rand()-.5)),rand()>.48?bright:dark,.13+rand()*.57);
    }
    c.globalAlpha=1;
  }
  const silhouette=new Path2D('M4 .22 L164 .22 L170 1.2 L181.5 4.42 L185 5.68 L205.9 11.63 L216 14.45 Q223.85 16 223.86 17 Q224 18.15 218.2 19.9 L208.4 22.7 L188 28.1 L172.4 32.32 L165.2 33.8 L4 33.8 Q.15 33.6 .15 30 L.15 4 Q.25 .25 4 .22 Z');
  c.save();c.clip(silhouette);
  // Exposed cedar with several blade planes and small splits at the sharpened end.
  c.fillStyle=wash(0,34,[[0,'#e9a261'],[.16,'#ffcb84'],[.28,'#f4b86f'],[.49,'#ffcf8a'],[.6,'#e4a060'],[.76,'#db8d4d'],[.93,'#9a552c'],[1,'#6a321c']]);
  c.fillRect(152,0,72,34);
  paint('M157 9 L166.2 0 L208 11 L217 16 Z','#fff2c465');
  paint('M159 8.3 L206 13.2 L216 17.3 L195 16.2 L177 12.8 Z','#fbe4b97c');
  paint('M152 14.3 L186 14.7 L214 17.4 L196 19.1 L174 20.3 L161 20 Z','#ffd69d7d');
  paint('M160 26 L195 21.4 L214 18.6 L168 32 Z','#8a411b40');
  line('M168 5 L206 13.4 M164 10.5 L185 13.8 M161 21 L204 18.7 M173 26 L199 20.9','#93502480',.33);
  grain(158,0,210,34,540,.65,14,'#fffadb87','#82351c58',.66);
  grain(159,1,210,34,65,3,11,'#fff8d783','#5a301949',5.3);
  const lead='M202.1 10.2 Q200.4 13 202.4 14.8 Q199.9 17.5 202.9 19.4 L202 21.5 L204.1 24.4 L226 24 L226 9Z';
  paint(lead,wash(10,24,[[0,tone(-.08)],[.26,tone(.27)],[.29,tone(.16)],[.6,tone(.025)],[.68,tone(-.12)],[1,tone(-.57)]]));
  line('M204 14 L220 16.5','#fff6d56e',.65);
  line('M204.6 23.1 L223.7 17.8',tone(-.48),1.4);
  // The lacquer chips along three separate facets. The broad centre carries the foil.
  const body=new Path2D('M-1 -1 L167 -1 Q159 2.6 166 6 L168 6.6 L169 7.1 Q161 9.7 161.9 14.3 L161.1 14.8 Q160.7 21.1 168.1 24.45 L167.35 25.2 L169.8 26.35 Q160 30 165.3 35 L-1 36Z');
  c.save();c.clip(body);
  c.fillStyle=wash(0,34,[
    [0,tone(-.32)],[.019,tone(.16)],[.049,tone(.525)],[.073,tone(.365)],[.18,tone(.16)],
    [.191,tone(.32)],[.207,tone(.08)],[.47,tone(.003)],[.69,tone(-.055)],
    [.722,tone(.065)],[.735,tone(-.245)],[.89,tone(-.415)],[.967,tone(-.49)],[1,tone(-.32)]
  ]);
  c.fillRect(0,0,172,34);
  c.fillStyle=wash(0,171,[[0,'#16070095'],[.012,'#15070f66'],[.023,'#fdffd326'],[.06,'#fcffe000'],[.62,'#ffcca411'],[.934,'#32250e15'],[1,'#361e113c']],true);
  c.fillRect(0,0,172,34);
  grain(0,0,169,34,820,.4,21,'#ffffe234','#28120843',.5);
  grain(0,0,167,34,125,.3,2,'#ffe6a07e','#230a0861',1.3);
  grain(0,.25,169,2.25,130,.7,9,'#fff9c295','#4717074c',.32);
  line('M.3 5.5 L2.6 6.3 L167.1 6.36 M2.5 24.3 L167 24.65','#ffd4a783',.42);
  // Narrow bands along the rounded cap.
  const gold=wash(0,34,[[0,'#67462d'],[.11,'#ffefb8'],[.19,'#f0c685'],[.21,'#fff1bc'],[.56,'#ffd47c'],[.69,'#ebbf74'],[.73,'#fff5b7'],[.742,'#b27936'],[.93,'#734720'],[1,'#d29956']]);
  for(const [x,b] of [[13,2.1],[17.7,.7],[147,.65]]){
    line('M'+(x+1)+' 0 q-1.7 16 0 34','#1a0e1455',b+.35);
    line('M'+x+' 0 q-1.5 16 0 34',gold,b);
  }
  c.restore();
  c.strokeStyle='#421a094a';c.lineWidth=.65;c.stroke(body);
  c.strokeStyle='#32150467';c.lineWidth=1.2;c.stroke(silhouette);
  const foil=wash(7,25,[[0,'#ffe5a2'],[.34,'#fff5d2'],[.7,'#ffebba'],[1,'#efb66c']]);
  // Tiny die-stamped pictogram matching each tool.
  const icon=label.includes('船')?'M27 16.5 L45 16.5 L40 21 L31 21 Z M32 15 L36 10 L40 15':label.includes('风')?'M27 13 H39 C45 13 44 7.7 39 10 M25 16 H44 M30 19 H37 C44 19 42 24 38 22':'M26 20 Q29 20 32 13 Q35 6 39 14 T46 14 M34 12 V21 M39 15 V21';
  line(icon,'#42190ba1',1.78);line(icon,foil,1.28);
  line('M54 15.5 L61 15.5 M121 15.5 L128 15.5',gold,.85);
  c.textAlign='center';c.textBaseline='middle';
  c.font='700 15.8px "Songti SC","PingFang SC",serif';
  const run=Array.from(label),pitch=Math.min(20,58/run.length);
  run.forEach((ch,i)=>{
    const x=91+(i-(run.length-1)/2)*pitch;
    c.fillStyle='#37120cd6';c.fillText(ch,x+.32,15.75,pitch);
    c.fillStyle=foil;c.fillText(ch,x,14.9,pitch);
  });
  grain(23,7,133,24,270,.3,1.2,'#ffdaa03b','#5a210f6a',.55);
  c.restore();
  const img=c.getImageData(0,0,canvas.width,canvas.height),d=img.data;
  for(let i=0;i<d.length;i+=4){
    if(!d[i+3])continue;
    const f=(rand()+rand()-1)*((i/4%canvas.width)>160*scale?34:20);
    d[i]+=f;d[i+1]+=f;d[i+2]+=f;
  }
  c.putImageData(img,0,0);
  c.setTransform(1,0,0,1,0,0);
}
