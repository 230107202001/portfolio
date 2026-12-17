import { mountButterfly } from './garden-butterfly.js';

// The blossoms and poppy pods use the pencil study. All stalks and leaves
// are drawn on their own curves, rooted just beyond the edges of the page.
const atlas = {
  poppy: [10, 24, 405, 380],
  cup: [454, 71, 345, 277],
  bud: [921, 74, 260, 284],
  corn: [18, 443, 396, 352],
  side: [478, 483, 334, 271],
  pod: [915, 457, 260, 327],
  white: [24, 839, 387, 385],
  cosmos: [443, 857, 380, 329],
  gold: [849, 851, 393, 365],
};

// Each stem has a blossom (centre, width, tilt in degrees), a root and
// a quadratic control point. Coordinates are local to the corner.
const beds = [
  {
    edge: 'top',
    side: 'left',
    w: 337,
    h: 229,
    flowers: [
      ['side', 54, 93, 35, -15, -12, 191, 14, 96],
      ['bud', 178, 55, 10, 6, -5, 184, 147, 137],
      ['corn', 110, 72, 47, 11, -6, 172, 78, 78],
      ['white', 37, 64, 16, 9, -12, 160, 8, 87],
      ['bud', 255, 124, 12, 95, -4, 202, 137, 64],
      ['pod', 160, 108, 9, 68, -6, 205, 76, 107],
      ['gold', 97, 137, 31, 16, -12, 196, 64, 131],
      ['gold', 130, 106, 18, -22, -6, 190, 108, 155],
      ['bud', 214, 71, 9, 68, -6, 189, 171, 100],
    ],
    sprays: [
      [-16, 179, 41, 19, 165, 31, 'wheat'],
      [-7, 202, 106, 28, 286, 46, 'wheat'],
      [-14, 132, 2, 53, 37, 23, 'blue'],
      [-28, 215, 33, 142, 132, 171, 'green'],
      [-8, 189, 107, 85, 226, 102, 'leaf'],
    ],
  },
  {
    edge: 'top',
    side: 'right',
    w: 510,
    h: 245,
    flowers: [
      ['pod', 463, 32, 23, -21, 525, 202, 488, 113],
      ['pod', 442, 73, 22, -15, 521, 213, 447, 119],
      ['bud', 312, 26, 10, -72, 514, 218, 423, 67],
      ['side', 260, 54, 39, -4, 518, 162, 361, 126],
      ['bud', 308, 54, 11, -19, 509, 177, 309, 108],
      ['bud', 425, 107, 14, -52, 534, 224, 464, 132],
      ['corn', 408, 177, 33, 4, 540, 241, 452, 149],
      ['gold', 269, 152, 18, -12, 543, 202, 358, 71],
      ['gold', 315, 120, 36, 5, 556, 213, 408, 96],
      ['cosmos', 207, 114, 59, -25, 550, 229, 356, 80],
      ['poppy', 364, 70, 78, -29, 550, 247, 454, 93],
    ],
    sprays: [
      [534, 196, 228, -42, 36, 117, 'wheat'],
      [546, 206, 271, -11, 94, 87, 'green'],
      [527, 204, 314, 80, 243, 148, 'leaf'],
      [525, 241, 494, 129, 352, 147, 'green'],
      [525, 190, 474, 111, 504, 46, 'leaf'],
      [516, 198, 335, 22, 188, 56, 'green'],
    ],
  },
  {
    edge: 'bottom',
    side: 'left',
    w: 790,
    h: 350,
    flowers: [
      ['pod', 46, 110, 34, 11, 23, 370, 20, 209],
      ['bud', 116, 99, 11, -39, 38, 368, 85, 202],
      ['white', 146, 113, 23, -5, 68, 375, 96, 160],
      ['bud', 441, 133, 19, 128, 331, 371, 425, 32],
      ['side', 286, 133, 59, -6, 108, 356, 221, 194],
      ['corn', 225, 166, 52, 3, 117, 360, 197, 202],
      ['bud', 337, 164, 13, 13, 223, 365, 285, 229],
      ['cup', 382, 157, 64, 31, 285, 372, 324, 245],
      ['gold', 279, 187, 33, -18, 213, 351, 211, 264],
      ['gold', 314, 214, 38, 2, 238, 363, 235, 268],
      ['white', 265, 231, 42, 13, 182, 357, 239, 252],
      ['pod', 304, 280, 19, 26, 270, 362, 284, 315],
      ['cosmos', 439, 215, 77, 18, 299, 375, 382, 248],
      ['corn', 345, 254, 59, 7, 263, 364, 302, 297],
      ['side', 406, 298, 43, 5, 335, 374, 372, 303],
      ['cup', 539, 269, 46, 24, 443, 371, 534, 294],
      ['corn', 643, 314, 31, 1, 584, 367, 622, 319],
      ['white', 71, 270, 25, -15, 43, 361, 69, 283],
      ['gold', 179, 267, 21, 21, 133, 361, 142, 274],
      ['gold', 15, 257, 35, -16, 3, 365, 20, 284],
      ['cosmos', 478, 292, 26, 18, 369, 374, 450, 289],
      ['white', 105, 279, 33, 4, 65, 355, 83, 297],
      ['gold', 46, 235, 29, -6, 3, 364, 39, 269],
      ['poppy', 124, 186, 143, 26, 38, 374, 69, 262],
      ['gold', 548, 317, 21, 34, 474, 374, 534, 326],
    ],
    sprays: [
      [75, 368, 161, 4, 301, 47, 'wheat'],
      [47, 379, 144, 72, 282, 97, 'blue'],
      [173, 363, 325, 137, 486, 185, 'green'],
      [279, 385, 448, 107, 580, 111, 'lace'],
      [357, 361, 514, 208, 573, 244, 'lace'],
      [204, 364, 268, 224, 391, 200, 'lace'],
      [327, 375, 450, 265, 565, 199, 'lace'],
      [393, 388, 495, 183, 629, 184, 'wheat'],
      [465, 353, 612, 124, 704, 156, 'blue'],
      [521, 360, 650, 136, 756, 189, 'green'],
      [0, 345, 3, 201, 13, 141, 'lace'],
      [230, 369, 305, 238, 386, 203, 'leaf'],
      [359, 390, 505, 274, 601, 276, 'leaf'],
      [145, 380, 223, 206, 326, 182, 'green'],
    ],
  },
  {
    edge: 'bottom',
    side: 'right',
    w: 640,
    h: 290,
    flowers: [
      ['bud', 166, 196, 11, 21, 102, 305, 93, 235],
      ['gold', 211, 179, 18, -12, 230, 318, 200, 217],
      ['bud', 237, 169, 11, -21, 218, 314, 245, 212],
      ['bud', 274, 187, 10, 57, 197, 306, 228, 204],
      ['cup', 285, 217, 49, -9, 255, 310, 271, 238],
      ['white', 344, 171, 60, -8, 398, 318, 381, 198],
      ['side', 387, 195, 48, -28, 345, 328, 385, 205],
      ['corn', 579, 163, 39, 9, 493, 333, 558, 184],
      ['pod', 517, 149, 22, -17, 534, 320, 555, 169],
      ['pod', 548, 118, 21, -12, 540, 313, 563, 170],
      ['cup', 474, 111, 89, 8, 533, 317, 529, 186],
      ['gold', 320, 251, 28, -13, 271, 325, 290, 269],
      ['corn', 359, 243, 37, -15, 323, 318, 346, 253],
      ['gold', 402, 232, 22, -1, 373, 323, 391, 270],
    ],
    sprays: [
      [211, 326, 169, 161, 88, 203, 'lace'],
      [337, 322, 207, 243, 90, 262, 'green'],
      [393, 324, 415, 157, 437, 145, 'lace'],
      [501, 313, 569, 115, 656, 96, 'blue'],
      [534, 333, 578, 106, 644, 77, 'wheat'],
      [569, 346, 585, 209, 661, 140, 'leaf'],
      [301, 319, 432, 214, 512, 186, 'green'],
    ],
  },
];

const pigments = [
  '#6b874d',
  '#93a052',
  '#90a270',
  '#a8b975',
  '#588173',
  '#7a9263',
  '#bcc681',
  '#b49f59',
];
const rad = Math.PI / 180;
function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function stroke(ctx, x, y, cx, cy, ex, ey, ink, width) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.stroke();
}

// Taper both ends and add a broken line of graphite along the midrib.
function blade(ctx, x, y, dx, dy, wide, color, bow) {
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len,
    ny = dx / len;
  const cx = x + dx * 0.56 + nx * bow,
    cy = y + dy * 0.56 + ny * bow;
  ctx.fillStyle = color + '87';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx + nx * wide, cy + ny * wide, x + dx, y + dy);
  ctx.quadraticCurveTo(cx - nx * wide, cy - ny * wide, x, y);
  ctx.fill();
  stroke(ctx, x, y, cx, cy, x + dx, y + dy, color + 'ac', 0.77);
  if (wide > 3)
    stroke(ctx, x, y, cx - nx * wide, cy - ny * wide, x + dx, y + dy, '#61573580', 0.54);
}
function undergrowth(ctx, bed, index) {
  const bottom = bed.edge === 'bottom',
    right = bed.side === 'right';
  const random = randomSource(76 + index);
  const { w, h } = bed;
  const count = bottom ? 295 : 12;
  for (let i = 0; i < count; i++) {
    const u = random();
    const color = pigments[Math.floor(random() * pigments.length)];
    const x = bottom ? (right ? w * (1 - u * 0.915) : w * u * 0.86) : right ? w + 3 : -3;
    const y = bottom ? h + random() * 14 : h * (0.73 + random() * 0.24);
    const lean = right ? -1 : 1;
    const rise = bottom ? (1 - u * 0.79) * (25 + random() * 126) : 11 + random() * 66;
    const width = bottom ? (random() - 0.26) * rise * 1.65 : 6 + random() * 107;
    const bend = (random() - 0.8) * rise * 0.47;
    ctx.globalAlpha = 0.46 + random() * 0.46;
    blade(ctx, x, y, lean * width, -rise, random() * 5 + 0.8, color, bend * lean);
    if (i % 3 === 0) {
      for (let j = 0; j < 4; j++)
        stroke(
          ctx,
          x + j,
          y,
          x + lean * width * 0.28 + j,
          y - rise * 0.71,
          x + lean * width + j * 1.3,
          y - rise + random() * 4,
          color + '80',
          0.48,
        );
    }
  }
  ctx.globalAlpha = 1;
}

// Cache the fine side shoots at double resolution. At runtime a shoot only
// needs a rotation to follow the local tangent of its parent stalk.
function shoot(doc, kind) {
  const image = doc.createElement('canvas');
  image.width = 200;
  image.height = 100;
  const c = image.getContext('2d');
  c.scale(2, 2);
  c.translate(4, 45);
  c.lineCap = 'round';
  const random = randomSource(187);
  if (kind === 'lace') {
    for (let j = 0; j < 3; j++) {
      const x = 30 + random() * 23,
        y = -15 - random() * 14;
      stroke(c, 0, 0, x * 0.7, y * 0.2, x, y, '#8d8a43cf', 1.1);
      for (let k = 0; k < 5; k++) {
        const theta = k * 2.4;
        const a = x + 3 * Math.cos(theta),
          b = y + 3 * Math.sin(theta);
        c.beginPath();
        c.ellipse(a, b, 3.2, 2.65, theta, 0, Math.PI * 2);
        c.fillStyle = '#fffef7';
        c.fill();
        c.strokeStyle = '#b69b6777';
        c.lineWidth = 0.57;
        c.stroke();
      }
      c.fillStyle = '#e7a735';
      c.beginPath();
      c.arc(x, y, 1.9, 0, 2 * Math.PI);
      c.fill();
    }
  } else if (kind === 'leaf') {
    stroke(c, 0, 0, 34, -5, 68, -36, '#80935a', 0.95);
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.6) / 8;
      const top = i % 2 ? 1 : -1;
      blade(
        c,
        t * 68,
        -10 * t - 26 * t * t,
        12 + random() * 8,
        -5 + top * 11,
        4 + random() * 3,
        '#74924a',
        -3,
      );
    }
  } else {
    const colors = { wheat: '#d9a34f', blue: '#6581ae', green: '#90a254' };
    const color = colors[kind];
    for (let j = 0; j < 2; j++) {
      const dx = kind === 'green' ? 34 + random() * 15 : 14 + random() * 11;
      const dy = -random() * 10 - 9;
      c.globalAlpha = 0.41 + random() * 0.27;
      blade(c, 0, 0, dx, dy, (kind === 'green' ? 3 : 5) * random() + 1.3, color, dy * 0.24);
      stroke(c, 0, 0, dx * 0.38, dy * 0.83, dx * 1.13, dy * 1.05, color, 0.6);
    }
  }
  return image;
}

function makeStem(x, y, bx, by, tx, ty, kind, art, random) {
  const branches = [];
  const length = Math.hypot(tx - x, ty - y);
  const count =
    kind === 'lace' ? 9 : kind === 'leaf' ? 5 : kind ? Math.min(11, Math.ceil(length / 25)) : 2;
  for (let j = 0; j < count; j++) {
    const last = j === count - 1;
    // Bare gaps between adjacent leaves lighten the whole silhouette.
    branches.push({
      t: kind ? 0.24 + (0.72 * (j + random() * 0.4)) / count : 0.11 + random() * 0.41,
      image: kind && (last || j >= 2) ? art[kind] : art.leaf,
      flip: j % 2 ? 1 : -1,
      size: (last ? 0.42 : 0.43 + random() * 0.5) * (kind ? Math.min(length / 210, 1) : 0.74),
    });
  }
  return {
    x,
    y,
    bx,
    by,
    tx,
    ty,
    branches,
    ink: pigments[Math.floor(random() * 6)],
    width: kind ? 1.02 : 1.74,
    phase: random() * Math.PI * 2,
    flex: Math.min(13, length * 0.057) * (0.71 + random() * 0.42),
    nx: (y - ty) / length,
    ny: (tx - x) / length,
  };
}

function drawStem(ctx, stem, time, offset, image) {
  const { x, y, phase, flex, nx, ny, ink, width } = stem;
  // Long waves move across the desk. The free tip lags behind the middle,
  // and each head nods a little according to the stiffness of its stem.
  const phaseX = (stem.tx + offset) * 0.006;
  const wind =
    0.62 * Math.sin(time * 1.41 - phaseX) +
    0.34 * Math.sin(time * 2.18 - phaseX * 1.7 + phase * 0.28) +
    0.14 * Math.sin(time * 3.21 + phase);
  const bend = flex * wind;
  const mid = flex * 0.28 * (wind + 0.24 * Math.cos(time * 1.41 - phaseX));
  const bx = stem.bx + nx * mid,
    by = stem.by + ny * mid;
  const tx = stem.tx + nx * bend,
    ty = stem.ty + ny * bend;
  stroke(ctx, x, y, bx, by, tx, ty, ink + 'd0', width);
  stroke(ctx, x - 0.73, y, bx - 0.73, by, tx - 0.46, ty, '#92864f92', 0.71);
  for (const branch of stem.branches) {
    const { t, flip, size } = branch;
    const s = 1 - t;
    const px = s * s * x + 2 * s * t * bx + t * t * tx,
      py = s * s * y + 2 * s * t * by + t * t * ty;
    const heading = Math.atan2(s * (by - y) + t * (ty - by), s * (bx - x) + t * (tx - bx));
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(heading + flip * 0.055 * wind);
    ctx.scale(size, flip * size);
    ctx.drawImage(branch.image, -4, -45, 100, 50);
    ctx.restore();
  }
  if (!stem.species) return;
  const { species, angle, size } = stem;
  const [sx, sy, sw, sh] = atlas[species];
  const height = (size * sh) / sw;
  ctx.save();
  ctx.translate(tx, ty);
  ctx.rotate(angle * rad + 0.068 * wind + 0.025 * Math.sin(2.8 * time + phase));
  ctx.drawImage(image, sx, sy, sw, sh, -size / 2, -height / 2, size, height);
  ctx.restore();
}

function plant(doc, root, bed, index, art, flowers) {
  const box = doc.createElement('div');
  const back = doc.createElement('canvas');
  const front = doc.createElement('canvas');
  box.style[bed.side] = '0';
  box.append(back, front);
  root.append(box);
  if (bed.edge === 'bottom' && bed.side === 'right') {
    const visitor = doc.createElement('div');
    visitor.className = 'garden-visitor';
    box.append(visitor);
    mountButterfly(visitor);
  }
  const random = randomSource(157 + index);
  const stems = bed.sprays.map(([x, y, bx, by, tx, ty, kind]) =>
    makeStem(x, y, bx, by, tx, ty, kind, art, random),
  );
  for (const [species, tx, ty, size, angle, x, y, bx, by] of bed.flowers) {
    const stem = makeStem(x, y, bx, by, tx, ty, null, art, random);
    stem.species = species;
    stem.angle = angle;
    stem.size = size;
    stem.width = Math.max(0.88, Math.min(3, size * 0.041));
    stem.flex *= 1 - Math.min(size / 330, 0.4);
    stems.push(stem);
  }
  const ctx = front.getContext('2d');
  let offset = 0;
  return {
    resize(scale, density, top) {
      const { w, h } = bed;
      offset = bed.side === 'right' ? 1595 - w : 0;
      box.style[bed.edge] = (bed.edge === 'bottom' ? 0 : top) + 'px';
      box.style.width = w * scale + 'px';
      box.style.height = h * scale + 'px';
      for (const canvas of [back, front]) {
        canvas.width = Math.round(w * scale * density);
        canvas.height = Math.round(h * scale * density);
        const c = canvas.getContext('2d');
        c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
        c.lineCap = 'round';
        c.imageSmoothingQuality = 'medium';
      }
      undergrowth(back.getContext('2d'), bed, index);
    },
    paint(time) {
      ctx.clearRect(0, 0, bed.w, bed.h);
      for (const stem of stems) drawStem(ctx, stem, time, offset, flowers);
    },
  };
}

export async function mountGarden(layer) {
  const doc = layer.ownerDocument;
  const win = doc.defaultView;
  const home = doc.getElementById('home');
  const flowers = new win.Image();
  flowers.src = new URL('spring-flowers.png', import.meta.url).href;
  await flowers.decode();
  const root = doc.createElement('div');
  root.className = 'spring-garden';
  root.setAttribute('aria-hidden', 'true');
  home.prepend(root);
  const art = {};
  for (const type of ['blue', 'wheat', 'leaf', 'green', 'lace']) art[type] = shoot(doc, type);
  const gardens = beds.map((bed, i) => plant(doc, root, bed, i, art, flowers));
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0,
    last = 0,
    frame = 0;
  function draw() {
    for (const garden of gardens) garden.paint(time);
  }
  function resize() {
    const scale = Math.min(win.innerWidth / 1595, win.innerHeight / 986);
    const density = Math.min(win.devicePixelRatio || 1, 2, 2.5 / scale);
    const top = Math.max(54, doc.querySelector('.mast').getBoundingClientRect().height * 0.78);
    for (const garden of gardens) garden.resize(scale, density, top);
    draw();
  }
  function tick(now) {
    if (last) time += Math.min(now - last, 50) * 0.001;
    last = now;
    draw();
    frame = win.requestAnimationFrame(tick);
  }
  function sync() {
    const still =
      home.hidden ||
      doc.hidden ||
      reduced.matches ||
      doc.body.classList.contains('paused') ||
      home.classList.contains('reading-plates') ||
      home.classList.contains('in-flight');
    root.toggleAttribute('data-still', still);
    if (still) {
      win.cancelAnimationFrame(frame);
      frame = last = 0;
    } else if (!frame) frame = win.requestAnimationFrame(tick);
  }
  const observer = new win.MutationObserver(sync);
  observer.observe(home, { attributes: true, attributeFilter: ['hidden', 'class'] });
  observer.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener('change', sync);
  doc.addEventListener('visibilitychange', sync);
  win.addEventListener('resize', resize);
  resize();
  sync();
}
