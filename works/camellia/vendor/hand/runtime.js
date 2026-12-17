import { FilesetResolver, HandLandmarker } from './vision_bundle.mjs';

// Both the worker and WebKit fallback use only files from this directory.
export async function createLandmarker() {
  const files = await FilesetResolver.forVisionTasks(new URL('./wasm', import.meta.url).href);
  return HandLandmarker.createFromOptions(files, {
    baseOptions: {
      modelAssetPath: new URL('./hand_landmarker.task', import.meta.url).href,
      delegate: 'CPU'
    },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.5
  });
}
