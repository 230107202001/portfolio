import { swallow } from './origami.js';
import { turnPage } from './page-turn.js';

// The four loose sketches and the open book share the same source and artwork.
const plates = [
  {
    id: 'flower',
    title: '山茶花研究',
    latin: 'Camellia',
    work: '拈花成画',
    points: [
      [
        56,
        27,
        'bloom',
        '五圈花瓣',
        '这朵山茶由 38 片花瓣组成。最外面两圈各有 9 片，再往里是 8 片、7 片和 5 片。每一圈都错开一点，花心才会显得紧，外缘才舒展。',
      ],
      [
        72,
        52,
        'botanical',
        '卷边与细脉',
        '从瓣根向外看，细脉像一把打开的折扇。它们贴着花瓣起伏，转到侧面，亮光沿卷边移动，凹处的朱砂色更深。',
      ],
      [
        21,
        53,
        'study',
        '花苞与枝叶',
        '试着沿主枝向上看。小花苞长在枝条转折的地方，两片叶子一前一后，遮住一小段枝干，让花萼和花冠之间有了层次。',
      ],
    ],
  },
  {
    id: 'hand',
    title: '手骨结构',
    latin: 'Hand bones',
    work: '骨镜',
    points: [
      [
        17,
        50,
        'fingers',
        '掌心的五个点',
        '张开手掌，试着只弯曲手指。指尖会走过一段长弧，掌心却几乎没动。取手腕和四个指根的平均位置，透视镜就能稳稳跟住掌心。',
      ],
      [
        48,
        30,
        'hand',
        '指节怎样弯曲',
        '手部模型把 27 块骨骼按手掌和手指分组。掌骨先定下整只手的朝向，再沿着相邻关节的连线旋转每节指骨，弯曲动作就从指根传到了指尖。',
      ],
      [
        56,
        85,
        'hand',
        '拇指的方向',
        '顺着下方单独伸出的骨列看，拇指离开了其余四指的平面。画轮廓时先留出虎口的空隙，两节指骨和指根的转向才看得清。',
      ],
    ],
  },
  {
    id: 'skull',
    title: '头骨结构',
    latin: 'Cranium',
    work: '骨镜',
    points: [
      [
        40,
        52,
        'mesh',
        '眼眶与颧弓',
        '头骨转到斜侧面，眼眶下方的颧骨向耳前延伸，形成一座细窄的骨弓。透过弓下的空隙，可以分清面部轮廓与后方的骨面。',
      ],
      [
        46,
        78,
        'jaw',
        '下颌的转折',
        '从下巴沿着骨头的下缘往后看，线条在下颌角处突然转向上方，接近耳前。把下颌单独标成橙色，牙列和关节的位置就清楚了。',
      ],
      [
        63,
        21,
        'tissue',
        '颅骨之内',
        '额骨、顶骨和枕骨勾出颅顶的弧线。让颅骨与脑组织共用同一个观察角度，透视镜滑过头顶时，就能对照两层轮廓的弧度。',
      ],
    ],
  },
  {
    id: 'garden',
    title: '春庭拾景',
    latin: 'Spring courtyard',
    work: '春庭之外',
    points: [
      [
        20,
        77,
        'scene-1',
        '湖湾与纸鸢',
        '从庭院向外飞，能看到湖湾边的水车。短片从水面起步，近处的水车匆匆掠过，远山几乎不动。高处那只金鱼纸鸢，标出燕群飞得有多低。',
      ],
      [
        48,
        46,
        'scene-2',
        '穿过春庭',
        '跟着纸燕抬高视线。花枝先从左侧盖住一角，接着露出门楼、圆窗和池塘。镜头越过院墙时，纸折的屋脊刚好从脚下滑过。',
      ],
      [
        79,
        59,
        'scene-3',
        '双桥与屋檐',
        '飞出庭院，机位退到九只纸燕身后。红色的桥拱先从画面下方划过，两岸屋檐向外退开，中间那条水道一直通到集市。',
      ],
    ],
    start: 1,
  },
];

const arrow = (flip = false) =>
  `<svg viewBox="0 0 26 24" aria-hidden="true" ${flip ? 'style="rotate:180deg"' : ''}><path d="M3 12H23M14 3L23 12 14 21"/></svg>`;
const number = (i) => String(i + 1).padStart(2, '0');
const art = (plate) => `<span class="charcoal ${plate.id}" aria-hidden="true"></span>`;

export function mountGuide(layer, pencils) {
  const doc = layer.ownerDocument,
    win = doc.defaultView;
  const by = (selector, el = doc) => el.querySelector(selector);
  const home = by('#home'),
    world = by('#world');
  const tools = by('.canvas-controls'),
    studies = by('.studies');
  const noMotion = () =>
    win.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    doc.body.classList.contains('paused');
  home.classList.add('with-plates');
  studies.setAttribute('aria-label', '四张观察手稿');
  studies.innerHTML = `
    <svg class="cord-notes" viewBox="0 0 810 92" aria-hidden="true">
      <path d="M7 9 Q394 109 801 0" stroke="#aa9169" stroke-width="2.5"/>
      <circle cx="7" cy="9" r="6" stroke="none" fill="#b14430"/>
      <circle cx="801" cy="1" r="6" stroke="none" fill="#b14430"/>
    </svg>` +
    plates
      .map(
        (plate, i) => `
    <button type="button" data-plate="${plate.id}" aria-label="请画布精灵带我看${plate.title}" class="loose-page">
      ${art(plate)}
      <span class="plate-name"><i>${number(i)}</i>${plate.title}</span>
      <span class="peg" aria-hidden="true"></span>
    </button>`,
      )
      .join('');
  const entries = Array.from(studies.querySelectorAll('[data-plate]'));
  const trigger = doc.createElement('button');
  trigger.className = 'guide-trigger';
  trigger.setAttribute('aria-label', '纸燕导览，打开四张观察手稿');
  trigger.innerHTML = `<span class="swallow-home">${swallow('nest')}</span>
    <span class="swallow-label">手稿导览<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M5 23L23 5M6 5H23V22"/></svg></span>`;
  const previousBird = by('.bird', world);
  if (previousBird) previousBird.replaceWith(trigger);
  else world.append(trigger);
  const guide = doc.createElement('section');
  guide.className = 'field-guide';
  guide.hidden = true;
  guide.setAttribute('aria-label', '画布精灵的观察手稿');
  guide.innerHTML = `
    <div class="guide-desk">
      <button class="guide-back" type="button">${arrow(true)}返回画布</button>
      <div class="journal-label"><i></i>观察手稿 <span>FIELD NOTES</span></div>
      <div class="guide-book">
        <div class="paper-pile"></div>
        <div class="guide-leaf left-leaf">
          <div class="guide-heading"><em></em><h2></h2><i></i></div>
          <div class="specimen"></div>
          <p class="tip-note">点选图中标记，查看细节</p>
        </div>
        <div class="guide-leaf right-leaf">
          <article class="observations">
            <figure><img alt=""><div class="trace-detail" aria-hidden="true"></div><span></span></figure>
            <div class="finding" aria-live="polite" aria-atomic="true"><small></small><h3></h3><p></p></div>
          </article>
        </div>
        <div class="swallow-perch">${swallow('page')}</div>
        <div class="guide-rings" aria-hidden="true">${'<i></i>'.repeat(15)}</div>
        <div class="guide-tabs" role="group" aria-label="直接翻到手稿">
          ${['山茶', '手骨', '头骨', '春庭'].map((name, i) => `<button type="button" data-station="${i}">${name}</button>`).join('')}
        </div>
      </div>
      <div class="guide-pager">
        <button type="button" class="guide-prev" aria-label="上一张手稿">${arrow(true)}</button>
        <span class="guide-count"></span>
        <button type="button" class="guide-next" aria-label="下一张手稿">${arrow()}</button>
      </div>
    </div>`;
  home.append(guide);
  const desk = by('.guide-desk', guide),
    back = by('.guide-back', guide);
  const book = by('.guide-book', guide);
  const perch = by('.swallow-perch', guide);
  const tabs = Array.from(guide.querySelectorAll('[data-station]'));
  const stage = by('.specimen', guide),
    notes = by('.observations', guide);
  const traveler = doc.createElement('div');
  traveler.className = 'guide-flight';
  traveler.hidden = true;
  traveler.innerHTML = `<svg class="swallow-trail" aria-hidden="true"><defs><mask id="revealed-trail" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><path pathLength="1"/></mask></defs><path pathLength="1" mask="url(#revealed-trail)"/></svg><div>${swallow('flight')}</div>`;
  home.append(traveler);
  const bird = by('div', traveler),
    traceMask = by('mask path', traveler),
    trail = by('.swallow-trail > path', traveler);
  let current = 0,
    previous,
    travels = [],
    entered = false,
    photos,
    cancelTurn,
    queued;
  function measure() {
    const height = win.innerHeight - by('.mast').getBoundingClientRect().height;
    guide.style.top = win.innerHeight - height + 'px';
    desk.style.setProperty(
      '--book-scale',
      Math.min((win.innerWidth - 22) / 1180, (height - 4) / 680, 1.6),
    );
  }
  function read(index, animate = true) {
    const plate = plates[current];
    const [, , file, title, body] = plate.points[index];
    by('img', notes).src = 'assets/' + file + '.webp';
    by('img', notes).alt = plate.work + ' · ' + title;
    by('figure span', notes).textContent = plate.work;
    by('figure', notes).classList.toggle('study-image', file === 'hand' || file === 'study');
    const trace = by('.trace-detail', notes);
    trace.innerHTML = '';
    if (file === 'hand') {
      const diagram =
        index === 1
          ? '<path d="M201 18Q333 -8 366 116"/><polyline points="371 102 366 116 354 108"/>'
          : '<path d="M85 121Q157 184 251 213"/><polyline points="240 201 251 213 237 217"/>';
      trace.innerHTML = `<svg viewBox="0 0 410 226">${diagram}</svg>`;
    }
    if (file === 'study')
      trace.innerHTML =
        '<svg viewBox="0 0 410 226"><path d="M120 93Q119 68 151 84Q176 103 161 126Q133 156 119 112Q117 101 120 93Z"/></svg>';
    by('small', notes).textContent = '细节  ' + number(index);
    by('h3', notes).textContent = title;
    by('p', notes).textContent = body;
    stage
      .querySelectorAll('button')
      .forEach((button, j) => button.setAttribute('aria-pressed', j === index));
    if (animate && !noMotion())
      notes.animate(
        [
          { opacity: 0.25, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 280, easing: 'ease-out' },
      );
  }
  const wrap = (index) => ((index % plates.length) + plates.length) % plates.length;
  function present(index) {
    current = wrap(index);
    const plate = plates[current];
    guide.dataset.page = stage.dataset.art = plate.id;
    by('.guide-heading h2', guide).textContent = plate.title;
    by('.guide-heading em', guide).textContent = number(current);
    by('.guide-heading i', guide).textContent = plate.latin;
    by('.guide-count', guide).textContent = number(current) + '  /  04';
    stage.innerHTML =
      art(plate) +
      plate.points
        .map(
          ([x, y, , title], i) =>
            `<button class="hotspot" data-detail="${i}" aria-label="${title}" title="${title}" style="left:${x}%;top:${y}%">${i + 1}</button>`,
        )
        .join('');
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === current));
    read(plate.start || 0, false);
  }

  function stopFlight() {
    travels.forEach((anim) => anim.cancel());
    travels = [];
    traveler.hidden = true;
    home.classList.remove('in-flight');
    if (!entered) guide.hidden = true;
  }
  const center = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  // Fly from the resting place to the chosen loose sketch, then follow the camera into the notebook.
  function fly(origin, via, destination, leaving = false) {
    if (noMotion()) return;
    const [x, y] = center(origin),
      [u, v] = center(via),
      [a, b] = center(destination);
    const radius = Math.min(144, win.innerWidth * 0.105);
    const reach = Math.min(radius, Math.hypot(a - u, b - v) * 0.32, Math.hypot(x - u, y - v) * 0.5);
    // One continuous tangent through the sketch. The first and final control points
    // aim along the fold from the fork of the tail to the tip of the beak.
    const sign = leaving ? 1 : -1;
    const route = `M${x} ${y} C${x + radius} ${y - radius * 0.44} ${u - sign * reach} ${v + sign * reach * 0.47} ${u} ${v} S${a - radius * 0.78} ${b + radius * 0.34} ${a} ${b}`;
    home.classList.add('in-flight');
    traveler.hidden = false;
    trail.setAttribute('d', route);
    traceMask.setAttribute('d', route);
    const points = [],
      length = trail.getTotalLength();
    const startScale = origin.getBoundingClientRect().width / bird.offsetWidth;
    const endScale = destination.getBoundingClientRect().width / bird.offsetWidth;
    const framesCount = 100;
    let yaw = 0,
      landing;
    for (let i = 0; i <= framesCount; i++) {
      const t = i / framesCount,
        s = t * length,
        p = trail.getPointAtLength(s);
      const before = trail.getPointAtLength(Math.max(0, s - 12));
      const after = trail.getPointAtLength(Math.min(length, s + 12));
      const heading = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI + 24;
      const delta = ((((heading - yaw + 180) % 360) + 360) % 360) - 180;
      yaw += Math.max(-9, Math.min(9, delta));
      // Keep the banking continuous across the ±180 degree boundary, then settle.
      const turn = Math.min(1, Math.max(0, (t - 0.77) / 0.23));
      if (turn > 0) landing ??= Math.round(yaw / 360) * 360;
      const angle = yaw + ((landing ?? yaw) - yaw) * turn * turn * (3 - 2 * turn);
      const size = startScale + (endScale - startScale) * t + Math.sin(t * Math.PI) * 0.21;
      points.push({
        transform: `translate(${p.x}px,${p.y}px) translate(-50%,-50%) rotate(${angle}deg) scale(${size})`,
      });
    }
    const settings = {
      duration: leaving ? 870 : 1330,
      easing: 'cubic-bezier(.36,0,.32,1)',
      fill: 'both',
    };
    const flight = bird.animate(points, settings);
    travels.push(
      flight,
      traceMask.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], settings),
      trail.animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }], settings),
    );
    const frames = [
      { opacity: 1, translate: '-50% -50%' },
      { opacity: 0, translate: 'calc(-50% - 64vw) -50%' },
    ];
    const shift = {
      duration: leaving ? 540 : 660,
      delay: leaving ? 0 : 470,
      easing: 'cubic-bezier(.46,0,.19,1)',
      fill: 'both',
    };
    travels.push(world.animate(leaving ? frames.reverse() : frames, shift));
    const enter = [
      { opacity: 0, translate: 'calc(-50% + 72vw) -50%' },
      { opacity: 1, translate: '-50% -50%' },
    ];
    travels.push(desk.animate(leaving ? enter.reverse() : enter, shift));
    const fade = [{ opacity: 1 }, { opacity: 0 }];
    travels.push(layer.animate(leaving ? fade.reverse() : fade, shift));
    const start = win.getComputedStyle(home).backgroundPositionX.split(',')[0];
    const slide = [
      { backgroundPositionX: start },
      { backgroundPositionX: `calc(${start} - 49vw)` },
    ];
    travels.push(home.animate(leaving ? slide.reverse() : slide, shift));
    flight.onfinish = () => {
      if (travels.includes(flight)) stopFlight();
    };
  }
  function open(index, origin) {
    if (entered) return;
    stopFlight();
    pencils.deactivate();
    previous = origin;
    entered = true;
    present(index);
    // Decode the first photos during the opening flight. Keep the image
    // objects available so a turn can reuse the decoded resources.
    photos ??= plates.map((plate) => {
      const photo = new win.Image();
      photo.src = 'assets/' + plate.points[plate.start || 0][2] + '.webp';
      photo.decode().catch(() => {}); // The regular <img> can retry on demand.
      return photo;
    });
    measure();
    guide.hidden = false;
    guide.inert = false;
    // Toggle interactivity on the animated layers themselves so they don't
    // retain a parent's inert style when the return animation is cancelled.
    world.inert = layer.inert = tools.inert = true;
    fly(by('.swallow-home', trigger), entries[index], perch);
    home.classList.add('reading-plates');
    back.focus({ preventScroll: true });
  }
  function close(animate = true) {
    if (!entered) return;
    const interrupt = travels.length > 0 || !!cancelTurn;
    cancelTurn?.();
    cancelTurn = queued = null;
    stage.inert = false;
    stopFlight();
    entered = false;
    home.classList.remove('reading-plates');
    world.inert = layer.inert = tools.inert = false;
    if (!interrupt && animate && !home.hidden)
      fly(perch, entries[current], by('.swallow-home', trigger), true);
    guide.inert = true;
    guide.hidden = !travels.length;
    if (animate && !home.hidden) previous?.focus({ preventScroll: true });
  }
  function turn(index) {
    if (cancelTurn) {
      queued = wrap(index) === current ? null : index;
      return;
    }
    if (wrap(index) === current) return;
    stopFlight();
    notes.getAnimations().forEach((animation) => animation.cancel());
    if (noMotion()) return present(index);
    stage.inert = true;
    cancelTurn = turnPage(
      book,
      index > current,
      () => present(index),
      () => {
        stage.inert = false;
        cancelTurn = null;
        if (queued != null) {
          const next = queued;
          queued = null;
          turn(next);
        }
      },
    );
  }
  const step = (delta) => turn((queued ?? current) + delta);
  trigger.onclick = () => open(0, trigger);
  entries.forEach((button, i) => (button.onclick = () => open(i, button)));
  tabs.forEach((el, i) => (el.onclick = () => turn(i)));
  stage.onclick = (e) => {
    const pin = e.target.closest('[data-detail]');
    if (pin) read(+pin.dataset.detail);
  };
  by('.guide-next', guide).onclick = () => step(1);
  by('.guide-prev', guide).onclick = () => step(-1);
  back.onclick = () => close();
  win.addEventListener(
    'keydown',
    (e) => {
      if (!entered || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (['+', '=', '-', '0'].includes(e.key)) return e.stopPropagation();
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  win.addEventListener('resize', () => {
    stopFlight();
    if (entered) measure();
  });
  function dismiss() {
    close(false);
    stopFlight();
  }
  by('.mast').addEventListener('click', (e) => {
    if (e.target.closest('a')) dismiss();
  });
  return dismiss;
}
