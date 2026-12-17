const clamp = value => Math.max(0, Math.min(1, value));
const frameInterval = 1000 / 20;
const aborted = () => new DOMException('已停止摄像头', 'AbortError');

const messages = {
  loading: '正在开启摄像头与本地识别',
  ready: '摄像头已就绪，请举起左手',
  active: '已识别左手',
  'wrong-hand': '检测到右手，请换左手',
  'no-hand': '请把左手完整放进镜头，先张开五指',
  uncertain: '已看到手，请将左手掌心朝向镜头，等绿色骨架出现',
  off: '摄像头已关闭'
};

// Permission prompts cannot be aborted. The caller also disposes any result that arrives late.
function bounded(promise, signal, milliseconds, timeoutMessage) {
  return new Promise((resolve, reject) => {
    const cancel = () => finish(reject, aborted());
    const timer = setTimeout(() => finish(reject, new Error(timeoutMessage)), milliseconds);
    function finish(callback, result) {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      callback(result);
    }
    signal.addEventListener('abort', cancel, { once: true });
    promise.then(value => finish(resolve, value), error => finish(reject, error));
    if (signal.aborted) cancel();
  });
}

function createWorkerBackend() {
  const worker = new Worker(new URL('./vendor/hand/worker.js', import.meta.url));
  let pending;
  let closed = false;
  function respond(error, result) {
    if (!pending) return;
    const { resolve, reject } = pending;
    pending = null;
    if (error) reject(error);
    else resolve(result);
  }
  worker.onmessage = ({ data }) => respond(data.type === 'error' ? new Error(data.message) : null, data);
  worker.onerror = event => { event.preventDefault(); respond(new Error(event.message)); };
  worker.onmessageerror = () => respond(new Error('无法读取识别结果'));
  function request(message, transfer = []) {
    return new Promise((resolve, reject) => {
      if (closed) { reject(aborted()); return; }
      pending = { resolve, reject };
      try { worker.postMessage(message, transfer); }
      catch (error) { respond(error); }
    });
  }
  return {
    init: () => request({ type: 'init' }),
    async detect(video, time) {
      const bitmap = await createImageBitmap(video);
      try { return await request({ type: 'frame', bitmap, time }, [bitmap]); }
      finally { bitmap.close(); }
    },
    close() {
      closed = true;
      worker.terminate();
      respond(aborted());
    }
  };
}

// Separate pending initializations: the upstream script loader uses global module factories.
let mainInit = Promise.resolve();
function openMainBackend(signal) {
  const task = mainInit.then(async () => {
    if (signal.aborted) throw aborted();
    const { createLandmarker } = await import('./vendor/hand/runtime.js');
    if (signal.aborted) throw aborted();
    const detector = await createLandmarker();
    if (signal.aborted) { detector.close(); throw aborted(); }
    return { detect: (video, time) => detector.detectForVideo(video, time), close: () => detector.close() };
  });
  mainInit = task.then(() => {}, () => {});
  return bounded(task, signal, 30000, '本地识别模型载入超时，请重试');
}

function readLeftHand(result, previous, aspect) {
  let selected = -1;
  let best = -Infinity;
  let rightVisible = false;
  for (let i = 0; i < result.landmarks.length; i++) {
    // Tasks Vision uses anatomical labels on *unmirrored* input. Mirror only the output x.
    const label = result.handedness[i]?.[0];
    const points = result.landmarks[i];
    if (points?.length !== 21 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) continue;
    if (!label || label.score < 0.58) continue;
    if (label.categoryName === 'Right') rightVisible = true;
    if (label.categoryName !== 'Left') continue;
    const distance = previous ? Math.hypot(1 - (points[4].x + points[8].x) / 2 - previous.x,
      (points[4].y + points[8].y) / 2 - previous.y) : 0;
    const score = label.score - distance;
    if (score > best) { best = score; selected = i; }
  }
  if (selected < 0) return { frame: null, state: rightVisible ? 'wrong-hand' : result.landmarks.length ? 'uncertain' : 'no-hand' };

  const p = result.landmarks[selected];
  const dist = (a, b) => Math.hypot((p[a].x - p[b].x) * aspect, p[a].y - p[b].y);
  const palm = Math.max(0.001, (dist(0, 9) + dist(5, 17)) / 2);
  const gap = dist(4, 8) / palm;
  const pinch = previous?.pinch ? gap < 0.47 : gap < 0.34;
  const x = clamp(1 - (p[4].x + p[8].x) / 2);
  const y = clamp((p[4].y + p[8].y) / 2);
  const travel = previous ? Math.hypot(x - previous.x, y - previous.y) : 0;
  const follow = Math.min(0.92, 0.50 + travel * 4.5);

  // Straightened finger chains have a tip-to-knuckle distance close to their total length.
  const world = result.worldLandmarks?.[selected];
  const length = world ? (a, b) => Math.hypot(world[a].x - world[b].x,
    world[a].y - world[b].y, world[a].z - world[b].z) : dist;
  let extension = 0;
  for (const base of [5, 9, 13, 17]) {
    const chain = length(base, base + 1) + length(base + 1, base + 2) + length(base + 2, base + 3);
    extension += clamp((length(base, base + 3) / Math.max(0.0001, chain) - 0.5) / 0.46);
  }
  const openness = extension / 4;
  return { state: 'active', frame: {
    x: previous ? previous.x + (x - previous.x) * follow : x,
    y: previous ? previous.y + (y - previous.y) * follow : y,
    pinch, openness: previous ? previous.openness * 0.45 + openness * 0.55 : openness,
    landmarks: p.map(point => ({ x: 1 - point.x, y: point.y })),
    handedness: 'Left'
  } };
}

function errorMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError': return '摄像头权限未开启，可在浏览器设置中允许后重试';
    case 'NotFoundError': return '未找到摄像头，请连接设备后重试';
    case 'NotReadableError': return '摄像头暂不可用，请关闭占用摄像头的应用后重试';
    default: return /[\u4e00-\u9fff]/.test(error?.message) ? error.message : '本地手势识别启动失败，请重试或换用新版浏览器';
  }
}

export function createHandInput({ video, onFrame, onStatus }) {
  let session;
  let lastStatus;
  function status(state, message = messages[state]) {
    if (lastStatus === state && state !== 'error') return;
    lastStatus = state;
    onStatus({ state, message });
  }
  function release() {
    const old = session;
    session = null;
    if (!old) return;
    old.controller.abort();
    cancelAnimationFrame(old.raf);
    old.stream?.getTracks().forEach(track => track.stop());
    if (old.stream && video.srcObject === old.stream) {
      video.pause();
      video.srcObject = null;
    }
    old.backend?.close();
    onFrame(null);
  }
  function stop() { release(); status('off'); }
  function fail(s, error) {
    if (s !== session) return;
    release();
    status('error', errorMessage(error));
  }
  async function mainFallback(s) {
    s.backend?.close();
    s.backend = null;
    s.worker = false;
    const backend = await openMainBackend(s.controller.signal);
    if (s !== session) { backend.close(); throw aborted(); }
    s.backend = backend;
  }
  async function loadBackend(s) {
    if (typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
      try {
        s.backend = createWorkerBackend();
        s.worker = true;
        await bounded(s.backend.init(), s.controller.signal, 18000, '本地识别线程载入超时');
        return;
      } catch (error) { if (s !== session) throw error; }
    }
    await mainFallback(s);
  }
  async function tick(s, now) {
    if (s !== session) return;
    try {
      if (now - s.lastTime >= frameInterval && video.readyState >= 2 && video.currentTime !== s.videoTime) {
        s.lastTime = now;
        s.videoTime = video.currentTime;
        s.lastVideoFrame = now;
        // Display the exact inference sample beneath the preview landmarks. The live
        // camera may already be several frames ahead when the worker replies.
        const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
        const width = Math.max(1, Math.round(video.videoWidth * scale));
        const height = Math.max(1, Math.round(video.videoHeight * scale));
        if (s.sample.width !== width || s.sample.height !== height) {
          s.sample.width = width;
          s.sample.height = height;
        }
        s.sampleContext.drawImage(video, 0, 0, width, height);
        let result;
        try {
          result = await bounded(Promise.resolve(s.backend.detect(s.sample, now)), s.controller.signal, 6500, '摄像头识别响应超时，请重试');
        } catch (error) {
          if (s !== session || !s.worker) throw error;
          s.previous = null;
          onFrame(null);
          status('loading');
          await mainFallback(s);
          s.lastVideoFrame = performance.now();
        }
        if (s !== session) return;
        if (result && !document.hidden) {
          const prior = now-s.lastSeen < 460 ? s.previous : null;
          const { frame, state } = readLeftHand(result, prior, video.videoWidth / video.videoHeight);
          if (frame) {
            s.previous = frame;
            s.lastSeen = now;
            frame.sample = s.sample;
          }
          onFrame(frame);
          status(state);
        }
      } else if (!document.hidden && now - s.lastVideoFrame > 12000) {
        throw new Error('摄像头画面已中断，请重试');
      }
      if (s === session) s.raf = requestAnimationFrame(time => tick(s, time));
    } catch (error) { fail(s, error); }
  }
  async function begin(s) {
    const signal = s.controller.signal;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('请在 localhost 或 HTTPS 页面中开启摄像头');
      const media = navigator.mediaDevices.getUserMedia({ audio: false, video: {
        facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 }
      } }).then(stream => {
        if (s !== session) { stream.getTracks().forEach(track => track.stop()); throw aborted(); }
        s.stream = stream;
        stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => fail(s, new Error('摄像头连接已断开，请重试')), { signal }));
        return stream;
      });
      const stream = await bounded(media, signal, 45000, '等待摄像头授权超时，允许访问后可重试');
      if (s !== session) return false;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await Promise.all([bounded(video.play(), signal, 12000, '摄像头画面未就绪，请重试'), loadBackend(s)]);
      if (s !== session) return false;
      status('ready');
      s.lastVideoFrame = performance.now();
      s.raf = requestAnimationFrame(time => tick(s, time));
      return true;
    } catch (error) { fail(s, error); return false; }
  }
  function start() {
    if (session) return session.started;
    const s = { controller: new AbortController(), lastTime: -Infinity, lastSeen: -Infinity, videoTime: -1, previous: null };
    s.sample = document.createElement('canvas');
    s.sampleContext = s.sample.getContext('2d', { alpha: false });
    session = s;
    window.addEventListener('pagehide', stop, { once: true, signal: s.controller.signal });
    document.addEventListener('visibilitychange', () => {
      s.lastVideoFrame = performance.now();
      s.previous = null;
      if (document.hidden) onFrame(null);
    }, { signal: s.controller.signal });
    status('loading');
    s.started = begin(s);
    return s.started;
  }
  return { start, stop };
}
