import { mountPencils } from './pencil.js';
import { mountGuide } from './field-guide.js';
import { mountGarden } from './spring-garden.js';

// Use the native viewport, retaining its pan, zoom and card gestures. The
// garden stays on the paper behind both the board and the three profile pages.
export async function mountHome() {
  const home = document.getElementById('home');
  const viewport = document.getElementById('viewport');
  if (viewport.querySelector('.ink-layer')) return;

  const layer = document.createElement('div');
  layer.className = 'ink-layer';
  viewport.append(layer);
  const pencils = mountPencils(layer);
  const dismissGuide = mountGuide(layer, pencils);
  function syncBoard() {
    const away = home.hidden || home.classList.contains('show-profile');
    if (away === layer.hidden) return;
    layer.hidden = away;
    if (away) {
      pencils.deactivate();
      dismissGuide();
    } else {
      pencils.schedule();
    }
  }
  new MutationObserver(syncBoard).observe(home, {
    attributes: true,
    attributeFilter: ['hidden', 'class'],
  });
  syncBoard();
  await mountGarden(layer);
}
