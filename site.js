'use strict';
const $ = (s, root = document) => root.querySelector(s);
const all = (s, root = document) => Array.from(root.querySelectorAll(s));
const num = (i) => String(i + 1).padStart(2, '0');
const mobile = matchMedia('(max-width: 760px) and (pointer: coarse)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const icons = {
  ne: 'M5 19 19 5M5 5h14v14',
  down: 'M12 3V21M5 14l7 7 7-7',
  up: 'M12 21V3M5 10l7-7 7 7',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  fit: 'M3 9V4q0-1 1-1h5M15 3h5q1 0 1 1v5M3 15v5q0 1 1 1h5M15 21h5q1 0 1-1v-5',
  cursor: 'M3 2 21 15l-8 1-4 6L3 2Z',
  hand: 'M7.7 12V4a1.55 1.55 0 0 1 3.1 0v6-7a1.55 1.55 0 0 1 3.1 0v7-6a1.55 1.55 0 0 1 3.1 0v7-4a1.55 1.55 0 0 1 3.1 0v7.4c0 4-2.8 7.4-7.5 7.4-2.8 0-4.7-1.3-6.3-3.7l-4.1-6.4c-1.3-2.6 1.1-3.8 3.1-1.7l2.4 2.9Z',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4v16l13-8Z',
  close: 'M5 5l14 14M19 5 5 19',
  left: 'M21 12H3M10 5l-7 7 7 7',
  right: 'M3 12h18M14 5l7 7-7 7',
};
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[name] + '"/></svg>'
  );
}
function controls(scope) {
  all('[data-icon]', scope).forEach((el) => {
    el.innerHTML = icon(el.dataset.icon);
    if (el.ariaLabel) el.title = el.ariaLabel;
  });
}
const home = $('#home'),
  world = $('#world'),
  viewport = $('#viewport'),
  page = $('#page'),
  viewer = $('#viewer');
const gh = 'https://github.com/230107202001';
const pages = 'https://230107202001.github.io/';
const external = ' target="_blank" rel="noopener noreferrer"';
const focusFrame =
  '<span class="frame" aria-hidden="true">' +
  [
    [0, 0],
    [50, 0],
    [100, 0],
    [0, 50],
    [100, 50],
    [0, 100],
    [50, 100],
    [100, 100],
  ]
    .map(([x, y]) => '<i style="--x:' + x + '%;--y:' + y + '%"></i>')
    .join('') +
  icon('cursor') +
  '</span>';
const featured = projects;
const latest = featured.length - 1;
const state = {
  x: 0,
  y: 0,
  zoom: 0.6,
  scale: 1,
  selected: latest,
  paused: reduce.matches,
  process: false,
  tool: 'pointer',
};
const gameBadge = `<span class="game-play">
  <svg viewBox="0 0 36 26" aria-hidden="true">
    <path d="M12 4C6 4 5 6 3 13S2 23 5 23c3 0 6-5 7-5h12c1 0 4 5 7 5s4-3 2-10-3-9-9-9Z"/>
    <path d="M8 11h6m-3-3v6m12-2h.3m3.6-3h.3"/>
  </svg>试玩
</span>`;
function projectDate(p) {
  return `<time datetime="${p.date.replace('.', '-')}">${p.date}</time>`;
}
function cardLink(p, process) {
  if (process) return '#' + p.id + '/process';
  return p.game ? p.url : '#' + p.id;
}
function cardLabel(p, i, process) {
  const label = process ? p.subtitle : p.title;
  const date = i === latest && !process ? projectDate(p) : '';
  return '<small>' + num(i) + '</small>' + label + icon('ne') + date + (p.game && !process ? gameBadge : '');
}
function cardAction(p, process) {
  if (process) return '查看' + p.title + '创作过程';
  return p.game ? '试玩' + p.title + '（在新标签页打开）' : '打开' + p.title;
}
$('#cards').innerHTML = featured
  .map(
    (p, i) => `
  <div class="card-wrap" data-key="${p.id}">
    <a class="card paper${p.game ? ' game-link' : ''}" href="${cardLink(p, false)}"${p.game ? external : ''} aria-label="${cardAction(p, false)}" draggable="false">
      <span class="visual">${clip(p)}<img data-study-src="assets/${p.studies[p.id === 'swallow' ? 1 : 0][0]}.webp" alt=""></span>
      <span class="label">${cardLabel(p, i, false)}</span>
      ${i === 0 ? '<span class="tape"></span>' : ''}${focusFrame}
    </a>
  </div>`,
  )
  .join('');
const cards = all('.card-wrap');
controls(document);
function select(i) {
  state.selected = i;
  cards.forEach((c, k) => c.classList.toggle('selected', k === i));
}
select(state.selected);
cards.forEach((card, i) => {
  card.addEventListener('pointerenter', (e) => {
    if (!gesture && e.pointerType === 'mouse' && state.tool === 'pointer') select(i);
  });
  card.addEventListener('focusin', () => select(i));
});
function showProcess(value) {
  state.process = value;
  home.classList.toggle('process-mode', value);
  all('[data-view]').forEach((el) =>
    el.setAttribute('aria-pressed', String((el.dataset.view === 'process') === value)),
  );
  cards.forEach((c, i) => {
    const p = featured[i];
    const still = $('[data-study-src]', c);
    if (value && !still.src) still.src = still.dataset.studySrc;
    const link = $('.card', c);
    link.href = cardLink(p, value);
    link.setAttribute('aria-label', cardAction(p, value));
    if (p.game) link.target = value ? '_self' : '_blank';
    $('.label', c).innerHTML = cardLabel(p, i, value);
  });
  $('.island p').textContent = value ? 'PROCESS NOTES' : 'SELECTED WORKS';
  syncMedia();
}
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const map = $('.map'),
  scope = $('.map b');
const tiles = cards.map(() => {
  const tile = document.createElement('span');
  map.insertBefore(tile, map.querySelector('i'));
  return tile;
});
function mapCard(c, i) {
  const rect = tiles[i].style;
  rect.left = 8 + (c.offsetLeft + Number(c.dataset.x || 0)) / 1600 * 83 + '%';
  rect.top = 6 + (c.offsetTop + Number(c.dataset.y || 0)) / 750 * 88 + '%';
  rect.width = c.offsetWidth / 1600 * 83 + '%';
  rect.height = c.offsetHeight / 750 * 88 + '%';
  rect.rotate = getComputedStyle(c).getPropertyValue('--angle');
}
new ResizeObserver(() => cards.forEach(mapCard)).observe(world);
function boardVisible() {
  return !home.hidden && !home.classList.contains('show-profile');
}
function paintBoard() {
  if (!boardVisible()) return;
  if (mobile.matches) {
    world.style.transform = '';
    return;
  }
  const w = viewport.clientWidth,
    h = viewport.clientHeight;
  state.scale = Math.min(w / 1600, h / 750);
  const scale = state.scale * state.zoom;
  const dx = (state.x = clamp(state.x, -scale * 750, scale * 750));
  const dy = (state.y = clamp(state.y, -scale * 365, scale * 365));
  world.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')';
  home.style.backgroundPosition = 'calc(50% + ' + dx + 'px) calc(50% + ' + dy + 'px)';
  home.style.backgroundSize = 22 * scale + 'px ' + 22 * scale + 'px';
  $('#percent').textContent = Math.round(state.zoom * 100) + '%';
  $('[data-action=in]').disabled = state.zoom >= 2.2;
  $('[data-action=out]').disabled = state.zoom <= 0.6;
  const mw = Math.min(100, 83 / state.zoom),
    mh = Math.min(100, 88 / state.zoom);
  Object.assign(scope.style, {
    width: mw + '%',
    height: mh + '%',
    left: 50 - mw / 2 - (dx * 83) / (1600 * scale) + '%',
    top: 50 - mh / 2 - (dy * 88) / (750 * scale) + '%',
  });
}
function resetBoard(restore) {
  Object.assign(state, { x: 0, y: 0, zoom: 0.6 });
  if (restore) {
    cards.forEach((c, i) => {
      c.removeAttribute('style');
      delete c.dataset.x;
      delete c.dataset.y;
      mapCard(c, i);
    });
    select(latest);
    setTool('pointer');
  }
  paintBoard();
}
function setTool(tool) {
  state.tool = tool;
  home.dataset.tool = tool;
  all('[data-action=pan],[data-action=pointer]').forEach((b) =>
    b.setAttribute('aria-pressed', b.dataset.action === tool),
  );
}
function zoomTo(z, fx = 0, fy = 0) {
  z = clamp(Math.round(z * 100) / 100, 0.6, 2.2);
  const ratio = z / state.zoom;
  state.x = fx + (state.x - fx) * ratio;
  state.y = fy + (state.y - fy) * ratio;
  state.zoom = z;
  paintBoard();
}
let gesture = null,
  blockClick = false;
viewport.addEventListener('pointerdown', (e) => {
  if (mobile.matches || e.button !== 0 || e.target.closest('button') || gesture) return;
  const card = state.tool === 'pointer' ? e.target.closest('.card-wrap') : null;
  if (card) select(cards.indexOf(card));
  gesture = {
    id: e.pointerId,
    card,
    ox: e.clientX,
    oy: e.clientY,
    x: card ? Number(card.dataset.x || 0) : state.x,
    y: card ? Number(card.dataset.y || 0) : state.y,
  };
});
viewport.addEventListener('pointermove', (e) => {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  const x = e.clientX - g.ox,
    y = e.clientY - g.oy;
  if (!g.moving && Math.hypot(x, y) < 5) return;
  if (!g.moving) {
    g.moving = true;
    viewport.setPointerCapture(g.id);
    viewport.classList.add('dragging');
    g.card?.classList.add('gripped');
  }
  if (g.card) {
    const c = g.card,
      s = state.zoom * state.scale;
    const left = clamp(c.offsetLeft + g.x + x / s, 0, 1600 - c.offsetWidth);
    const top = clamp(c.offsetTop + g.y + y / s, 0, 750 - c.offsetHeight);
    c.dataset.x = left - c.offsetLeft;
    c.dataset.y = top - c.offsetTop;
    c.style.setProperty('--shift-x', c.dataset.x + 'px');
    c.style.setProperty('--shift-y', c.dataset.y + 'px');
    mapCard(c, cards.indexOf(c));
  } else {
    state.x = g.x + x;
    state.y = g.y + y;
    paintBoard();
  }
});
function drop(e) {
  if (!gesture || e.pointerId !== gesture.id) return;
  blockClick = !!gesture.moving;
  setTimeout(() => (blockClick = false), 0);
  gesture.card?.classList.remove('gripped');
  viewport.classList.remove('dragging');
  gesture = null;
}
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
viewport.addEventListener(
  'click',
  (e) => {
    if (blockClick) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);
viewport.addEventListener(
  'wheel',
  (e) => {
    if (mobile.matches || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const r = viewport.getBoundingClientRect();
    zoomTo(
      state.zoom * Math.exp(-0.0018 * clamp(e.deltaY, -150, 150)),
      e.clientX - r.width / 2,
      e.clientY - r.top - r.height / 2,
    );
  },
  { passive: false },
);
function goToPoint(e) {
  const r = map.getBoundingClientRect();
  state.x = ((0.5 - (e.clientX - r.left) / r.width) * 1600 * state.scale * state.zoom) / 0.83;
  state.y = ((0.5 - (e.clientY - r.top) / r.height) * 750 * state.scale * state.zoom) / 0.88;
  paintBoard();
}
map.addEventListener('pointerdown', (e) => {
  map.setPointerCapture(e.pointerId);
  goToPoint(e);
});
map.addEventListener('pointermove', (e) => {
  if (map.hasPointerCapture(e.pointerId)) goToPoint(e);
});
function fitWindow() {
  // A split desktop window keeps the two columns and the same set of tools.
  const ratio = mobile.matches ? 1 : Math.min(1, innerWidth / 940, innerHeight / 570);
  document.documentElement.style.setProperty('--desk-scale', ratio);
  if (boardVisible()) paintBoard();
}
window.addEventListener('resize', fitWindow);
fitWindow();
mobile.addEventListener('change', () => resetBoard(true));
document.addEventListener('click', (e) => {
  const view = e.target.closest('[data-view]');
  if (view) showProcess(view.dataset.view === 'process');
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'in':
      zoomTo(state.zoom + 0.15);
      break;
    case 'out':
      zoomTo(state.zoom - 0.15);
      break;
    case 'fit':
      resetBoard(true);
      break;
    case 'reset':
      resetBoard(false);
      break;
    case 'pan':
    case 'pointer':
      setTool(b.dataset.action);
      break;
    case 'map':
      if (e.detail === 0) resetBoard(false);
      break;
    case 'index':
      location.hash = 'index';
      break;
    case 'motion':
      state.paused = !state.paused && !players.every(player => player.needsPlay());
      syncMedia(!state.paused);
      break;
  }
});

const getURL = (p) => p.url || pages + p.repo + '/';
const repoURL = (p) => gh + '/' + p.repo;
let current = null,
  returnScroll = 0,
  previousFocus;
let leaveJournal;
function detail(p, isProcess) {
  const i = projects.indexOf(p),
    n = projects.length;
  const urlFor = (offset) => '#' + projects[(i + n + offset) % n].id + (isProcess ? '/process' : '');
  const credits =
    p.id === 'skull' ? '<a class="credit" href="#credits">模型署名与许可 ' + icon('ne') + '</a>' : '';
  return `
    <div class="spread">
      <div class="editorial">
        <a class="back" href="#works">${icon('left')} 返回画布</a>
        <h1>SELECTED<br>WORKS</h1>
        <div class="folio">${num(i)} <sup>/ ${String(n).padStart(2, '0')}</sup></div>
        <div class="project-title"><h2>${p.title}</h2><i>${p.english}</i></div>
        <p class="metadata">${projectDate(p)}${p.category}</p>
        <p class="summary">${isProcess ? p.note : p.description}</p>
        <div class="detail-actions">
          <a class="primary" href="${getURL(p)}"${external}>${p.action} ${icon('ne')}</a>
          <a href="${repoURL(p)}"${external}>GitHub ${icon('ne')}</a>
        </div>
      </div>
      <div class="project-art ${isProcess ? 'behind' : ''}">
        <div class="mode-switch" role="group" aria-label="项目视图">
          <a href="#${p.id}" ${isProcess ? '' : 'aria-current="page"'}>成品</a>
          <a href="#${p.id}/process" ${isProcess ? 'aria-current="page"' : ''}>创作过程</a>
        </div>
        ${
          isProcess
            ? journal(p)
            : p.id === 'skull' ? atlasMarkup() : `<div class="screen ${p.id === 'paper' ? 'coaster' : p.id}">${clip(p, true)}</div>`
        }
      </div>
      <footer class="project-foot">
        <div class="chapter-links">${projects.map((q, j) => `<a href="#${q.id}${isProcess ? '/process' : ''}" ${q === p ? 'aria-current="page"' : ''}>${num(j)}　${q.title}</a>`).join('')}</div>
        ${credits}
        <div class="detail-pager"><a href="${urlFor(-1)}" aria-label="上一个作品">${icon('left')}</a><a href="${urlFor(1)}" aria-label="下一个作品">${icon('right')}</a></div>
      </footer>
    </div>`;
}
const auxiliary = {
  index: ['作品索引', 'INDEX'],
  experience: ['我的经历', 'EXPERIENCE'],
  about: ['关于', 'ABOUT'],
  contact: ['联系', 'CONTACT'],
  credits: ['素材说明', 'CREDITS'],
};
function info(id) {
  const [cn, en] = auxiliary[id];
  let html = '';
  if (id === 'index') {
    const items = projects;
    html = items
      .map(
        (p) => `<a class="index-link" href="#${p.id}">
      <small>${num(projects.indexOf(p))}</small>
      <img src="${previews[p.id]}" data-cover="${p.id}" alt="">
      <div><h2>${p.title}</h2><p>${p.category}</p></div>${projectDate(p)}${icon('ne')}
    </a>`,
      )
      .join('');
  }
  if (id === 'credits') {
    html = `<div class="copy small"><h2>骨镜与解剖图层</h2>
    <p>原始模型来自 <a href="https://lifesciencedb.jp/bp3d/"${external}>BodyParts3D © DBCLS</a>，经 <a href="https://github.com/DZLimited/X-Ray-Mirror"${external}>DZLimited / X-Ray-Mirror</a> 和 <a href="${gh}/skull-mirror"${external}>Skull Mirror</a> 整理。颅骨与下颌网格经压缩，用于三维旋转与开合演示。颅骨、脑组织与手骨图重新调整了姿态、透视着色和镜头。改编模型、图像与视频采用 <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/"${external}>CC BY-SA 2.1 JP</a> 许可。</p>
    <h2>拈花成画与春庭之外</h2><p>山茶与线稿由作品集版本的三维花瓣模型生成。《春庭之外》首页封面按原速节选，详情保留完整短片。蓝色纸燕和场景分镜来自原项目，米色折纸燕为画布装饰模型。</p>
    <h2>爱丽丝梦游仙境</h2><p>城堡动态封面是用生成式工具制作的概念短片。关卡手记中的画面来自游戏实机，三维场景和编辑器使用 Three.js 构建。</p>
    <h2>纸上世界</h2><p>动态封面由游戏里的三维工具房、列车和一条用于循环演示的闭合轨道渲染。创作手记来自实际试车。场景使用 Three.js，画本与工作台背景由图像生成工具制作，手写字体采用 Long Cang 和 Zhi Mang Xing。</p>
    <h2>字体</h2><p>Noto Serif SC · LXGW WenKai Mono TC · Bodoni Moda · Anton。字体随附 SIL Open Font License。</p></div>`;
  }
  return `<div class="info ${id}"><a class="back" href="#works">${icon('left')} 返回画布</a><div class="info-title"><h1>${en}</h1><span>${cn}</span></div><section>${html}</section></div>`;
}
// Keep project journeys on the desk, but reserve the drawing tools for Works.
const profileRoutes = new Set(['experience', 'about', 'contact']);
let activeProfile = null;
let paperMounted = false;
let leaveAtlas;
function openProfile(key) {
  if (key === activeProfile) return;
  activeProfile = key;
  showProfile(key, projects);
}
function route() {
  const [key, mode] = location.hash.slice(1).split('/');
  const p = projects.find((item) => item.id === key);
  const wasHome = boardVisible();
  const atHome = !p && !Object.hasOwn(auxiliary, key);
  const profile = profileRoutes.has(key) ? key : null;
  const onPaper = atHome || !!profile;
  leaveJournal?.();
  leaveJournal = null;
  leaveAtlas?.();
  leaveAtlas = null;
  releaseMedia();
  if (viewer.open) closeStudy(false);
  if (page.contains(viewer)) document.body.append(viewer);
  if (wasHome && !atHome) {
    returnScroll = window.scrollY;
    previousFocus = document.activeElement;
  }
  current = p || null;
  home.hidden = !onPaper;
  home.classList.toggle('show-profile', !!profile);
  openProfile(profile);
  if (onPaper && !paperMounted && window.self === window.top) {
    paperMounted = true;
    mountHome().catch(error => console.warn('画布装饰加载失败', error));
  }
  page.hidden = onPaper;
  document.body.classList.toggle('reading', !onPaper);
  all('.mast nav a').forEach((a) =>
    a.hash === '#' + (atHome || p || key === 'index' ? 'works' : key === 'credits' ? 'about' : key)
      ? a.setAttribute('aria-current', 'page')
      : a.removeAttribute('aria-current'),
  );
  document.title = (p?.title || auxiliary[key]?.[0] || '精选作品') + ' · Q. Portfolio';
  page.innerHTML = onPaper ? '' : p ? detail(p, mode === 'process') : info(key);
  if (atHome) {
    if (wasHome && key === 'works') {
      resetBoard(true);
      showProcess(false);
    } else paintBoard();
    if (!wasHome) {
      window.scrollTo(0, returnScroll);
      previousFocus?.focus({ preventScroll: true });
    }
  } else if (profile) {
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, 0);
    page.tabIndex = -1;
    page.focus({ preventScroll: true });
  }
  controls(page);
  if ($('.atlas')) leaveAtlas = mountAtlas($('.atlas'));
  all('[data-cover]', page).forEach(el => upgradeImage(el, 'assets/light/' + el.dataset.cover + '.webp'));
  if ($('.study-scroll')) leaveJournal = initJournal(p);
  watchVideos();
}
let studyIndex = 0,
  studyOrigin;
function showStudy(i) {
  studyIndex = i;
  const [file, title, desc] = current.studies[i];
  const img = $('img', viewer);
  img.src = 'assets/' + file + '.webp';
  img.alt = title;
  const heading = document.createElement('strong');
  heading.textContent = title;
  $('figcaption', viewer).replaceChildren(heading, desc);
  $('.viewer-count', viewer).textContent =
    num(i) + ' / ' + String(current.studies.length).padStart(2, '0');
}
function openStudy(card) {
  studyOrigin = card;
  const panel = card.closest('.behind');
  panel.append(viewer);
  showStudy(Number(card.dataset.study));
  // Keep the surrounding site available while hiding the covered controls from Tab.
  for (const child of panel.children) if (child !== viewer) child.inert = true;
  viewer.show();
  syncMedia();
}
function stepStudy(direction) {
  const count = current.studies.length;
  showStudy((studyIndex + direction + count) % count);
  if (!reduce.matches) {
    $('figure', viewer).animate(
      [
        { opacity: 0.45, transform: 'translateX(' + direction * 18 + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 250, easing: 'ease-out' },
    );
  }
}
function closeStudy(restore = true) {
  viewer.close();
  for (const child of viewer.parentElement.children) child.inert = false;
  if (restore) studyOrigin?.focus({ preventScroll: true });
  studyOrigin = null;
  syncMedia();
}
page.addEventListener('click', (e) => {
  const el = e.target.closest('[data-study]');
  if (el) openStudy(el);
});
viewer.addEventListener('click', (e) => {
  const step = e.target.closest('[data-step]');
  if (step) stepStudy(Number(step.dataset.step));
  else if (e.target === viewer || e.target.closest('.close')) closeStudy();
});
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  if (viewer.open) {
    if (e.key === 'Escape') closeStudy();
    else if (e.key === 'ArrowLeft') stepStudy(-1);
    else if (e.key === 'ArrowRight') stepStudy(1);
    else return;
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape') {
    if (!boardVisible()) location.hash = 'works';
    else resetBoard(true);
  }
  if (
    current &&
    !e.target.matches('input, [role=slider]') &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key)
  ) {
    const pager = all('.detail-pager a');
    pager[e.key === 'ArrowLeft' ? 0 : 1].click();
  }
  if (boardVisible() && !mobile.matches) {
    if (e.key === '+' || e.key === '=') zoomTo(state.zoom + 0.15);
    if (e.key === '-') zoomTo(state.zoom - 0.15);
    if (e.key === '0') resetBoard(false);
  }
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('hashchange', route);
window.addEventListener('pageshow', syncMedia);
new MutationObserver(syncMedia).observe(home, { attributes: true, attributeFilter: ['class'] });
route();

function initStudies(board, getZoom) {
  let drag = null,
    suppress = false;
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('figure,button');
    if (!el || e.button !== 0 || mobile.matches) return;
    const x = Number.parseFloat(el.style.getPropertyValue('--dx')) || 0,
      y = Number.parseFloat(el.style.getPropertyValue('--dy')) || 0;
    drag = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, x, y };
    suppress = false;
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !(e.buttons & 1)) return;
    const amount = getZoom();
    const { el, sx, sy, x, y } = drag,
      dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (!suppress && Math.hypot(dx, dy) < 5) return;
    suppress = true;
    el.setPointerCapture(e.pointerId);
    all('figure,button', board).forEach((t) => (t.style.zIndex = t === el ? '3' : ''));
    el.style.setProperty(
      '--dx',
      clamp(
        x + dx / amount,
        34 - el.offsetWidth - el.offsetLeft,
        board.clientWidth - 34 - el.offsetLeft,
      ) + 'px',
    );
    el.style.setProperty(
      '--dy',
      clamp(
        y + dy / amount,
        34 - el.offsetHeight - el.offsetTop,
        board.clientHeight - 34 - el.offsetTop,
      ) + 'px',
    );
  });
  board.addEventListener('pointercancel', () => {
    drag = null;
    suppress = false;
  });
  board.addEventListener('pointerup', () => {
    drag = null;
    setTimeout(() => (suppress = false), 0);
  });
  board.addEventListener(
    'click',
    (e) => {
      if (suppress) e.stopImmediatePropagation();
    },
    true,
  );
}
