// The two meshes and joint coordinates are adapted from Skull Mirror. See CREDITS.txt.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform vec4 pose; // pitch, yaw, zoom, jaw opening
uniform vec2 offset;
uniform float mobilePart;
uniform float aspect;
out vec3 n, p;
mat2 rotate(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}
void main() {
  vec3 hinge = vec3(-.001634,-.228024,-.972968);
  vec3 v = position / 8192. - hinge;
  vec3 m = normal;
  mat2 jaw = rotate(.45 * pose.w * mobilePart);
  v.yz = jaw * v.yz;
  m.yz = jaw * m.yz;
  v += hinge + vec3(0.,-.13,1.12);
  // Match the YXZ pose and framing of skull.webp at the resting angle.
  mat2 rz = rotate(-.03), rx = rotate(pose.x), ry = rotate(pose.y);
  v.xy = rz * v.xy; m.xy = rz * m.xy;
  v.yz = rx * v.yz; m.yz = rx * m.yz;
  v.zx = ry * v.zx; m.zx = ry * m.zx;
  // Leave room for the chin as the face tips down towards the viewer.
  float tilt = max(0., sin((pose.x - .08) * 2.2));
  float lift = mix(.12 * tilt, .19, pose.w);
  p = v + vec3(-.098234,.013259 + lift,.070388);
  n = m;
  float scale = .440965 * pose.z * (1. - .095 * pose.w);
  gl_Position = vec4(p.xy * vec2(scale / aspect, scale) + offset, -p.z * .2, 1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec3 n, p;
uniform int pass;
uniform float sharpness;
out vec4 color;
void main() {
  if (pass == 1) { color = vec4(0.); return; }
  vec3 N = normalize(n);
  float rim = max(0.,1. - abs(N.z));
  float light = .3 + .7 * max(0.,dot(N,normalize(vec3(-.6,.55,.4))));
  float foil = rim * rim;
  float detail = min(1.,length(fwidth(N)) * sharpness);
  float shade = (.04 + .27 * light + foil * .2) * smoothstep(-1.7,.94,p.z);
  vec3 glow = vec3(.009,.042,.138)
     + vec3(.185,.50,.86) * (shade + pow(rim,1.2) * .7 + .1 * detail)
     + vec3(.68,.88,1.) * (.78 * pow(rim,3.2) + detail * .25);
  glow *= (smoothstep(-2.4,.32,p.z) * .76 + .24) * 1.39;
  color = vec4(glow * (pass == 0 ? .07 + .12 * foil : .87), 1.);
}`;

async function readParts(signal) {
  const response = await fetch(new URL('skull.bin', import.meta.url), { signal });
  if (!response.ok) throw Error('Missing skull mesh');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const header = new DataView(bytes.buffer);
  let offset = 0;
  // pack.mjs writes counts, fixed-point positions, unit normals and index deltas.
  return [68072, 18366].map((faces) => {
    const count = header.getUint32(offset, true);
    const size = header.getUint32(offset + 4, true);
    if (count > 65535 || size !== faces * 3) throw Error('Unexpected skull mesh');
    offset += 8;
    const positions = bytes.subarray(offset, offset + 6 * count);
    offset += 6 * count;
    const normals = bytes.subarray(offset, offset + 3 * count);
    offset += 3 * count;
    const indices = new Uint16Array(size);
    let index = 0;
    for (let i = 0; i < size; ++i) {
      let value = 0, byte, shift = 0;
      do {
        byte = header.getUint8(offset++);
        value |= (byte & 127) << shift;
        shift += 7;
      } while (byte & 128);
      index += (value >>> 1) ^ -(value & 1);
      indices[i] = index;
    }
    return { positions, normals, indices };
  });
}

function createRenderer(gl, parts) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const pose = uniform('pose'), part = uniform('mobilePart'), pass = uniform('pass');
  const aspect = uniform('aspect'), sharpness = uniform('sharpness'), offset = uniform('offset');
  const buffer = (target, data) => {
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, data, gl.STATIC_DRAW);
  };
  const meshes = parts.map(({ positions, normals, indices }) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buffer(gl.ARRAY_BUFFER, positions);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    buffer(gl.ARRAY_BUFFER, normals);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 0, 0);
    buffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    return { vao, size: indices.length };
  });
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(4 / 255, 11 / 255, 22 / 255, 1);
  gl.depthFunc(gl.LEQUAL);
  return ({ pitch, yaw, zoom, jaw, x, y }) => {
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    gl.uniform1f(aspect, w / h);
    gl.uniform1f(sharpness, h / 980);
    gl.uniform4f(pose, pitch, yaw, zoom, jaw);
    gl.uniform2f(offset, x, y);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // Internal translucency, nearest-surface depth, then sharp bone contours.
    for (let i = 0; i < 3; i++) {
      if (i) gl.enable(gl.DEPTH_TEST);
      else gl.disable(gl.DEPTH_TEST);
      gl.colorMask(i !== 1, i !== 1, i !== 1, true);
      gl.uniform1i(pass, i);
      meshes.forEach(({ vao, size }, j) => {
        gl.uniform1f(part, j);
        gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, size, gl.UNSIGNED_SHORT, 0);
      });
    }
  };
}

export async function mountModel(container, signal) {
  signal?.throwIfAborted();
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw Error('WebGL 2 unavailable');
  const events = new AbortController();
  const listen = (type, handler) => canvas.addEventListener(type, handler, { signal: events.signal });
  let frame = 0, observer;
  function destroy() {
    if (events.signal.aborted) return;
    signal?.removeEventListener('abort', destroy);
    events.abort();
    observer?.disconnect();
    cancelAnimationFrame(frame);
    canvas.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  signal?.addEventListener('abort', destroy, { once: true });
  try {
    const parts = await readParts(events.signal);
    events.signal.throwIfAborted();
    const render = createRenderer(gl, parts);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const initial = () => ({ pitch: .08, yaw: -.79, zoom: 1, jaw: 0, x: 0, y: 0 });
    const pose = initial(), target = initial();
    let drag, previous = 0;
    function draw(time) {
      if (events.signal.aborted) return;
      frame = 0;
      const speed = reduced.matches ? 1 : 1 - Math.exp(-Math.min(time - previous, 32) / 61);
      previous = time;
      let active = false;
      for (const key in target) {
        const delta = target[key] - pose[key];
        if (Math.abs(delta) < .001 || speed === 1) pose[key] = target[key];
        else {
          pose[key] += delta * speed;
          active = true;
        }
      }
      render(pose);
      if (active) refresh();
    }
    function refresh() {
      if (!frame && !events.signal.aborted) frame = requestAnimationFrame(draw);
    }
    function resize() {
      const ratio = Math.min(2, devicePixelRatio || 1, 1800 / (container.clientWidth || 630));
      const width = Math.round((container.clientWidth || 630) * ratio);
      const height = Math.round((container.clientHeight || 630 * 1100 / 1280) * ratio);
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    function reset() {
      target.yaw %= Math.PI * 2;
      if (target.yaw > Math.PI - .79) target.yaw -= Math.PI * 2;
      if (target.yaw < -Math.PI - .79) target.yaw += Math.PI * 2;
      pose.yaw = target.yaw;
      Object.assign(target, initial());
      refresh();
    }
    function zoom(factor, x = 0, y = 0) {
      const next = Math.min(2.65, Math.max(.72, target.zoom * factor));
      // Hold the feature under the cursor at the same screen position.
      const ratio = next / target.zoom;
      const limit = Math.max(0, next - 1);
      const anchor = (pan, point) => Math.max(-limit, Math.min(limit, point + (pan - point) * ratio));
      target.x = anchor(target.x, x);
      target.y = anchor(target.y, y);
      target.zoom = next;
      refresh();
    }
    function rotate(dx, dy) {
      target.yaw += dx;
      target.pitch = Math.max(-1.46, Math.min(1.46, target.pitch + dy));
      pose.yaw = target.yaw;
      pose.pitch = target.pitch;
      refresh();
    }
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '颅骨模型。拖动或用方向键旋转，滚轮或加减键缩放。');
    listen('pointerdown', (e) => {
      if (e.button !== 0 || drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = e;
      canvas.style.cursor = 'grabbing';
    });
    listen('pointermove', (e) => {
      if (drag?.pointerId !== e.pointerId) return;
      const step = Math.PI * 1.6 / canvas.getBoundingClientRect().width;
      rotate((e.clientX - drag.clientX) * step, (e.clientY - drag.clientY) * step);
      drag = e;
    });
    listen('lostpointercapture', () => {
      drag = undefined;
      canvas.style.cursor = 'grab';
    });
    listen('wheel', (e) => {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const x = 2 * (e.clientX - rect.left) / rect.width - 1;
      const y = 1 - 2 * (e.clientY - rect.top) / rect.height;
      zoom(Math.exp(-e.deltaY * (e.deltaMode ? .08 : .002)), x, y);
    });
    listen('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '+' || e.key === '=') zoom(1.18);
      else if (e.key === '-') zoom(1 / 1.18);
      else if (e.key === 'ArrowLeft') rotate(-.17, 0);
      else if (e.key === 'ArrowRight') rotate(.17, 0);
      else if (e.key === 'ArrowUp') rotate(0, -.17);
      else if (e.key === 'ArrowDown') rotate(0, .17);
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    listen('webglcontextlost', () => {
      destroy();
      container.dispatchEvent(new Event('modellost'));
    });
    resize();
    if (gl.isContextLost()) throw Error('Lost WebGL context');
    container.append(canvas);
    observer = new ResizeObserver(resize);
    observer.observe(container);
    return { reset, jaw(open) { target.jaw = open ? 1 : 0; refresh(); }, destroy };
  } catch (error) {
    destroy();
    throw error;
  }
}
