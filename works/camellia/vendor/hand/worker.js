// A classic worker is required because the bundled Wasm loader calls importScripts().
let detector;
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      const { createLandmarker } = await import('./runtime.js');
      detector = await createLandmarker();
      self.postMessage({ type: 'ready' });
      return;
    }
    const { landmarks, handedness, worldLandmarks } = detector.detectForVideo(data.bitmap, data.time);
    self.postMessage({ type: 'result', landmarks, handedness, worldLandmarks });
  } catch (error) {
    self.postMessage({ type: 'error', message: String(error.message || error) });
  } finally {
    data.bitmap?.close();
  }
};
