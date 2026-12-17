import * as THREE from 'three';

const surfaceVaryings = `
  varying vec2 pigUv;
  varying vec3 pigLocal;
`;

const surfaceFunctions = `
  uniform vec2 pigOriginUv;
  uniform vec3 pigOriginLocal;
  uniform float pigAmount;
  uniform float pigUseHitUv;
  uniform float pigPetalScale;
  float pigHash(vec2 p) {
    vec3 v = fract(vec3(p.xyx) * vec3(.1031, .11369, .13787));
    v += dot(v, v.yzx + 19.19);
    return fract((v.x + v.y) * v.z);
  }
  float pigNoise(vec2 p) {
    vec2 f = fract(p);
    vec2 s = f*f*(3.0 - 2.0*f);
    vec2 i = floor(p);
    return mix(mix(pigHash(i), pigHash(i + vec2(1., 0.)), s.x),
               mix(pigHash(i + vec2(0., 1.)), pigHash(i + 1.), s.x), s.y);
  }
  float pigLine(float dist, float width, float aa) {
    return 1. - smoothstep(width, width + max(aa, .0008), dist);
  }
`;

const surfaceColor = `
  vec2 pUv = pigUv;
  float localDist = length(pigLocal - pigOriginLocal) / pigPetalScale;
  float uvDist = length((pUv - pigOriginUv) * vec2(.97, 1.12));
  float dPig = mix(localDist, uvDist, pigUseHitUv);
  float pNoise = pigNoise(pUv * vec2(21., 13.));
  float grainNoise = pigNoise(pUv * vec2(110., 86.));
  float edgePig = mix(.125, .57, pigAmount) - dPig
                + .048 * (pNoise - .5) + .014 * (grainNoise - .5);
  float wash = pigAmount * smoothstep(-.055, .07, edgePig);
  float centerPig = .5 + .022 * sin(pUv.y * 5.6 + .4);
  float branchX = pUv.x - centerPig;
  float branchY = pUv.y - .58 * pow(abs(branchX) + .0001, .77)
                - .32 * branchX * branchX + .011 * sin(17. * pUv.y + 8. * branchX);
  float branch = branchY * 6.8 + .17 * sin(8. * branchY) + .13 * sign(branchX);
  float branchDist = abs(fract(branch + .5) - .5) / 6.8;
  float veins = pigLine(branchDist, .0013, fwidth(branchY))
              * smoothstep(.008, .043, abs(branchX)) * (.63 + .32 * pNoise);
  float midrib = pigLine(abs(branchX), .0011 + .0023 * (1. - pUv.y), fwidth(branchX));
  float fine = branch * 2. + .25 * sin(branchX * 17. + branchY * 4.);
  float fines = pigLine(abs(fract(fine + .5) - .5) / 13.6, .0006, fwidth(branchY))
              * smoothstep(.095, .22, abs(branchX)) * smoothstep(.35, .75, pNoise);
  vec2 screenPos = vec2(pUv.x + .28 * pUv.y, pUv.y - .28 * pUv.x) * vec2(55., 73.);
  float stipple = (1. - smoothstep(.10, .26, length(fract(screenPos) - .5)))
                * (1. - smoothstep(.24, .73, max(fwidth(screenPos.x), fwidth(screenPos.y))));
  vec3 paper = mix(vec3(.76, .667, .510), vec3(.99, .904, .733),
                   .52 + .26 * (pNoise - .5) + .20 * (grainNoise - .5));
  vec3 ink = vec3(.061, .052, .057);
  float mark = max(.79 * midrib, max(.77 * veins, .39 * fines));
  paper = mix(paper, ink, clamp(mark + .14 * stipple, 0., .90));
  diffuseColor.rgb = mix(diffuseColor.rgb, paper, wash);
  float tideLine = (1. - smoothstep(.006, .030, abs(edgePig + .008)))
                 * pigAmount * .27 * (.55 + .45 * pNoise);
  diffuseColor.rgb = mix(diffuseColor.rgb, ink, tideLine);
`;

const grainVertex = `
  attribute vec4 travel;
  attribute vec4 grain;
  attribute vec3 mineral;
  uniform vec3 uSource;
  uniform vec3 uTarget;
  uniform vec3 uNormal;
  uniform vec3 uSide;
  uniform vec3 uUp;
  uniform float uTime;
  uniform float uReach;
  uniform float uAmount;
  uniform float uHeight;
  uniform float uDpr;
  varying vec3 vMineral;
  varying vec3 vShape;
  varying float vOpacity;
  void main() {
    float phase = fract(travel.x + uTime * (.125 + .075 * grain.w));
    float t = phase * uReach;
    float arc = sin(3.14159 * t);
    float lengthPull = distance(uSource, uTarget);
    float width = min(lengthPull, 1.65);
    vec3 center = mix(uSource, uTarget, t);
    center += uUp * (width * (.16 * arc + .10 * sin(6.28318*t)))
            + uSide * (width * .115 * sin(5.4*t) * arc)
            + uNormal * ((.009 + .068 * arc) * min(1., lengthPull * 5.));
    // The two sides of a thin, folding sheet carry most of the mineral.
    float twist = -.6 + 5.9*t + .57*sin(5.1*t -.6) + .12*sin(.7*uTime + 5.*t);
    vec3 crosswise = uSide*cos(twist) + uUp*sin(twist);
    vec3 thickness = uUp*cos(twist) - uSide*sin(twist);
    float envelope = width * (.009 + .123 * pow(max(arc, 0.), .74));
    float fray = .67 + .32 * sin(6.7*t + travel.y*1.7);
    vec3 world = center + envelope * (crosswise * (travel.y * fray + travel.z)
               + thickness * (travel.w + .11 * sin(t * 13. + travel.y * 2.6)));
    vec4 eye = viewMatrix * vec4(world, 1.);
    gl_Position = projectionMatrix * eye;
    float perspective = projectionMatrix[2][3] < -.5 ? max(.05, -eye.z) : 1.;
    float diameter = grain.x * .5 * uHeight * projectionMatrix[1][1] / perspective;
    gl_PointSize = clamp(diameter, .92*uDpr, 11.*uDpr);
    vMineral = mineral;
    vShape = grain.yzw;
    vOpacity = smoothstep(.003, .038, phase) * (1. - smoothstep(.968, 1., phase))
             * smoothstep(.003, .105, uAmount) * (.77 + .23 * grain.w);
  }
`;

const grainFragment = `
  varying vec3 vMineral;
  varying vec3 vShape;
  varying float vOpacity;
  void main() {
    vec2 p = gl_PointCoord * 2. - 1.;
    float ca = cos(vShape.x);
    float sa = sin(vShape.x);
    p = vec2(ca*p.x - sa*p.y, sa*p.x + ca*p.y);
    p.y *= 1. + .49*vShape.y;
    float edge = max(abs(p.y) + .12*abs(p.x), abs(p.x) + .32*abs(p.y + .17*p.x));
    float coverage = 1. - smoothstep(.74, 1., edge);
    float opacity = coverage * vOpacity;
    if (opacity < .022) discard;
    float facet = smoothstep(-.12, .07, p.y + .56*p.x - .1);
    vec3 color = vMineral * (.82 + .22*facet + .06*(1. - edge));
    gl_FragColor = vec4(color, opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function makeGrains() {
  // Fixed samples keep the mineral structure stable between pinches and frames.
  let state = 70031;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const count = 1650;
  const travel = new Float32Array(count * 4);
  const grains = new Float32Array(count * 4);
  const colors = new Float32Array(count * 3);
  const palette = ['#852c25', '#af3930', '#cc4234', '#e25b49', '#ef7960',
                   '#f59976', '#b7823b', '#d4a657'].map(c => new THREE.Color(c));
  const shade = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const distribution = random();
    const laneRoll = random();
    let lane = (random() - .5) * 1.6;
    if (laneRoll < .42) lane = -.67;
    else if (laneRoll < .71) lane = .61;
    const spread = distribution < .81 ? .16 : .62;
    travel.set([random(), lane, (random() + random() - 1.) * spread,
      (random() + random() - 1.) * spread * .72], i * 4);
    const roll = random();
    const color = roll < .085 ? 0 : roll < .245 ? 1 : roll < .53 ? 2
      : roll < .75 ? 3 : roll < .87 ? 4 : roll < .965 ? 5 : roll < .985 ? 6 : 7;
    shade.copy(palette[color]).multiplyScalar(.88 + .2 * random()).toArray(colors, i * 3);
    let size = .0041 + .0145 * Math.pow(random(), 2.8);
    if (color > 5) size *= 1.45;
    grains.set([size, random() * 6.28318, random(), random()], i * 4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('travel', new THREE.BufferAttribute(travel, 4));
  geometry.setAttribute('grain', new THREE.BufferAttribute(grains, 4));
  geometry.setAttribute('mineral', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function surfaceClone(original, uniforms) {
  const material = original.clone();
  const key = original.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '|cinnabar-wash-1';
  material.onBeforeCompile = (shader, renderer) => {
    original.onBeforeCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + surfaceVaryings)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n pigUv = uv; pigLocal = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + surfaceVaryings + surfaceFunctions)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + surfaceColor);
  };
  return material;
}

function makeTrack(hit, scene, geometry) {
  const petal = hit.object;
  const position = petal.geometry.getAttribute('position');
  const local = petal.worldToLocal(hit.point.clone());
  const uv = hit.uv?.clone();
  if (!petal.geometry.boundingSphere) petal.geometry.computeBoundingSphere();
  const surface = {
    pigOriginUv: {value: uv || new THREE.Vector2(.5, .5)},
    pigOriginLocal: {value: local},
    pigAmount: {value: 0},
    pigUseHitUv: {value: uv ? 1 : 0},
    pigPetalScale: {value: Math.max(.001, petal.geometry.boundingSphere.radius * 1.65)}
  };
  const original = petal.material;
  const patched = Array.isArray(original) ? original.map(m => surfaceClone(m, surface)) : surfaceClone(original, surface);
  petal.material = patched;
  const uniforms = {
    uSource: {value: hit.point.clone()}, uTarget: {value: hit.point.clone()},
    uNormal: {value: new THREE.Vector3()}, uSide: {value: new THREE.Vector3(0,0,1)},
    uUp: {value: new THREE.Vector3(0,1,0)}, uTime: {value: 0}, uReach: {value: 0},
    uAmount: surface.pigAmount, uHeight: {value: 720}, uDpr: {value: 1}
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: grainVertex, fragmentShader: grainFragment,
    transparent: true, depthWrite: false, depthTest: true
  });
  const stream = new THREE.Points(geometry, mat);
  stream.name = 'Suspended cinnabar';
  stream.frustumCulled = false;
  const size = new THREE.Vector2();
  stream.onBeforeRender = renderer => {
    uniforms.uHeight.value = renderer.getDrawingBufferSize(size).y;
    uniforms.uDpr.value = renderer.getPixelRatio();
  };
  stream.visible = false;
  scene.add(stream);
  let localNormal = hit.normal || hit.face?.normal;
  if (!localNormal && position && petal.geometry.hasAttribute('normal')) {
    localNormal = new THREE.Vector3().fromBufferAttribute(petal.geometry.getAttribute('normal'), 0);
  }
  return {petal, original, patched, stream, surface, uniforms, local, target: hit.point.clone(),
    localNormal: localNormal?.clone() || new THREE.Vector3(0,0,1), age: 0,
    returning: false, returnTime: 0, returnDuration: 1, returnReach: 0, returnAmount: 0};
}

export function createPigment({scene, petals}) {
  const selectable = new Set(petals);
  const geometry = makeGrains();
  const tracks = new Set();
  const tangent = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const dim = new THREE.Vector3();
  let held = null;
  let disposed = false;

  function remove(track) {
    if (track.petal.material === track.patched) track.petal.material = track.original;
    for (const mat of Array.isArray(track.patched) ? track.patched : [track.patched]) mat.dispose();
    track.stream.removeFromParent();
    track.stream.material.dispose();
    tracks.delete(track);
    if (held === track) held = null;
  }

  function release() {
    if (!held) return;
    held.returning = true;
    held.returnReach = held.uniforms.uReach.value;
    held.returnAmount = held.surface.pigAmount.value;
    held.returnDuration = .56 + .72 * held.returnAmount;
    held = null;
  }

  function begin(hit) {
    if (disposed || !hit?.point?.isVector3 || !selectable.has(hit.object)) return false;
    release();
    for (const track of tracks) if (track.petal === hit.object) remove(track);
    held = makeTrack(hit, scene, geometry);
    tracks.add(held);
    return true;
  }

  function drag(worldPos) {
    if (held && Number.isFinite(worldPos?.x) && Number.isFinite(worldPos.y) && Number.isFinite(worldPos.z)) {
      held.target.copy(worldPos);
    }
  }

  function update(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return;
    const dt = Math.min(deltaSeconds, .2);
    for (const tr of tracks) {
      const u = tr.uniforms;
      tr.petal.updateWorldMatrix(true, false);
      u.uSource.value.copy(tr.local).applyMatrix4(tr.petal.matrixWorld);
      normalMatrix.getNormalMatrix(tr.petal.matrixWorld);
      u.uNormal.value.copy(tr.localNormal).applyNormalMatrix(normalMatrix);
      if (tr.returning) {
        tr.returnTime += dt;
        const t = Math.min(1, tr.returnTime / tr.returnDuration);
        const remain = 1 - t * t * (3 - 2 * t);
        u.uReach.value = tr.returnReach * remain;
        tr.surface.pigAmount.value = tr.returnAmount * remain;
        if (t === 1 || tr.returnAmount < .001) {
          remove(tr);
          continue;
        }
      } else {
        tr.age += dt;
        u.uTime.value += dt;
        u.uTarget.value.lerp(tr.target, 1 - Math.exp(-24 * dt));
        const distance = u.uSource.value.distanceTo(u.uTarget.value);
        tr.surface.pigAmount.value = THREE.MathUtils.smoothstep(distance, .012, .84);
        u.uReach.value = 1 - Math.exp(-10 * tr.age);
      }
      tangent.subVectors(u.uTarget.value, u.uSource.value);
      if (tangent.lengthSq() > .000001) {
        tangent.normalize();
        // Parallel transport avoids flipping the ribbon when the pinch passes over a vertical axis.
        const side = u.uSide.value;
        side.addScaledVector(tangent, -side.dot(tangent));
        if (side.lengthSq() < .001) {
          dim.set(0, 1, 0);
          if (Math.abs(tangent.y) > .9) dim.set(1, 0, 0);
          side.crossVectors(dim, tangent);
        }
        side.normalize();
        u.uUp.value.crossVectors(side, tangent).normalize();
      }
      tr.stream.visible = tr.surface.pigAmount.value > .001;
    }
  }

  function reset() {
    for (const tr of tracks) remove(tr);
  }
  function dispose() {
    if (disposed) return;
    reset();
    geometry.dispose();
    disposed = true;
  }
  return {begin, drag, release, update, reset, dispose, get active() { return !!held; }};
}
