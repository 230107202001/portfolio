import { tissue } from './veins.js';
import * as THREE from 'three';

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = value => new THREE.Color(value);
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

function randomSource(seed) {
  return () => {
    seed |= 0;
    seed = seed + 0x6D2B79F5 | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

function newCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function surfaceTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const petalTissues = [tissue(7542,0),tissue(9031,1)];

function petalMaps() {
  const images = new Map();
  function baseTexture(image, colored) {
    if (!images.has(image)) {
      const tex=new THREE.Texture(image);
      tex.colorSpace=colored ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.anisotropy=8;tex.needsUpdate=true;
      images.set(image,tex);
    }
    return images.get(image);
  }
  return Array.from({length: 8}, (_, i) => {
    const reverse = i % 4 > 1;
    const active = petalTissues[i % 2];
    function map(image, colored) {
      // The UV transforms differ, while all instances share the decoded image and GPU source.
      const texture=baseTexture(image,colored).clone();
      const uWidth = .82 + .04 * Math.cos(i*2.9);
      texture.repeat.set(reverse ? -uWidth : uWidth, .90 + .04 * Math.sin(i*2.3));
      texture.offset.set(.05 + .05 * Math.sin(i*2.5) + (reverse?uWidth:0), .026 + .019 * Math.cos(i));
      return texture;
    }
    return {color:map(active.color,true),height:map(active.height,false)};
  });
}

function leafCuticle() {
  const canvas = newCanvas(512, 768), ctx = canvas.getContext('2d');
  const rng = randomSource(84252), w=canvas.width, h=canvas.height;
  const wash = ctx.createLinearGradient(0,0,w,h*.15);
  wash.addColorStop(0,'#9aac92');wash.addColorStop(.38,'#aebc96');wash.addColorStop(.5,'#b7cba5');
  wash.addColorStop(.52,'#809c8c');wash.addColorStop(.85,'#a6bb98');wash.addColorStop(1,'#708f75');
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  // Each pinnate rib bends before reaching the margin and joins the next rib.
  // Short cross veins form an irregular mesh between adjacent secondary veins.
  for (const side of [-1,1]) {
    for (let i=0;i<13;i++) {
      const base=h*(1.025-i*.083+.009*side), reach=.42+rng()*.06;
      const lift=h*(.14+rng()*.06);
      const point=t=>[w*(.5+side*reach*t),base-lift*(.42*t+.58*t*t)];
      const path=()=>{
        ctx.beginPath();ctx.moveTo(...point(0));ctx.bezierCurveTo(w*(.5+side*.14),base-lift*.04,
          w*(.5+side*reach*.86),base-lift*.64,...point(1));
      };
      path();ctx.lineWidth=5.2;ctx.strokeStyle='rgba(39,70,53,.56)';ctx.stroke();
      path();ctx.lineWidth=2.4;ctx.strokeStyle='rgba(216,220,145,.80)';ctx.stroke();
      const yStep=.083*h;
      for(let j=0;j<9;j++) {
        const t=.05+j*.102+rng()*.04, [x,y]=point(t);
        const r=7+rng()*8;
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.bezierCurveTo(x+side*r,y-yStep*.25,x+side*r*.7,y-yStep*.60,x+side*r*1.7,y-yStep*(.7+.25*rng()));
        ctx.strokeStyle='rgba(198,209,150,.44)';ctx.lineWidth=.9+rng()*.5;ctx.stroke();
        ctx.beginPath();ctx.moveTo(x+side*r,y-yStep*.44);ctx.lineTo(x+side*r*2.25,y-yStep*.49);
        ctx.strokeStyle='rgba(73,102,75,.4)';ctx.lineWidth=.8;ctx.stroke();
      }
    }
  }
  for(let i=0;i<45000;i++){
    ctx.fillStyle=i%3?'rgba(54,77,59,.08)':'rgba(218,225,166,.21)';
    ctx.fillRect(rng()*w,rng()*h,1+rng()*2,1+rng()*2.5);
  }
  return surfaceTexture(canvas);
}

function meshData() {
  return { vertices: [], colors: [], uvs: [], triangles: [] };
}

function vertex(data, position, color, u = 0, v = 0) {
  const i = data.vertices.length / 3;
  data.vertices.push(position.x, position.y, position.z);
  data.colors.push(color.r, color.g, color.b);
  data.uvs.push(u, v);
  return i;
}

function geometry(data) {
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(data.vertices, 3));
  result.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
  result.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
  result.setIndex(data.triangles);
  result.computeVertexNormals();
  result.computeBoundingSphere();
  return result;
}

function silkPetal(maps, tint) {
  const mat = new THREE.MeshPhysicalMaterial({
    color:0xffffff, vertexColors:true, map:maps.color, bumpMap:maps.height,
    bumpScale:.0023, roughness:.59, metalness:0, ior:1.37, specularIntensity:.38,
    sheen:.14, sheenColor:0xedb2ab, sheenRoughness:.72
  });
  mat.customProgramCacheKey=()=>'camellia-petal-tissue-2';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uPetalTint={value:tint};
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uPetalTint;').replace('#include <map_fragment>', `
      #include <map_fragment>
      float margin = smoothstep(.67,1.,vMapUv.y);
      float pigmentDensity = clamp(diffuseColor.r*.90,0.,1.);
      vec2 blush=mix(vec2(.059,.087),vec2(.165,.101),uPetalTint);
      diffuseColor.gb += blush*pigmentDensity*(.18+margin*.62);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.56,.077,.091)*(.58+.39*margin),.074);
    `).replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        // Light reaches the eye through the thin lip when the key falls behind it.
        vec3 tissueLight=directionalLights[0].direction;
        float behind=max(0.,dot(-normal,tissueLight));
        float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
        float transmission=(.15+.85*margin)*(.11+.67*behind+.26*grazing*grazing);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.62,.42,.36)*transmission;
      #endif
    `);
  };
  return mat;
}

function petalGeometry(layer, angle, rng) {
  const nx = 52, ny = 30, data = meshData();
  const len = layer.length * (.92 + rng()*.17) * (1+.044*Math.sin(2*angle-.5)+.035*Math.sin(3*angle+.7));
  const width = layer.width * (.94 + rng()*.23);
  const skew = (rng()-.5)*.29, sweep = (rng()-.5)*.20;
  const phase = rng()*TAU, pitch = (rng()-.5)*.086;
  const lipDepth = (.035 + rng()*.053) * (1-.34*layer.inner);
  const roll = .086+rng()*.058, notchAt = (rng()-.54)*.70;
  const notchDepth = .015 + rng()*.042, notchWidth = .12+rng()*.12;
  const creases = [
    {at:-.62+.22*rng(),bend:.18+.14*rng(),depth:.044+rng()*.027},
    {at:.13+.27*rng(),bend:-.20+.10*rng(),depth:.027+rng()*.046}
  ];
  const tilt = -.29 + .098*(rng()-.5);
  const body = C('#fff2eb').lerp(C('#ede9ff'),rng()*.32+layer.inner*.19);
  const rootTone = C('#a48692').lerp(C('#c99199'),rng()*.5);
  const rimTone = C('#fff8f3'), reverse = C('#f3d5e8');
  const stride = nx+1, count = stride*(ny+1);
  for (let side=0;side<2;side++) {
    for (let row=0;row<=ny;row++) {
      const v=row/ny;
      const tip=smooth(v,.67,1), foot=Math.sin(v*Math.PI);
      const shoulder = .052 + 1.03*Math.pow(Math.sin(Math.pow(v,.89)*1.90),.94);
      for(let col=0;col<=nx;col++) {
        const u=col/nx*2-1;
        const s=Math.sin(u*Math.PI*.5), cap=Math.pow(Math.max(0,Math.cos(u*Math.PI*.5)),.83);
        const wing=Math.pow(Math.abs(s),2.5);
        const lip=.66*Math.sin(u*5.9+phase)+.22*Math.sin(u*13+phase*1.7)+.12*Math.sin(21*u-phase);
        const notch=notchDepth*Math.exp(-Math.pow((u-notchAt)/notchWidth,2));
        let groove=0;
        for(const fold of creases) {
          const distance=(u-fold.at-fold.bend*(1-v))/.185;
          groove-=Math.exp(-distance*distance)*fold.depth;
        }
        const x=width*shoulder*s*(1+skew*s*v) + sweep*v*v + .026*foot*Math.cos(phase+v*3);
        const r=layer.attach+len*v-width*(.78+.14*layer.inner)*(1-cap)*Math.pow(v,1.4)
          + tip*(.051*lip-notch+.005*Math.sin(41*u+phase)) + .023*s*v*Math.cos(phase);
        const bendAtEdge = lipDepth*(Math.sin(Math.PI*tip)*.65-tip*.62) * (.7+.30*Math.sin(s*3.4+phase));
        const ridges = .012*Math.sin(10*u+phase+1.7*v)+.006*Math.sin(20*u-phase*.9+v*2.6);
        const radialT=clamp((Math.hypot(r,x)-layer.attach)/layer.length,0,1.04);
        const bowl=mix(radialT,v,.10);
        const rWorld=Math.hypot(x,r);
        const z=layer.base + (layer.tip-layer.base)*Math.pow(bowl,.86)
          +layer.arch*Math.sin(Math.PI*bowl) + pitch*v
          +tilt*Math.atan2(x,r)*smooth(rWorld,.10,.52)
          +roll*wing*v*(.50+.50*Math.sin(v*Math.PI*.8))
          +bendAtEdge +(.047+.025*layer.inner)*tip*lip
          +(groove*.76+ridges*.88)*smooth(v,.05,.69) + .032*foot*(1-s*s)
          -side*(.0045+.0063*foot);
        const a=angle+(.055+.050*layer.inner)*Math.sin(phase+v*2.9)*v;
        const pos=V(r*Math.sin(a)+x*Math.cos(a),r*Math.cos(a)-x*Math.sin(a),z);
        const color=rootTone.clone().lerp(body,smooth(v,.00,.64));
        color.lerp(rimTone,smooth(v,.80,1)*(.46+.14*Math.cos(phase+2*s)));
        color.multiplyScalar(.90 + .095*Math.sin(1.6+v*2.1+s*2.3+phase*.7) + groove*.54 + .035*wing);
        if (side) color.multiply(reverse).multiplyScalar(.91);
        vertex(data,pos,color,col/nx,v);
      }
    }
  }
  for (let row = 0; row < ny; row++) {
    for (let col = 0; col < nx; col++) {
      const a = row * stride + col, b = a + 1, c = a + stride, d = c + 1;
      data.triangles.push(a, b, d, a, d, c, count + a, count + d, count + b, count + a, count + c, count + d);
    }
  }
  const boundary = [];
  for (let c = 0; c <= nx; c++) boundary.push(c);
  for (let r = 1; r <= ny; r++) boundary.push(r * stride + nx);
  for (let c = nx - 1; c >= 0; c--) boundary.push(ny * stride + c);
  for (let r = ny - 1; r > 0; r--) boundary.push(r * stride);
  for (let i = 0; i < boundary.length; i++) {
    const a = boundary[i], b = boundary[(i + 1) % boundary.length];
    data.triangles.push(a, a + count, b, b, a + count, b + count);
  }
  return geometry(data);
}

// Ring frames follow the tangent, preserving a continuous bark surface through each bend.
function appendTube(data, path, radiusAt, colorAt, steps, sides) {
  const points = path.getPoints(steps);
  const offset = data.vertices.length / 3;
  let lastX;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const tangent = points[Math.min(i + 1, steps)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(tangent.z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1);
    const basisX = lastX ? lastX.clone().addScaledVector(tangent, -lastX.dot(tangent)).normalize() : ref.cross(tangent).normalize();
    const basisY = tangent.clone().cross(basisX).normalize();
    lastX = basisX;
    for (let j = 0; j < sides; j++) {
      const angle = j / sides * TAU;
      const r = radiusAt(t, angle);
      const position = points[i].clone().addScaledVector(basisX, r * Math.cos(angle)).addScaledVector(basisY, r * Math.sin(angle));
      vertex(data, position, colorAt(t, angle), j / sides, t);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = offset + i * sides + j, b = offset + i * sides + (j + 1) % sides;
      data.triangles.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  for (let j = 1; j < sides - 1; j++) {
    data.triangles.push(offset, offset + j + 1, offset + j);
    const end = offset + steps * sides;
    data.triangles.push(end, end + j, end + j + 1);
  }
}

function appendEllipsoid(data, point, radii, quaternion, base, highlight, slices = 9, rows = 6) {
  const offset = data.vertices.length / 3;
  for (let i = 0; i <= rows; i++) {
    const theta = i / rows * Math.PI;
    for (let j = 0; j < slices; j++) {
      const phi = TAU * j / slices;
      const pos = V(radii.x * Math.sin(theta) * Math.cos(phi), radii.y * Math.cos(theta), radii.z * Math.sin(theta) * Math.sin(phi));
      pos.applyQuaternion(quaternion).add(point);
      const col = base.clone().lerp(highlight, (1 - Math.cos(phi * 2)) * 0.18 + (1 - i / rows) * 0.49);
      vertex(data, pos, col, j / slices, i / rows);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < slices; j++) {
      const a = offset + i * slices + j, b = offset + i * slices + (j + 1) % slices;
      data.triangles.push(a, b, a + slices, b, b + slices, a + slices);
    }
  }
}

function stamens() {
  const rng = randomSource(20071);
  const filaments = meshData(), anthers = meshData();
  const ochre=C('#99511e'), gold=C('#dea03c'), pollen=C('#ffca62');
  const pale=C('#ffe094'), base=C('#b57c33');
  // Camellia filaments are joined at the base. Its fluting remains visible when the viewer orbits.
  const ridges=72, rows=7;
  for(let row=0;row<=rows;row++){
    const t=row/rows;
    for(let col=0;col<ridges;col++){
      const a=col*TAU/ridges, flute=.5+.5*Math.cos(24*a);
      const r=(.058+.023*t+.012*t*t)*(1+.064*flute);
      vertex(filaments,V(r*Math.cos(a),r*.83*Math.sin(a),.105+t*(.114+.011*flute)),
        C('#b16b2d').lerp(C('#ecc271'),.20+.52*t+.17*flute),col/ridges,t);
    }
  }
  for(let row=0;row<rows;row++)for(let col=0;col<ridges;col++){
    const i=row*ridges+col,j=row*ridges+(col+1)%ridges;
    filaments.triangles.push(i,j,j+ridges,i,j+ridges,i+ridges);
  }
  // The fertile column flares into uneven radial groups. Split anthers sit on
  // tapered, independently bowed filaments rather than a uniform dome.
  for(let i=0;i<107;i++) {
    const a=i*2.39996323+(rng()-.5)*.31;
    const t=Math.sqrt((i+.5)/107), bias=.018*Math.sin(a*3+.7)+.012*Math.cos(a*5);
    const radial=.036+.148*t+bias;
    const root=V(Math.cos(a)*radial*.51,Math.sin(a)*radial*.47,.138+.021*rng());
    const spread=.017+Math.pow(t,2.4)*(.036+.030*rng());
    const z=.385+(1-t)*.063+.070*rng()+.019*Math.cos(a*2.2);
    const end=V(Math.cos(a)*(radial+spread)+.013*z,Math.sin(a)*(radial+spread)*.82+.011,z);
    const bend=root.clone().lerp(end,.67);
    bend.x-=.034*Math.cos(a)+.011*Math.sin(a*3.1);bend.y-=.027*Math.sin(a);
    const stalkColor=base.clone().lerp(pale,.14+.40*rng());
    const radius=.0029+.0017*rng();
    appendTube(filaments,new THREE.QuadraticBezierCurve3(root,bend,end),
      t=>radius*(1.40-.59*t),t=>stalkColor.clone().lerp(pale,.37*t),6,5);
    const tilt=new THREE.Euler(.7+.85*rng(),rng()*1.65-.83,-a+rng()*1.1);
    const q=new THREE.Quaternion().setFromEuler(tilt), size=.84+.62*rng();
    const antherTone=ochre.clone().lerp(gold,.23+rng()*.56);
    for(const dx of [-.0043,.0043]){
      const p=V(dx*size,0,0).applyQuaternion(q).add(end);
      appendEllipsoid(anthers,p,V(.0083*size,.0197*size,.0078*size),q,antherTone,pollen,7,5);
    }
  }
  // Three split style tips remain visible at the center of the yellow stamens.
  for(let i=0;i<3;i++){
    const a=(i+.14)*TAU/3;
    const tip=V(.030*Math.cos(a),.028*Math.sin(a)+.006,.49+.010*Math.sin(a));
    const root=V(.004*Math.cos(a),.004*Math.sin(a),.155);
    appendTube(filaments,new THREE.QuadraticBezierCurve3(root,V(root.x,root.y,.41),tip),
      t=>.0065-.0027*t,t=>C('#eccc89').lerp(pale,t),8,6);
    appendEllipsoid(anthers,tip,V(.007,.008,.009),new THREE.Quaternion(),C('#e7cc88'),pale,7,5);
  }
  const group = new THREE.Group();
  group.name = '蜜金雄蕊';
  for (const batch of [filaments, anthers]) {
    const mesh = new THREE.Mesh(geometry(batch), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.68}));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

const localPoint = (x, y, z) => V(x, y - 0.48, z);

function leafGeometry(start, tip, width, twist, seed) {
  const rng = randomSource(seed);
  const data = meshData();
  const nx = 16, ny = 78;
  const axis = tip.clone().sub(start);
  const ortho = V(-axis.y, axis.x, 0).normalize();
  const upper = C('#759161').lerp(C('#5e885e'), rng());
  const lower = C('#4c7355').lerp(C('#3b5943'), rng());
  const color = new THREE.Color();
  const bend = (rng() - 0.5) * 0.16;
  const curve = 0.055 + rng() * 0.092;
  function at(u, t) {
    const form = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 1.08))), 0.82);
    const saw = (Math.sin(2 * Math.PI * (t * 18 + (u < 0 ? 0.34 : 0))) + 0.45 * Math.sin(2 * Math.PI * (t * 36 + (u < 0 ? 0.68 : 0)))) / 1.4;
    const widthAt = width * form * (1 + 0.045 * saw * Math.pow(Math.abs(u), 5));
    const wave = Math.sin(t * Math.PI);
    const pos = start.clone().addScaledVector(axis, t).addScaledVector(ortho, u * widthAt + bend * wave);
    pos.z += curve*wave - Math.abs(u)*form*.071 + u*twist*form*(t*1.6-.21)
      + .025*Math.sin(9*t+2.3*u)*u*u*form + t*t*u*.028;
    return pos;
  }
  for (let j = 0; j <= ny; j++) {
    const t = j / ny;
    for (let i = 0; i <= nx; i++) {
      const u = i / nx * 2 - 1;
      color.copy(lower).lerp(upper, 0.23 + 0.48 * t + 0.21 * (1 - u) / 2);
      color.multiplyScalar(1 + 0.065 * Math.cos(5.2 * u + t * 3.7));
      if (Math.abs(u) > 0.98) color.multiplyScalar(0.73);
      vertex(data, at(u, t), color, i / nx, t);
    }
  }
  const stride = nx + 1;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * stride + i;
      data.triangles.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  return {geometry: geometry(data), at};
}

function sprig(leafMap) {
  const group = new THREE.Group();
  group.name = '木质花枝与革质叶';
  const wood = meshData(), ribs = meshData();
  const barkDark = C('#3e3028'), barkLight = C('#897054');
  const stem = (coords, r0, r1, phase) => {
    const path = new THREE.CatmullRomCurve3(coords.map(p => localPoint(...p)));
    appendTube(wood, path, (t, a) => mix(r0, r1, t) * (1 + 0.064 * Math.sin(a * 5 + t * 4 + phase) + 0.036 * Math.sin(t * 23)),
      (t, a) => barkDark.clone().lerp(barkLight, 0.34 + 0.19 * Math.sin(3 * a + phase + 3 * t) + 0.17 * Math.sin(8 * a + t * 5)), Math.max(10, coords.length * 5), 12);
  };
  stem([[-1.55,-1.44,-0.46],[-1.37,-1.23,-0.43],[-1.17,-0.97,-0.38],[-0.97,-0.78,-0.37],[-0.77,-0.49,-0.48],[-0.61,-0.31,-0.51],[-0.34,0.06,-0.47],[0.02,0.46,-0.34]], 0.043, 0.027, 0.2);
  stem([[-1.09,-0.90,-0.39],[-1.13,-0.65,-0.37],[-1.19,-0.38,-0.36],[-1.32,-0.12,-0.34],[-1.34,0.015,-0.29]], 0.0195, 0.01, 2.5);
  stem([[-0.82,-0.60,-0.45],[-0.59,-0.73,-0.42],[-0.31,-0.72,-0.44],[-0.11,-0.73,-0.4]], 0.024, 0.012, 1.5);
  stem([[-0.35,0.08,-0.48],[-0.18,0.25,-0.52],[0.16,0.47,-0.57],[0.48,0.72,-0.51],[0.67,0.92,-0.50]],0.024,0.010,3.4);
  const leafRelief=leafMap.clone();leafRelief.colorSpace=THREE.NoColorSpace;
  const leafMat = new THREE.MeshPhysicalMaterial({map: leafMap, bumpMap:leafRelief, bumpScale:.0033, vertexColors: true, side: THREE.DoubleSide, roughness:.40, clearcoat:.26, clearcoatRoughness:.39, specularIntensity:.64});
  const ribBase = C('#82905d'), ribTip = C('#607547');
  const leaves = [
    [[-1.18,-0.96,-0.38],[-1.09,-1.02,-0.35],[-0.57,-1.39,-0.27],0.119,-0.04],
    [[-1.10,-0.81,-0.37],[-1.20,-0.76,-0.32],[-1.61,-0.42,-0.17],0.133,0.07],
    [[-1.20,-0.38,-0.36],[-1.28,-0.33,-0.35],[-1.65,-0.12,-0.42],0.093,0.04],
    [[-0.69,-0.44,-0.50],[-0.78,-0.34,-0.49],[-1.11,0.21,-0.48],0.142,-0.08],
    [[-0.46,-0.72,-0.43],[-0.36,-0.82,-0.40],[0.14,-1.22,-0.32],0.146,0.045],
    [[-0.11,-0.73,-0.40],[-0.01,-0.72,-0.38],[0.73,-0.81,-0.27],0.163,-0.07],
    [[-0.34,0.06,-0.47],[-0.22,-0.03,-0.53],[0.35,-0.41,-0.53],0.131,0.09],
    [[.49,.73,-.51],[.56,.77,-.50],[1.39,1.10,-.51],.160,.084],
    [[.67,.92,-.50],[.70,1.00,-.49],[.88,1.66,-.54],.144,-.095]
  ];
  leaves.forEach(([node, start, tip, width, twist], i) => {
    stem([node, start], 0.0098, 0.0066, i);
    const leaf = leafGeometry(localPoint(...start), localPoint(...tip), width, twist, 427 + 49 * i);
    const mesh = new THREE.Mesh(leaf.geometry, leafMat);
    mesh.name = '山茶叶 ' + (i + 1);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    const points = Array.from({length: 11}, (_, j) => leaf.at(0, j / 10).add(V(0, 0, 0.001)));
    appendTube(ribs, new THREE.CatmullRomCurve3(points), t => 0.0057 * Math.pow(1 - t, 0.72) + 0.0003,
      t => ribBase.clone().lerp(ribTip, t), 20, 5);
  });
  // Bark changes at the nodes. Light lenticels run across the growth direction.
  const barkScar=C('#86715a'), freshBark=C('#bda68a');
  const oldWood=new THREE.CatmullRomCurve3([localPoint(-1.55,-1.44,-.46),localPoint(-1.17,-.97,-.38),localPoint(-.77,-.49,-.48),localPoint(-.34,.06,-.47)]);
  for(let i=0;i<42;i++){
    const t=(i+.4)/42;
    const p=oldWood.getPoint(t);
    const a=i*2.39996, rad=.042-.014*t;
    p.add(V(.72*Math.cos(a)*rad,-.62*Math.cos(a)*rad,Math.sin(a)*rad));
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-a,-.68+.09*Math.sin(i)));
    appendEllipsoid(wood,p,V(.006+.004*Math.sin(i*2.4),.0018,.0014),q,barkScar,freshBark,6,3);
  }
  const knots = [[-1.13,-0.94,-0.38],[-0.99,-0.79,-0.37],[-0.60,-0.32,-0.50]];
  knots.forEach(([x,y,z], i) => {
    const q = new THREE.Quaternion().setFromAxisAngle(V(0,0,1), -0.68 + i * 0.12);
    appendEllipsoid(wood, localPoint(x,y,z), V(0.039,0.044,0.037), q, barkDark, barkLight);
  });
  for (const data of [wood, ribs]) {
    const mesh = new THREE.Mesh(geometry(data), new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.8}));
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

function bud(petalTexture, leafTexture) {
  const group = new THREE.Group();
  group.name = '侧生花苞';
  group.position.copy(localPoint(-1.34,.01,-.29));
  group.rotation.set(.31,.15,.36);
  const bracts=meshData(), folded=meshData(), rng=randomSource(41312);
  const rows=21, cols=18;
  function envelope(y){
    const t=clamp(y/.247,0,1);
    return Math.pow(Math.max(.0001,Math.sin(Math.PI*Math.pow(t,.82))),.61)*(.102-.016*t);
  }
  // Three whorls wrap the tender tip. Individual shoulders overlap, then curl
  // towards the eye. The lower leathery scales have a russet rim.
  for(let layer=0;layer<3;layer++){
    const green=layer===0,data=green?bracts:folded;
    const count=green?5:layer===1?6:4;
    for(let k=0;k<count;k++){
      const start=data.vertices.length/3, a=k*TAU/count+layer*.58;
      const low=green?C('#5b693a'):C('#d4a6a6');
      const high=green?C('#9b874a'):C('#fff2eb');
      const tip=green?.118+.055*rng():layer===1?.20+.035*rng():.236+.016*rng();
      const base=green?.0005:layer===1?.030:.089;
      for(let row=0;row<=rows;row++){
        const t=row/rows;
        for(let col=0;col<=cols;col++){
          const u=2*col/cols-1, edge=Math.pow(Math.abs(u),1.75);
          const y=base+(tip-base)*t-t*t*edge*(green?.059:.039);
          const theta=a+u*(Math.PI/count)*(green?1.36:1.34)+t*t*(green?.16:.60);
          const r=envelope(y)*(green?1.10:layer===1?1.028:.988)
            +.0035*Math.sin(t*Math.PI)*(1-u*u)+.0030*(1-edge)*t*t;
          const colr=low.clone().lerp(high,.29+.63*t+.06*Math.sin(a+t*5+2*u));
          if(green) colr.lerp(C('#9e5641'),smooth(t,.64,1)*(.56+.35*edge));
          vertex(data,V(Math.sin(theta)*r-.016*t*t,y,Math.cos(theta)*r),colr,col/cols,t);
        }
      }
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const i=start+row*(cols+1)+col;
        data.triangles.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);
      }
    }
  }
  for(const [data,map] of [[folded,petalTexture],[bracts,leafTexture]]) {
    const material=new THREE.MeshPhysicalMaterial({vertexColors:true,map,side:THREE.DoubleSide,
      roughness:.54,specularIntensity:.35,sheen:.14,sheenColor:0xf4b7a3});
    const mesh=new THREE.Mesh(geometry(data),material);
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}

function calyx() {
  const data = meshData();
  const bottom = C('#4d5337'), edge = C('#879259');
  appendEllipsoid(data, V(0,0,-0.31), V(0.25,0.25,0.13), new THREE.Quaternion(), bottom, edge, 24, 14);
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8;
    const n = 12, rows = 13, offset = data.vertices.length / 3;
    const len = 0.45 + 0.052 * Math.sin(k * 6.4 + 1.1);
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let h = 0; h <= n; h++) {
        const u = h / n * 2 - 1;
        const spread = Math.pow(Math.sin(Math.PI * (0.10 + 0.90 * t)), 0.8) * 0.152;
        const x = u * spread;
        const r = 0.053 + len * t;
        const z = -0.435 + t * 0.225 + u * u * Math.sin(t * Math.PI) * 0.04;
        vertex(data, V(r * Math.sin(a) + x * Math.cos(a),r * Math.cos(a) - x * Math.sin(a), z), bottom.clone().lerp(edge, 0.25 + 0.45 * t + u * u * 0.23), h / n, t);
      }
    }
    for (let j = 0; j < rows; j++) for (let h = 0; h < n; h++) {
      const v = offset + j * (n + 1) + h;
      data.triangles.push(v,v + n + 1,v + 1,v + 1,v + n + 1,v + n + 2);
    }
  }
  const mesh = new THREE.Mesh(geometry(data), new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.67}));
  mesh.name = '覆瓦状萼片';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function createCamellia() {
  const root = new THREE.Group();
  root.name = '朱砂 · 山茶';
  root.position.y = 0.48;
  const crown = new THREE.Group();
  crown.name = '重瓣花冠';
  crown.rotation.set(-.17, .035, .18);
  const maps=petalMaps(), leafTexture=leafCuticle();
  root.add(sprig(leafTexture), bud(maps[0].color,leafTexture), crown);
  crown.add(calyx());
  const petals = [];
  const rng = randomSource(973851);
  const layers = [
    {count: 9, attach: 0.115, length: 1.13, width: 0.485, base: -0.31, tip: -0.047, arch: 0.165, phase: 0.09},
    {count: 9, attach: 0.095, length: 0.966, width: 0.464, base: -0.24, tip: 0.145, arch: 0.162, phase: 0.43},
    {count: 8, attach: 0.086, length: 0.776, width: 0.409, base: -0.16, tip: 0.292, arch: 0.150, phase: 0.14},
    {count: 7, attach: 0.080, length: 0.578, width: 0.316, base: -0.083, tip: 0.421, arch: 0.081, phase: 0.64},
    {count: 5, attach: 0.082, length: 0.394, width: 0.249, base: -.002, tip: 0.469, arch: 0.046, phase: 0.19}
  ];
  layers.forEach((layer, level) => {
    layer.inner = level / (layers.length - 1);
    for (let i = 0; i < layer.count; i++) {
      const a = layer.phase + i * TAU / layer.count + (rng() - 0.5) * 0.094;
      const map = maps[(i*5+level*3)%maps.length];
      const mat = silkPetal(map, .18+.68*(.5+.5*Math.sin(a*1.6+level*2.5)));
      const petal = new THREE.Mesh(petalGeometry(layer, a, rng), mat);
      petal.name = '朱砂花瓣 ' + (level + 1) + '·' + (i + 1);
      petal.userData.petalIndex = petals.length;
      petal.userData.layer = level;
      petal.userData.inkWash = false;
      petal.userData.angle = a;
      petal.castShadow = petal.receiveShadow = true;
      crown.add(petal);
      petals.push(petal);
    }
  });
  crown.add(stamens());
  return {root, petals};
}
