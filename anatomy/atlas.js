// Positions are normalised to the uncropped 1280 x 1100 render, independent of
// the display scale. The lens and the anatomy plate share the same camera.
const skullPoints = [
  ['额骨','FRONTAL',31,31,0,26,'额骨从前额向下延伸，构成眼眶上缘。沿蓝色弧线往后看，能找到它与顶骨交界的骨缝。'],
  ['眼眶','ORBIT',37,54,0,50,'眼眶的开口朝前，深处向后收窄。蓝白色亮边描出了几块骨骼围成的眶缘。'],
  ['牙列','TEETH',32,76,0,77,'上排牙齿固定在上颌骨上，下排随下颌一起移动。切到三维视图，张口时可以对照两排牙齿的变化。'],
  ['冠状缝','CORONAL',53,24,1,20,'额骨和顶骨沿这条曲折的骨缝相接。放大后，细小的锯齿状边缘会更清楚。'],
  ['颧弓','ZYGOMATIC ARCH',51,59,1,53,'从眼眶外侧沿面颊向耳前延伸，颧弓像一座细桥，跨过下颌骨上方的空隙。'],
  ['下颌骨','MANDIBLE',51,78,1,79,'沿下巴往后看，骨缘在下颌角处向上转折。三维视图以耳前的关节为转轴，演示下颌开合。'],
];
const platesByLayer = {
  skull: skullPoints,
  lens: [skullPoints[0], skullPoints[1], skullPoints[2],
    ['大脑','CEREBRUM',56,31,1,24,'透视镜内保留了大脑表面的沟和回。移动镜片，观察这些起伏怎样贴合颅腔的弧度。'],
    skullPoints[4], skullPoints[5]],
  brain: [
    ['额叶','FRONTAL LOBE',34,30,0,27,'额叶位于大脑前方，前缘顺着额骨的曲面向下弯折，底面在眼眶上方。'],
    ['颞叶','TEMPORAL LOBE',49,49,0,57,'沿大脑外侧的深沟向下看，颞叶从太阳穴附近向后延伸，在小脑前上方。'],
    ['顶叶','PARIETAL LOBE',58,21,1,19,'顶叶位于大脑上部，向后接近枕叶。图中浅色的脑回与较暗的脑沟交错排列。'],
    ['枕叶','OCCIPITAL LOBE',71,41,1,41,'枕叶位于大脑后端，弧形的外缘贴近后脑勺，下方是小脑。'],
    ['小脑','CEREBELLUM',66,57,1,64,'小脑位于枕叶下方、脑干后方。它比上方的大脑半球小，轮廓更紧凑。'],
    ['脑干','BRAINSTEM',55,69,0,76,'脑干从大脑下方向下延伸，经过小脑前方。图中向下收窄的部分通向脊髓。']
  ],
  hand: [
    ['末节指骨','DISTAL PHALANX',36.5,16,0,20,'指尖最末端的小骨头，靠近指甲的一端稍微变宽。拇指有两节指骨，其余四指各有三节。'],
    ['掌指关节','MCP JOINT',43,49,0,44,'掌骨和近节指骨在指根相接。握拳时，手背上突起的轮廓来自掌骨头。'],
    ['腕骨','CARPALS',38,84,0,78,'手腕处的八块小骨头排成两列，连接前臂和掌骨。透视材质保留了相互遮挡的骨缘。'],
    ['中节指骨','MIDDLE PHALANX',58,27,1,27,'食指的中间一节，两端分别和近节、末节指骨相接。拇指没有这一节。'],
    ['拇指','THUMB',73,54,1,51,'拇指从掌侧斜向伸出。它的掌骨与腕骨连接，能带动拇指转向其余四指。'],
    ['掌骨','METACARPALS',46.8,66,1,73,'五根掌骨从手腕向指根展开。骨镜取腕点和四个指根的平均位置，让掌心的透视镜更稳定。']
  ],
};
function atlasMarkup() {
  const layers = [['lens','透视镜'], ['skull','颅骨'], ['brain','脑组织'], ['hand','手骨']];
  return `<section class="screen atlas skull" aria-label="骨镜解剖图谱" data-layer="lens">
    <div class="plate">
      <div class="anatomy-images">
        <img class="bone-base" alt="三分之四侧位颅骨与完整下颌" src="${previews.bone}">
        <img class="tissue" alt="脑组织" src="${previews.brain}">
        <img class="hand-bones" alt="展开的手骨" src="${previews.hand}">
        <div class="scope-ring"></div>
      </div>
      <div class="callouts"></div>
      <div class="orbit-stage" hidden></div>
    </div>
    <button class="orbit-button" aria-pressed="false">
      <svg viewBox="0 0 26 26" aria-hidden="true"><path d="M24 12c0 3-5 5-11 5S2 15 2 12s5-5 11-5 11 2 11 5ZM13 2c3 0 5 5 5 11s-2 11-5 11-5-5-5-11S10 2 13 2Z" transform="rotate(28 13 13)"/></svg>
      <span>旋转 3D 模型</span>
    </button>
    <div class="atlas-footer">
      <div class="layer-buttons" role="group" aria-label="解剖图层">${layers.map(
        ([key, label]) => `<button data-layer-key="${key}" aria-pressed="${key === 'lens'}">${label}</button>`).join('')}</div>
      <div class="model-buttons" hidden>
        <button class="jaw" aria-pressed="false">张开下颌</button>
        <button class="reset-model">复位</button>
      </div>
      <span class="atlas-hint" role="status"></span>
    </div>
    <aside class="anatomy-note" hidden aria-live="polite">
      <div class="macro"><img alt=""></div>
      <article><h3></h3><p></p></article>
      <button aria-label="关闭局部放大">${icon('close')}</button>
    </aside>
  </section>`;
}

function mountAtlas(root) {
  const el = selector => $(selector, root);
  const plate = el('.plate'), callouts = el('.callouts'), note = el('.anatomy-note');
  const orbit = el('.orbit-button'), stage = el('.orbit-stage'), jaw = el('.jaw');
  const hint = el('.atlas-hint');
  const images = { skull: el('.bone-base'), brain: el('.tissue'), hand: el('.hand-bones') };
  const layers = all('[data-layer-key]', root);
  let layer = 'lens', activeMark, instance, controller, timer, retries = 0;
  const loaded = new Set();
  function upgrade(key) {
    if (loaded.has(key)) return;
    loaded.add(key);
    upgradeImage(images[key], 'anatomy/' + key + '.webp');
  }
  function moveLens(x = 55, y = 32) {
    // Keep the label on the tissue inside the aperture as it moves.
    if (layer === 'lens' && root.dataset.layer === layer) {
      const dot = el('[data-mark="3"] + i');
      if (dot) {
        const marker = x + (55 - x) * .35;
        dot.style.left = marker + '%';
        const row = y + (32 - y) * .35;
        dot.style.top = row + '%';
        const bend = Math.min(marker + Math.abs(row - 24), 78);
        el('.callouts svg path:nth-child(4)').setAttribute('d', `M${marker} ${row} L${bend} 24 H84`);
      }
    }
    plate.style.setProperty('--lens-x', x + '%');
    plate.style.setProperty('--lens-y', y + '%');
  }
  function dismiss(restore = false) {
    note.hidden = true;
    if (restore) activeMark?.focus({preventScroll:true});
    activeMark?.setAttribute('aria-pressed', 'false');
    activeMark = null;
  }
  function enlarge(button, [name, , x, y, right]) {
    if (activeMark === button) return dismiss();
    dismiss();
    activeMark = button;
    button.setAttribute('aria-pressed', 'true');
    const source = layer === 'lens' ? (name === '大脑' ? 'brain' : 'skull') : layer;
    const macro = el('.macro img');
    macro.src = images[source].src;
    images[source].onload = () => {
      if (activeMark === button) macro.src = images[source].src;
    };
    macro.style.translate = `-${x}% -${y}%`;
    el('.anatomy-note h3').textContent = name;
    el('.anatomy-note p').textContent = platesByLayer[layer][+button.dataset.mark][6];
    note.classList.toggle('note-left', !!right);
    note.hidden = false;
    if (layer === 'lens') moveLens();
  }
  el('.anatomy-note button').onclick = () => dismiss(true);
  function showLayer(key) {
    dismiss();
    layer = key;
    root.dataset.layer = key;
    layers.forEach(b => b.setAttribute('aria-pressed', b.dataset.layerKey === key));
    if (key === 'lens') { upgrade('skull'); upgrade('brain'); }
    else upgrade(key);
    hint.textContent = key === 'lens' ? '移动镜片 · 点标注放大' : '点标注查看局部';
    const points = platesByLayer[key];
    const lines = points.map(([, , x, y, right, row]) => {
      const end = right ? 84 : 16;
      const bend = x + (right ? 1 : -1) * Math.min(Math.abs(y - row), 6);
      return `<path d="M${x} ${y} L${bend} ${row} H${end}"/>`;
    });
    callouts.innerHTML = `<svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">${lines.join('')}</svg>` +
      points.map(([name, en, x, y, right, row], i) =>
        `<button data-mark="${i}" aria-pressed="false" class="${right ? 'east' : 'west'}" style="top:${row}%">
          <span>${name}</span><small lang="en">${en}</small></button>
          <i style="left:${x}%;top:${y}%"></i>`).join('');
    moveLens();
    all('button', callouts).forEach((button, i) => {
      button.onclick = () => enlarge(button, points[i]);
      button.nextElementSibling.onclick = button.onclick;
    });
  }
  layers.forEach(b => b.onclick = () => showLayer(b.dataset.layerKey));
  plate.onpointermove = e => {
    if (layer !== 'lens' || !note.hidden || instance) return;
    if (e.target.closest('.callouts button')) return moveLens();
    if (e.target.closest('.callouts i')) return;
    const rect = plate.getBoundingClientRect();
    const x = (e.clientX - rect.left) * 100 / rect.width;
    const y = (e.clientY - rect.top) * 100 / rect.height;
    // Keep the aperture over tissue, even near the chin or the edge of the panel.
    if (x < 25 || x > 75 || y < 12 || y > 64) return moveLens();
    moveLens(clamp(x, 35, 67), clamp(y, 23, clamp(x - 8, 38, 48)));
  };
  plate.onpointerleave = () => moveLens();
  plate.onclick = e => {
    if (!e.target.closest('.callouts')) dismiss();
  };
  function closeModel() {
    clearTimeout(timer);
    controller?.abort();
    controller = instance = null;
    stage.hidden = true;
    orbit.setAttribute('aria-pressed', 'false');
    el('.orbit-button span').textContent = '旋转 3D 模型';
    el('.anatomy-images').hidden = callouts.hidden = el('.layer-buttons').hidden = false;
    el('.model-buttons').hidden = true;
    showLayer(layer);
  }
  function failedModel() {
    closeModel();
    hint.textContent = '三维暂不可用，可继续看图谱';
    el('.orbit-button span').textContent = '重试 3D 模型';
  }
  stage.addEventListener('modellost', failedModel);
  function setJaw(open) {
    instance.jaw(open);
    jaw.setAttribute('aria-pressed', String(open));
    jaw.textContent = open ? '合上下颌' : '张开下颌';
  }
  jaw.onclick = () => setJaw(jaw.getAttribute('aria-pressed') !== 'true');
  el('.reset-model').onclick = () => { instance.reset(); setJaw(false); };
  orbit.onclick = async () => {
    if (controller) return closeModel();
    dismiss();
    controller = new AbortController();
    const { signal } = controller;
    el('.orbit-button span').textContent = '取消载入';
    hint.textContent = '正在载入颅骨模型…';
    timer = setTimeout(failedModel, 30000);
    try {
      const path = './anatomy/model.js' + (retries++ ? '?retry=' + retries : '');
      const { mountModel } = await import(path);
      if (signal.aborted) return;
      stage.hidden = false;
      const model = await mountModel(stage, signal);
      if (signal.aborted) return model.destroy();
      clearTimeout(timer);
      instance = model;
      dismiss();
      el('.anatomy-images').hidden = callouts.hidden = el('.layer-buttons').hidden = true;
      el('.model-buttons').hidden = false;
      orbit.setAttribute('aria-pressed', 'true');
      el('.orbit-button span').textContent = '返回图谱';
      hint.textContent = '拖动旋转 · 滚轮缩放';
      setJaw(false);
    } catch {
      if (!signal.aborted) failedModel();
    }
  };
  function escape(e) {
    if (e.key !== 'Escape') return;
    if (!note.hidden) dismiss(true);
    else if (controller) closeModel();
    else return;
    e.preventDefault();
  }
  document.addEventListener('keydown', escape, true);
  showLayer(layer);
  return () => {
    clearTimeout(timer);
    controller?.abort();
    document.removeEventListener('keydown', escape, true);
  };
}
