// The two faces of a sheet always have the same orientation in the binding:
// a photo on the right, a drawing on the reverse. Play the same bend backwards
// to turn towards the beginning of the book.
const bands = 4;
const perspective = 3200;
const samples = 32;

function paperMotion(width) {
  const strips = Array.from({ length: bands }, () => []);
  const shadow = [];
  const projection = [];
  for (let frame = 0; frame <= samples; frame++) {
    // Ease the *visible edge* across the desk. Easing the rotation itself
    // doubles the acceleration near the spine and stalls at both ends.
    const t = frame / samples;
    const position = t * t * (3 - 2 * t);
    const angle = Math.acos(1 - 2 * position);
    const lift = Math.sin(angle);
    let x = 0,
      y = 0,
      z = 0;
    for (let i = 0; i < bands; i++) {
      // Integrate from the rings outwards. The free edge turns first and
      // the bands share their boundaries even when the sheet is edge-on.
      const distance = (i + 0.5) / bands;
      const yaw = angle + (distance - 0.5) * 1.05 * lift;
      const slope = -0.048 * distance * lift;
      strips[i].push({
        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${-yaw}rad) skewY(${Math.atan(slope)}rad)`,
      });
      x += (width / bands) * Math.cos(yaw);
      y += (width / bands) * slope;
      z += (width / bands) * Math.sin(yaw);
    }
    // Perspective would otherwise push the free edge past the book at
    // takeoff and landing. Retain the vertical lift and cancel that overshoot.
    projection.push({ transform: `scaleX(${1 - z / perspective})` });
    shadow.push({
      transform: `translateX(${x}px) scaleX(${0.13 + lift * 0.49})`,
      opacity: Math.min(1, 4 * lift),
    });
  }
  return { strips, shadow, projection };
}

function copyLeaf(leaf) {
  const copy = leaf.cloneNode(true);
  copy.querySelector('[aria-live]')?.removeAttribute('aria-live');
  copy.querySelectorAll('[data-detail]').forEach((pin) => pin.removeAttribute('data-detail'));
  return copy;
}

export function turnPage(book, forward, update, done) {
  const doc = book.ownerDocument;
  const left = book.querySelector('.left-leaf');
  const right = book.querySelector('.right-leaf');
  const width = right.offsetWidth;
  const motion = paperMotion(width);
  const overlay = doc.createElement('div');
  overlay.className = 'page-turn';
  overlay.inert = true;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.setProperty('--leaf-width', width + 'px');
  overlay.innerHTML =
    '<div class="turn-bed"><div class="turn-shadow"></div></div><div class="turn-sheet"></div>';
  const bed = overlay.firstElementChild;
  const sheet = overlay.lastElementChild;
  sheet.style.perspective = perspective + 'px';
  const stationary = forward ? left : right;
  const lifting = copyLeaf(forward ? right : left);
  bed.prepend(copyLeaf(stationary));

  // The new spread is underneath from the first frame. Cover the receiving
  // side with the old page until the back of the moving sheet lands on it.
  update();
  const landing = copyLeaf(stationary);
  const front = forward ? lifting : landing;
  const back = forward ? landing : lifting;
  const animations = [];
  const timing = {
    duration: 960,
    easing: 'linear',
    direction: forward ? 'normal' : 'reverse',
    fill: 'both',
  };
  for (let i = 0; i < bands; i++) {
    const band = doc.createElement('div');
    band.className = 'turn-band';
    band.style.width = width / bands + 'px';
    band.style.setProperty('--cut', (-i * width) / bands + 'px');
    for (const leaf of [front, back]) {
      const face = doc.createElement('div');
      face.className = leaf === front ? 'turn-face front' : 'turn-face reverse';
      const tone = doc.createElement('div');
      tone.className = 'turn-tone';
      face.append(leaf.cloneNode(true), tone);
      band.append(face);
    }
    sheet.append(band);
  }
  book.append(overlay);
  const play = (el, frames) => animations.push(el.animate(frames, timing));
  play(bed.lastElementChild, motion.shadow);
  play(sheet, motion.projection);
  Array.from(sheet.children).forEach((band, i) => play(band, motion.strips[i]));
  for (const tone of sheet.querySelectorAll('.turn-tone')) {
    play(tone, [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]);
  }
  // The swallow lifts above the paper and settles as the page lands.
  play(book.querySelector('.swallow-perch'), [
    { transform: 'none' },
    { transform: 'translate(-7px, -15px) rotate(-7deg) scale(1.06)', offset: 0.6 },
    { transform: 'none' },
  ]);
  function clear() {
    animations[0].onfinish = null;
    animations.forEach((animation) => animation.cancel());
    overlay.remove();
  }
  animations[0].onfinish = () => {
    clear();
    done();
  };
  return clear;
}
