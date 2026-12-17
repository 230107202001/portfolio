// Mounted within the real viewport, so the paper shares its coordinates and wheel input.
export function mountPencils(layer) {
  const palette = [
    ['群青', '#1948e5', '#1031a6', '#659bff'],
    ['朱砂', '#ee4930', '#ab261c', '#ff9376'],
    ['藤黄', '#e8a11c', '#ae6811', '#ffda57'],
    ['松绿', '#238471', '#13544d', '#80c7ac'],
    ['石墨', '#32302c', '#171515', '#adaa9f'],
  ];
  const pencils = palette
    .map(
      ([name, ink, shade, light], i) =>
        `<button type="button" class="ink-pencil" data-ink="${i}" aria-label="${name}色铅笔" title="${name}" aria-pressed="false" style="--ink:${ink};--low:${shade};--hi:${light};--tilt:${[-7, -4, -1, 3, 6][i]}deg;--dx:${[-6, -12, -4, -10, -15][i]}px">
      <span class="ink-stick"><b>Q.</b> &nbsp; ARTIST &nbsp; ✧ &nbsp; 0${i + 1}</span><span class="ink-wood"></span>
    </button>`,
    )
    .join('');
  layer.innerHTML = `
  <canvas class="ink-sheet" aria-label="在画布周围的留白处涂鸦"></canvas>
  <div class="ink-kit" role="group" aria-label="彩铅工具">
    <div class="ink-caption">随手涂鸦<svg viewBox="0 0 96 9" aria-hidden="true"><path d="M2 7 Q38 -1 88 1.4 L35 7Q61 4 94 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg></div>
    ${pencils}
    <div class="ink-functions">
      <button type="button" class="ink-rubber" aria-label="橡皮擦" aria-pressed="false" title="橡皮擦"><span>Q.</span></button>
      <button type="button" class="ink-undo" aria-label="撤销" title="撤销"><svg viewBox="0 0 24 24"><path d="M9 5 3 11l6 6M4 11h10q7 0 7 8"/></svg></button>
      <button type="button" class="ink-clear" aria-label="清空涂鸦" title="清空涂鸦"><svg viewBox="0 0 24 24"><path d="M3 6h18M9 3h6M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button>
    </div>
    <div class="ink-hint" role="status"></div>
  </div>`;

  const canvas = layer.querySelector('.ink-sheet');
  const ctx = canvas.getContext('2d');
  const doc = layer.ownerDocument;
  const win = doc.defaultView;
  const home = doc.getElementById('home');
  const world = doc.getElementById('world');
  const kit = layer.querySelector('.ink-kit');
  const hint = layer.querySelector('.ink-hint');
  const pointerTool = home.querySelector('[data-action=pointer]');
  const chrome = [...doc.querySelectorAll('.wordmark, .mast nav, .canvas-controls > *')];

  const buttons = [...layer.querySelectorAll('.ink-pencil,.ink-rubber')];
  const undo = layer.querySelector('.ink-undo');
  const clear = layer.querySelector('.ink-clear');
  // Store paths in drawing coordinates. No full-resolution bitmap copies for undo.
  const strokes = [];
  const future = [];
  let originX,
    originY,
    scale,
    protectedAreas = [],
    resolution,
    width,
    height;

  let pointer,
    color = null;
  function select(i) {
    color = i;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    pointerTool.setAttribute('aria-pressed', String(i == null && home.dataset.tool !== 'pan'));
    if (i == null) {
      canvas.style.removeProperty('cursor');
      hint.textContent = '拖动画布，选笔涂鸦';
      return;
    }
    hint.textContent = (palette[i]?.[0] || '橡皮擦') + ' · 按 Esc 放下';
    const r = i === palette.length ? 12 : 4;
    const cursor = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><circle cx="14" cy="14" r="${r}" fill="${palette[i]?.[1] || '#fff9'}" stroke="${palette[i] ? 'white' : '#333'}"/></svg>`;
    canvas.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(cursor)}") 14 14, crosshair`;
  }
  function deactivate() {
    if (pointer != null) {
      if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
      pointer = null;
      update();
    }
    select(null);
  }
  buttons.forEach((b, i) => {
    b.onclick = () => {
      if (color === i) return deactivate();
      if (home.dataset.tool === 'pan') pointerTool.click();
      select(i);
    };
  });
  select(null);
  // Let Escape put down a pencil without also resetting a panned or zoomed board.
  win.addEventListener(
    'keydown',
    (e) => {
      if (home.hidden || layer.hidden || color == null || e.metaKey || e.ctrlKey || e.altKey)
        return;
      if (e.key === 'Escape' || e.key === '0') {
        deactivate();
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    },
    true,
  );
  doc.addEventListener(
    'click',
    (e) => {
      if (home.hidden || layer.hidden || color == null) return;
      if (
        e.target.closest(
          '[data-action=pointer],[data-action=pan],[data-action=fit],[data-action=reset]',
        )
      )
        deactivate();
    },
    true,
  );
  const blue = palette[0][1],
    red = palette[1][1],
    ochre = palette[2][1];
  function sketch() {
    let seed = 24;
    function random() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function pencil(color, width, d) {
      const path = new Path2D(d);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = width * 0.72;
      ctx.stroke(path);
      for (let i = 0; i < 12; i++) {
        ctx.save();
        ctx.translate((random() - 0.5) * width, (random() - 0.5) * width);
        ctx.lineWidth = 0.5 + width * 0.15;
        ctx.globalAlpha = 0.27;
        ctx.setLineDash([random() * 11 + 4, random() * 7 + 1]);
        ctx.stroke(path);
        ctx.restore();
      }
      ctx.restore();
    }
    // Loose lettering with a long, sweeping underline.
    ctx.save();
    ctx.translate(335, 130);
    ctx.rotate(-0.123);
    pencil(
      blue,
      3.5,
      'M-44 8Q-19 -11 8 -16Q23 -16 18 -2L1 43 M-9 23C9 10 53 4 62 4 M39 -16C72 -43 73 -28 54 -5C42 10 27 52 47 40Q56 35 63 27C92 10 74 -1 64 18C48 54 86 32 102 6C138 -46 113 -53 89 12Q77 52 104 27C163 -44 127 -63 111 18C105 55 129 26 134 19C121 40 141 45 150 25C158 4 140 12 137 18Q157 27 172 12M197 -20L176 19M174 31L173 33',
    );
    pencil(blue, 1.95, 'M25 55Q104 38 193 43Q160 43 99 53Q144 49 168 52');
    pencil(red, 2.6, 'M-58 -11L-73 -20M-47 -18L-55 -34M-33 -26L-32 -40');
    ctx.restore();
    pencil(
      ochre,
      2.8,
      'M555 123L554 107Q556 120 571 123Q556 123 553 141Q551 124 538 123Q550 122 554 107',
    );
    // Patterned paper swallow, inspired by the last project.
    ctx.save();
    ctx.translate(1168, 376);
    ctx.rotate(-0.28);
    pencil(
      blue,
      3,
      'M64 35Q34 16 7 34Q29 9 52 9Q72 6 82 17Q92 1 104 7L116 8L106 14L102 26Q130 26 144 62Q149 72 149 92Q129 66 88 54L68 64L43 66L6 90L27 65L-4 63L38 51L68 33Z',
    );
    pencil(
      blue,
      2,
      'M7 34Q47 14 81 17L68 34L104 26Q125 45 148 91M88 54L104 27L41 66L66 34M88 54L40 66L27 65L40 51',
    );
    pencil(
      blue,
      1.5,
      'M31 19Q55 9 73 14M16 29Q50 18 74 20M21 61L50 54L35 64L21 76 M46 54L64 43L46 59L65 49 M110 36Q128 42 143 74M115 43Q131 55 138 72M115 48L134 67M98 13l0 1',
    );
    pencil(red, 2.4, 'M109 8l6 0l-7 4');
    ctx.restore();
    pencil(red, 2.4, 'M1281 318l4 -23M1295 323l15 -15M1302 335l19 -4');
    pencil(
      ochre,
      2.6,
      'M1192 343Q1189 359 1207 361Q1191 360 1189 377Q1189 361 1172 359Q1189 361 1192 343',
    );
    // A dotted flight path disappears into the whitespace under the projects.
    ctx.save();
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = blue;
    ctx.stroke(
      new Path2D('M1179 486C1154 582 1300 593 1278 537C1249 481 1249 740 974 701Q928 696 894 678'),
    );
    ctx.restore();
    ctx.save();
    ctx.translate(865, 685);
    ctx.rotate(0.19);
    pencil(
      red,
      2.6,
      'M-3 0C-35 10 -22 -20 -5 -6C-18 -31 13 -27 4 -5C23 -26 36 2 8 1C31 13 9 33 2 7C1 28 -26 23 -3 0ZM-4 -4Q1 -9 6 -2Q9 4 0 6Q-10 5 -4 -4',
    );
    ctx.restore();
  }
  // A separate clip per element keeps overlapping UI regions protected during panning.
  function clipPaper() {
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    for (const box of protectedAreas) {
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.rect(box.left, box.top, box.width, box.height);
      ctx.clip('evenodd');
    }
    ctx.translate(originX, originY);
    ctx.scale(scale, scale);
    ctx.lineJoin = ctx.lineCap = 'round';
  }

  function trace(i, path) {
    ctx.globalCompositeOperation = palette[i] ? 'source-over' : 'destination-out';
    ctx.lineWidth = palette[i] ? 3.2 : 24;
    ctx.strokeStyle = palette[i]?.[1] || 'black';
    ctx.stroke(path);
  }
  function update() {
    undo.disabled = !strokes.length || pointer != null;
    clear.disabled = strokes.at(-1) === 'clear' || pointer != null;
  }
  function redraw() {
    ctx.restore();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    clipPaper();
    const last = strokes.lastIndexOf('clear');
    if (last < 0) sketch();
    for (let i = last + 1; i < strokes.length; i++) {
      const line = strokes[i];
      trace(line.color, line.path);
    }
    update();
  }

  function boxWithGap(rect, gap) {
    return {
      left: rect.left - gap,
      top: rect.top - gap,
      width: rect.width + 2 * gap,
      height: rect.height + 2 * gap,
    };
  }
  function layout() {
    if (home.hidden || layer.hidden) {
      if (color != null) deactivate();
      return;
    }
    width = layer.clientWidth;
    height = layer.clientHeight;
    if (!width || !height) return;
    const bounds = world.getBoundingClientRect();
    const viewport = layer.parentElement;
    const zoom = parseInt(doc.getElementById('percent').textContent, 10) / 60;
    // Keep the original proportions at 60%, with more space to draw on wider or taller displays.
    const unit = Math.min(width / 1370, viewport.clientHeight / 707);
    scale = unit * zoom;
    originX = bounds.left + bounds.width / 2 - 685 * scale;
    originY = bounds.top + bounds.height / 2 - 426 * scale;
    const gap = bounds.width * 0.024;
    const center = boxWithGap(bounds, gap);
    const kitScale = Math.min(1.25, width / 1260, height / 808, (center.left - 10) / 208);
    kit.hidden = kitScale < Math.min(0.68, width / 1420);
    if (kit.hidden && color != null) deactivate();
    kit.style.transform = 'scale(' + Math.max(0.3, kitScale) + ')';
    // Cut a hit-test hole around the artwork. Header links and tool buttons already sit above the paper.
    const l = center.left,
      t = center.top,
      r = l + center.width,
      b = t + center.height;
    canvas.style.clipPath = `path(evenodd, "M0 0H${width}V${height}H0Z M${l} ${t}H${r}V${b}H${l}Z")`;
    protectedAreas = [center, ...chrome.map((el) => boxWithGap(el.getBoundingClientRect(), 5))];
    if (!kit.hidden) protectedAreas.push(boxWithGap(kit.getBoundingClientRect(), 2));
    // Limit the backing store on very large displays, keeping CSS pixels independent of pixel density.
    resolution = Math.min(win.devicePixelRatio || 1, 2, Math.sqrt(14000000 / (width * height)));
    const w = Math.ceil(width * resolution),
      h = Math.ceil(height * resolution);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    redraw();
  }

  let nextLayout = 0;
  function schedule() {
    if (!nextLayout)
      nextLayout = win.requestAnimationFrame(() => {
        nextLayout = 0;
        layout();
      });
  }
  const changes = new win.MutationObserver(schedule);
  changes.observe(world, { attributes: true, attributeFilter: ['style'] });
  win.addEventListener('resize', schedule);
  new win.ResizeObserver(schedule).observe(layer);
  doc.fonts.ready.then(schedule);

  function step(source, destination) {
    if (pointer != null || !source.length) return;
    destination.push(source.pop());
    redraw();
  }
  undo.onclick = () => step(strokes, future);
  clear.onclick = () => {
    if (pointer != null) return;
    future.length = 0;
    strokes.push('clear');
    redraw();
  };
  doc.addEventListener('keydown', (e) => {
    if (
      home.hidden ||
      layer.hidden ||
      e.altKey ||
      !(e.metaKey || e.ctrlKey) ||
      e.key.toLowerCase() !== 'z'
    )
      return;
    e.preventDefault();
    if (e.shiftKey) step(future, strokes);
    else step(strokes, future);
  });

  function point(event) {
    return [(event.clientX - originX) / scale, (event.clientY - originY) / scale];
  }
  let previous;
  function draw(e) {
    if (pointer !== e.pointerId) return;
    const line = strokes.at(-1);
    const segment = new Path2D();
    segment.moveTo(...previous);
    const samples = e.getCoalescedEvents?.();
    for (const sample of samples?.length ? samples : [e]) {
      previous = point(sample);
      segment.lineTo(...previous);
      line.path.lineTo(...previous);
    }
    trace(line.color, segment);
  }
  canvas.onpointerdown = (e) => {
    // In browse mode the full-window sheet forwards blank drags to the native viewport.
    if (color == null || home.dataset.tool === 'pan') return;
    e.stopPropagation();
    if (e.button !== 0 || pointer != null || !e.isPrimary) return;
    if (
      protectedAreas.some(
        (a) =>
          e.clientX >= a.left &&
          e.clientX <= a.left + a.width &&
          e.clientY >= a.top &&
          e.clientY <= a.top + a.height,
      )
    )
      return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    previous = point(e);
    const path = new Path2D();
    path.moveTo(...previous);
    future.length = 0;
    strokes.push({ color, path });
    draw(e);
    update();
  };
  canvas.onpointermove = draw;
  function end(e) {
    if (pointer !== e.pointerId) return;
    pointer = null;
    update();
  }
  canvas.onpointerup = end;
  canvas.onpointercancel = end;
  canvas.onlostpointercapture = end;
  layout();
  return { deactivate, schedule };
}
