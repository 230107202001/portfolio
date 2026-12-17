import { swallow } from '../garden/origami.js';

const entries = [
  {
    role: 'Python 实习生',
    date: '2026.10 — 至今',
    type: '实习笔记',
    title: '从模型到实物',
    org: '浙江铬莱铂科技技术有限公司',
    illustration: 'printer',
    caption: '一层层打印成形',
    notes: [
      ['生成模型', '用 ComfyUI 把文字描述转成图像，<br>再生成 3D 模型，导出 STL 文件。'],
      ['切片试打', '编写支撑生成和切片算法，连接打印机<br>试打，再根据成品调整参数。'],
      ['语音控制', '主导开发语音助手「小莱」，将语音<br>指令转成打印任务，通过 MQTT 发给设备。'],
    ],
  },
  {
    role: '智能小车',
    detail: '后端开发',
    date: '2026.08 — 2026.09',
    type: '项目笔记',
    title: '小车看见了什么',
    org: '智能小车交通标志识别与管理系统',
    illustration: 'rover',
    caption: '记录沿途的路标',
    notes: [
      ['识别接入', '在四人团队中负责后端，用 FastAPI 接收<br>并校验 YOLO 返回的交通标志识别结果。'],
      ['状态更新', '将识别记录保存到 MySQL，用 Redis<br>缓存小车的实时状态，减少反复查询。'],
      ['历史查询', '用索引和分页优化查询，给识别记录<br>加上唯一标识，避免网络重试造成重复写入。'],
    ],
  },
  {
    role: '高中理科教学',
    detail: '实习',
    date: '2025.07 — 2025.09',
    type: '教学笔记',
    title: '从备课到答疑',
    org: '舟山嵊泗县向日葵托管公司',
    illustration: 'lesson',
    caption: '换个角度讲一遍',
    notes: [
      ['课前准备', '负责高一数学、物理和化学的教学，<br>梳理每门课的知识点，独立备课、编写讲义。'],
      ['课堂讲解', '围绕重难点组织课堂，针对每位学生<br>的薄弱环节，调整讲解思路和练习内容。'],
      ['课后答疑', '课后解答学生的问题，跟踪练习情况，<br>根据学生对知识点的掌握程度调整教学安排。'],
    ],
  },
  {
    role: '盐城工学院',
    detail: '人工智能专业',
    date: '2023.09 — 至今',
    type: '在校学习',
    title: '我的大学时光',
    org: '盐城工学院 · 人工智能专业 · 本科在读',
    illustration: 'college',
    caption: '从课堂走向实践',
    notes: [
      ['编程基础', '从 Python 程序设计和数据结构学起，<br>学习数据库原理、计算机网络与操作系统。'],
      ['人工智能', '学习机器学习、神经网络与深度学习、<br>自然语言处理等课程，通过大学英语四级。'],
      ['校园经历', '两次获得校三等奖学金，参加 TRAE<br>Friends@盐城黑客松比赛，获得优秀奖。'],
    ],
  },
];

const email = '19715152363@163.com';
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const under = `<svg aria-hidden="true" class="scribble" viewBox="0 0 176 20" style="max-height:16px" preserveAspectRatio="none" fill="currentColor"><path d="M1 15Q49 0 162 2.5Q169 3 164 4.5C133 6.5 82 8.5 35 17C66 9.5 95 7 119 5.5C65 6 38 11 2 17Q.2 17 1 15Z"/><path d="M112 11q37-6 62-5Q119 12 91 17Z"/></svg>`;
const stars = `<svg aria-hidden="true" viewBox="0 0 70 65" fill="none" stroke-linecap="round" stroke-width="2.4"><path stroke="#f6a119" d="M21 21Q22 42 43 42Q22 43 21 63Q22 43 2 41Q21 41 21 21Z"/><path stroke="#faab28" stroke-width="1.9" d="M54 3Q54 15 66 15Q54 15 54 28Q53 15 41 15Q54 14 54 3Z"/></svg>`;
const rays = `<svg aria-hidden="true" viewBox="0 0 50 50" fill="none" stroke="#ec523f" stroke-width="3.2" stroke-linecap="round"><path d="M4 38L19 44M14 12L29 28M38 3L40 18"/></svg>`;
const clip = `<svg aria-hidden="true" class="wire" viewBox="0 0 44 114" stroke-width="4" fill="none" stroke-linecap="round"><defs><linearGradient id="wire"><stop stop-color="#62441d"/><stop offset=".1" stop-color="#f0c771"/><stop offset=".22" stop-color="#c58124"/><stop offset=".38" stop-color="#774b12"/><stop offset=".8" stop-color="#f4d48a"/><stop offset=".93" stop-color="#b47829"/><stop offset="1" stop-color="#815b22"/></linearGradient></defs><path d="M3 24V19a17 17 0 0 1 34 0V88a12.25 12.25 0 0 1-24.5 0V29C12.5 17 28 17 28 29V71" stroke="url(#wire)"/><path d="M3 24V19a17 17 0 0 1 34 0V88a12.25 12.25 0 0 1-24.5 0V29C12.5 17 28 17 28 29V71" stroke="white" opacity=".72" stroke-width=".8" transform="translate(-.65 -.55)"/></svg>`;

function experience() {
  return `<section id="experience">
<div class="rail">
<div class="eyebrow"><i>02</i> Experience</div>
<h1>我的<em>经历${under}</em></h1>

          <div class="entries" role="tablist" aria-label="经历时间轴" aria-orientation="vertical">
            ${entries
              .map(
                (item, i) => `
              <button class="entry" id="timeline-${i}" type="button" role="tab" aria-controls="archive-panel" aria-selected="${!i}" tabindex="${i ? -1 : 0}">
                <svg class="ring" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M23 6C13 -1 0 10 3 20C6 30 23 29 27 17Q29 5 15 3"/></svg>
                <span class="date">${item.date}</span>
                <span class="e-title">${item.role}${item.detail ? '<small>' + item.detail + '</small>' : ''}</span>
              </button>`,
              )
              .join('')}
          </div>
        </div>
        <svg class="arr" viewBox="0 0 111 53" fill="none" stroke="#2146d9" stroke-linecap="round" stroke-width="2.1"><path d="M4 31C41 46 80 29 102 7M80 10L104 5L98 25"/></svg>
<div class="fold"><div class="kraft noise paperedge"></div>

          <div class="pages" id="archive-panel" role="tabpanel" aria-labelledby="timeline-0" tabindex="0">
            ${entries
              .map(
                (item, i) => `
              <article class="sheet paperedge noise" ${i ? 'hidden' : ''}>
                <div class="serial"><b>${item.type}</b> ${item.date}</div>
                <h2>${item.title}</h2>
                <div class="company">${item.org}</div>
                <div class="notes">
                  ${item.notes.map(([topic, note]) => `<p><b>${topic}</b>${note}</p>`).join('')}
                </div>
                <img class="print" src="profile/${item.illustration}.svg" alt="">
                <svg class="drawing-hint" viewBox="0 0 38 42" fill="none" stroke="#164997" stroke-width="1.55" stroke-linecap="round"><path d="M14 40Q34 20 7 5M7 18L5 3L19 4"/></svg>
                <div class="drawing-caption">${item.caption}</div>
              </article>`,
              )
              .join('')}
            ${clip}
          </div>
        </div>
        <div class="slides">
<div class="lab">个人作品<svg viewBox="0 0 80 28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2 1Q31 33 76 7M58 4L76 6L68 21"/></svg></div>
<a href="#camellia" class="art-project noise paperedge" style="--turn:-3.7deg"><i class="adhesive"></i><img alt="" src="assets/light/camellia.webp"><span class="caption"><i>10 月</i>拈花成画</span></a>
<a href="#skull" class="art-project noise paperedge" style="--turn:2deg"><i class="adhesive"></i><img alt="" src="assets/light/skull.webp"><span class="caption"><i>11 月</i>骨镜</span></a>
<a href="#swallow" class="art-project noise paperedge" style="--turn:-2deg"><i class="adhesive"></i><img alt="" src="assets/light/swallow.webp"><span class="caption"><i>12 月</i>春庭之外</span></a>
</div>
</section>`;
}

function about() {
  return `<section id="about">
<div class="collage">
<div class="back-note noise paperedge"></div>
<div class="photo-frame noise paperedge">
<i class="adhesive"></i>
<div class="photobox"><img src="profile/portrait.jpeg" alt="钱世杰"></div>
<div class="name">Qian Shijie<svg viewBox="0 0 120 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 9Q34 1 119 3M26 8L89 5"/></svg></div>
</div>
<div class="rays">${rays}</div>
<div class="redprint"><div class="stamp" style="--w:86px;--x:1.5%"></div></div>
<div class="hobbies">
<svg viewBox="0 0 64 42" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
<path d="M2 18L7 18M2 19L2 24L7 24M7 32L7 10L13 9L13.5 33L7 32ZM15 37L14 6L21 6L21 37Z M22 19L43 18 M21 24Q29 23 43 24M43 37L43 6L50 5L51 37L43 37ZM51 11L57 10L57 32L51 32ZM57 18L62 18L62 23L58 23"/>
<path d="M17 9L17 32M46 8L46 33M10 14L10 28M54 13L54 29" stroke-width="1.1"/>
</svg>
写代码之外，我也爱健身。
</div>
</div>
<article class="bio">
<div class="eyebrow"><i>03</i> About Me</div>
<h1>你好，我是<em>钱世杰${under}</em>。</h1><div class="spark">${stars}</div>
<div class="loc"><svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M1 10L13 4L25 10L13 16Z M5 13L5 19Q13 23 21 19L21 13M24 11V19"/></svg>盐城工学院<i></i>人工智能专业 · 本科在读</div>
<p class="intro">我喜欢把日常的小动作做进网页。在《拈花成画》里，<br>只要拇指和食指<span>轻轻一捏</span>，就能摘下一片山茶花瓣。</p>
<div class="stack-title">技术栈</div>
<div class="stack">
<div><svg viewBox="0 0 32 32"><path d="M4 6Q11 5 28 5L28 26Q17 27 4 26ZM5 10L28 10M9 15L13 18L9 22M17 21H23"/><path d="M7 8H8M11 8H12" stroke-width="1"/></svg><b>后端开发</b>Python<i>·</i>FastAPI<i>·</i>MySQL<i>·</i>Redis</div>
<div><svg viewBox="0 0 32 32"><path d="M2 16Q16 0 30 16Q17 33 2 16ZM11 16a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M4 9V4H10M22 4H28V9M4 23L4 28H10M22 28H28L28 23"/><circle cx="16" cy="16" r="1" fill="currentColor"/></svg><b>计算机视觉</b>PyTorch<i>·</i>OpenCV<i>·</i>YOLO</div>
<div><svg viewBox="0 0 32 32"><path d="M5 9L24 8Q28 8 28 12V21Q28 25 24 25L13 25L7 29L7 25Q3 25 3 22V12Q3 9 5 9ZM15 8V5M10 14V17M21 14V17M12 20Q16 23 19 20"/><circle cx="15" cy="3" r="1.7"/></svg><b>智能体开发</b>LangChain<i>·</i>LangGraph<i>·</i>RAG</div>
</div>
<div class="award">
<svg viewBox="0 0 34 36" stroke="#725018" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="#ffde7a"><path d="M10 17L4 32L11 29L14 34L18 21L24 34L25 28L32 30L24 16" fill="#f38b69"/><circle cx="17" cy="13" r="11"/><path fill="#fffbe4" d="M17 6L19 11L24 11L20 15L21 20L17 17L13 20L14 15L10 11L15 11Z"/></svg>
两次校三等奖学金<i></i>TRAE Friends@盐城黑客松比赛优秀奖
</div>
<a class="credit-link" href="#credits">素材署名 ↗</a>
</article>
</section>`;
}

function contact() {
  return `<section id="contact">
<div class="card-wrap-mail">
<article class="mailing noise">
<div class="split"></div>
<div class="message">
<div class="eyebrow"><i>04</i> Contact</div>
<h1>给我<em>写信${under}</em>吧。</h1>
<p>想聊聊作品，或是一起试试新想法？<br>欢迎来信。</p>
<div class="sender">Qian Shijie<svg class="sen-line" viewBox="0 0 145 18" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" fill="none"><path d="M2 9Q48 0 142 6M34 11Q49 7 103 7"/></svg></div>
</div>
<div class="go">${swallow('postcard')}</div>
<div class="front-star">${stars}</div>
<svg class="itinerary" viewBox="0 0 306 101" stroke-width="1.9" stroke-linecap="round" stroke="#1b47ae" stroke-dasharray="5.2 7.2" fill="none"><path d="M3 83C74 115 161 81 160 35C161 -4 98 13 132 55C162 94 244 79 290 10"/></svg>
<div class="marks"><div class="stamp"></div><div class="stamp"></div><div class="stamp"></div></div>
<svg viewBox="0 0 252 126" class="postmark" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7">
<defs>
<path id="ys" d="M19 63A44 44 0 0 1 107 63"/>
<path id="yn" d="M12 63A51 51 0 0 0 114 63"/>
<path id="wave" d="M124 39C148 55 162 31 187 40S220 47 249 38"/>
<filter id="rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".58" numOctaves="3" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G"/></filter>
</defs>
<g filter="url(#rough)">
<circle cx="63" cy="63" r="59" stroke-width="2.2"/><circle cx="63" cy="63" r="55" stroke-width=".8"/>
<path d="M30 45A38 38 0 0 1 96 45M29 81A38 38 0 0 0 97 81M8 45H119M8 81H119"/>
<g text-anchor="middle" stroke="none" fill="currentColor">
<text font-size="14" font-family="Songti SC" font-weight="700" letter-spacing="2"><textPath href="#ys" startOffset="50%">江 苏 · 盐 城</textPath></text>
<text font-size="13" font-weight="600" letter-spacing="3"><textPath href="#yn" startOffset="50%">YANCHENG</textPath></text>
<text x="63" y="70" font-size="19" letter-spacing="1" font-weight="700" font-family="Courier New">2026.12</text>
<text x="63" y="99" font-size="17">★</text>
</g>
<use href="#wave"/><use href="#wave" y="12"/><use href="#wave" y="24"/><use href="#wave" y="36"/><use href="#wave" y="48"/>
</g></svg>
<div class="reach">
<button type="button" class="mail-line copy-email" title="复制邮箱" aria-label="复制邮箱 ${email}">
<svg viewBox="0 0 24 24"><rect x="1.8" y="4.2" width="20.4" height="15.6" rx="2.5"/><path d="M2 6L12 13L22 6"/></svg>
<span>${email}</span>
<svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4Q15 2 13 2H4Q2 2 2 4V13Q2 15 4 15H5"/></svg>
</button><div class="mail-status" role="status"></div>
<a class="mail-line" href="https://github.com/230107202001" target="_blank" rel="noopener noreferrer">
<svg viewBox="0 0 24 24"><path style="fill:currentColor;stroke:none" d="M12 .3C5.37.3 0 5.67 0 12.3c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.1-.75.08-.73.08-.73 1.21.08 1.85 1.24 1.85 1.24 1.07 1.84 2.81 1.31 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.94 0-1.31.47-2.39 1.24-3.23-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23A11.5 11.5 0 0 1 12 6.07c1.02.01 2.04.14 3 .41 2.28-1.55 3.29-1.23 3.29-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.92 1.24 3.23 0 4.61-2.81 5.63-5.48 5.93.43.37.81 1.1.81 2.23v3.3c0 .32.22.7.83.58A12.01 12.01 0 0 0 24 12.3c0-6.63-5.37-12-12-12Z"/></svg>
<span><i>GitHub</i>@230107202001</span>
<svg viewBox="0 0 24 24"><path d="M5 19L19 5M5 5H19V19" stroke-width="2"/></svg>
</a>
<a class="dl" href="profile/resume.pdf?v=2" download="钱世杰-人工智能.pdf"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3V16M7 11L12 16L17 11M3 16V21H21V16"/></svg>下载简历 <small>PDF</small></a>
</div>
</article>
</div>
</section>`;
}

function mountTimeline(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const panel = root.querySelector('[role="tabpanel"]');
  const sheets = [...panel.querySelectorAll('.sheet')];
  const arrow = root.querySelector('.arr');
  let active = 0;
  function turn(next) {
    if (next === active) return;
    const forward = next > active;
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === next ? 0 : -1;
      tab.setAttribute('aria-selected', String(i === next));
    });
    panel.setAttribute('aria-labelledby', tabs[next].id);
    // Only the two adjacent layers participate. Cancel stale turns on rapid input.
    for (const sheet of sheets) {
      sheet.getAnimations().forEach((animation) => animation.cancel());
      sheet.style.zIndex = '';
      sheet.hidden = true;
      sheet.removeAttribute('aria-hidden');
    }
    const oldPage = sheets[active];
    const newPage = sheets[next];
    newPage.hidden = false;
    newPage.querySelector('.notes').scrollTop = 0;
    active = next;
    arrow.style.transform =
      'translateY(' + [0, 98, 191, 263][next] + 'px) rotate(' + [0, -9, -22, -44][next] + 'deg)';
    if (reduceMotion.matches || document.body.classList.contains('paused')) return;
    oldPage.hidden = false;
    oldPage.setAttribute('aria-hidden', 'true');
    const leaf = forward ? oldPage : newPage;
    leaf.style.zIndex = '2';
    const motion = leaf.animate(
      [
        { transform: 'perspective(1580px) rotateY(0)', opacity: 1 },
        { transform: 'perspective(1580px) rotateY(-66deg)', opacity: 1, offset: 0.74 },
        { transform: 'perspective(1580px) rotateY(-93deg)', opacity: 0 },
      ],
      {
        duration: 490,
        easing: 'cubic-bezier(.35,.03,.21,1)',
        direction: forward ? 'normal' : 'reverse',
        fill: 'both',
      },
    );
    motion.onfinish = () => {
      if (sheets[active] !== newPage) return;
      oldPage.hidden = true;
      leaf.style.zIndex = '';
      motion.cancel();
    };
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => turn(i));
    tab.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const last = tabs.length - 1;
      const next = {
        ArrowUp: i ? i - 1 : last,
        ArrowLeft: i ? i - 1 : last,
        ArrowDown: i === last ? 0 : i + 1,
        ArrowRight: i === last ? 0 : i + 1,
        Home: 0,
        End: last,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus({ preventScroll: true });
      turn(next);
    });
  });
}

function mountContact(root) {
  const button = root.querySelector('.copy-email');
  const status = root.querySelector('.mail-status');
  let timeout;
  button.addEventListener('click', async () => {
    clearTimeout(timeout);
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = '邮箱已复制';
    } catch {
      // Clipboard access can be disabled, so leave the address selected.
      if (!button.isConnected) return;
      const range = document.createRange();
      range.selectNodeContents(button.querySelector('span'));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '已选中邮箱，请手动复制';
    }
    timeout = setTimeout(() => {
      status.textContent = '';
    }, 2400);
  });
}

const root = document.getElementById('concept');
function fitProfile() {
  // Scale the full composition together. Short laptop windows need less outer paper.
  const scale = Math.min(innerWidth / 1440, innerHeight / 877, (innerHeight - 60) / 702);
  root.style.setProperty('--fit-profile', scale);
}

export function showProfile(key) {
  window.removeEventListener('resize', fitProfile);
  root.replaceChildren();
  root.hidden = true;
  if (!['experience', 'about', 'contact'].includes(key)) return;
  root.innerHTML = { experience, about, contact }[key]();
  if (key === 'experience') mountTimeline(root);
  if (key === 'contact') mountContact(root);
  fitProfile();
  window.addEventListener('resize', fitProfile);
  root.hidden = false;
}
