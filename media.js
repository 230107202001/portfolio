// An embedded still is always underneath the player. Never present a partially
// decoded network image or replace the still until a video frame is ready.
let mediaVisit = new AbortController();
let players = [];
function upgradeImage(img, url, signal = mediaVisit.signal) {
  if (img.getAttribute('src') === url || signal.aborted) return;
  const source = new Image();
  const cancel = () => source.removeAttribute('src');
  signal.addEventListener('abort', cancel, { once: true });
  source.src = url;
  source.decode().then(() => {
    if (!signal.aborted && img.isConnected) img.src = url;
  }).catch(() => {}).finally(() => signal.removeEventListener('abort', cancel));
}
function clip(p, detail = false) {
  const duration = p.id === 'swallow' ? 13.5 : 8;
  return `<img class="film-cover" src="${previews[p.id]}" alt="">
    <video data-piece="${p.id}" muted loop playsinline preload="none"
      aria-label="${p.title}${detail && !p.game ? '作品展示' : '动态封面'}"></video>
    ${detail ? `<div class="film-tools">
      <button class="film-play"></button>
      <span class="film-clock"></span>
      <input class="film-seek" type="range" min="0" max="${duration}" value="0" step="0.01" aria-label="播放进度" disabled>
      ${p.game ? `<span class="film-caption">${p.id === 'paper' ? '实机渲染' : '概念短片'}</span>` : `<div class="film-quality" role="group" aria-label="画质">
        <button data-size="720" aria-pressed="true">720p</button>
        <button data-size="1080" aria-pressed="false">1080p</button>
        ${p.id === 'swallow' ? '<button data-size="2160" aria-pressed="false">4K</button>' : ''}
      </div>`}
    </div><p class="film-message" role="status"></p>` : ''}`;
}

function playerFor(video, signal) {
  const screen = video.parentElement;
  const detail = screen.classList.contains('screen');
  const key = video.dataset.piece;
  const poster = $('.film-cover', screen);
  const button = $('.film-play', screen);
  const info = $('.film-message', screen);
  const seek = $('.film-seek', screen);
  const clock = $('.film-clock', screen);
  const options = all('[data-size]', screen);
  const small = 'assets/stream/' + key + (detail ? '-detail' : '') + '.mp4';
  const files = {720: small, 1080: 'assets/' + key + (key === 'swallow' ? '-full' : '-hd') + '.mp4',
    2160: 'assets/swallow-hd.mp4'};
  const on = (event, handle) => video.addEventListener(event, handle, {signal});
  let level = 720, visible = detail, manualPause = false, blocked = false, failed = false;
  let generation = 0, timer, hint, sample, pending = false, targetTime = 0;
  const message = text => { if (info) info.textContent = text; };
  const format = n => '0:' + String(Math.floor(n)).padStart(2, '0');
  function updateClock() {
    if (!seek) return;
    seek.value = video.currentTime || 0;
    seek.style.setProperty('--played', (100 * seek.value / seek.max) + '%');
    clock.textContent = format(+seek.value) + ' / ' + format(+seek.max);
  }
  function label() {
    if (!button) return;
    const play = manualPause || blocked || failed || state.paused;
    const text = failed ? '重试播放' : play ? '播放' : '暂停';
    button.innerHTML = icon(play ? 'play' : 'pause') + text;
    button.setAttribute('aria-label', text);
  }
  function wanted() {
    return visible && !document.hidden && !viewer.open && !state.paused &&
      !manualPause && !blocked && !failed && !signal.aborted &&
      (detail || (boardVisible() && !state.process && !home.classList.contains('reading-plates')));
  }
  function stopWaiting() {
    clearTimeout(timer);
    clearTimeout(hint);
    timer = hint = null;
  }
  function waiting() {
    if (timer || !wanted()) return;
    hint = setTimeout(() => message('正在缓冲…'), 1300);
    timer = setTimeout(() => {
      if (level > 720) choose(720);
      else if (detail) {
        // A very slow but viable connection can still recover without a click.
        failed = true;
        message('网络较慢，可重试播放');
        label();
      }
    }, 12000);
  }
  function showFrame() {
    if (signal.aborted || video.readyState < 2 || video.paused) return;
    failed = false;
    stopWaiting();
    message('');
    label();
    video.classList.add('has-frame');
  }
  function present() {
    const ticket = generation;
    if (video.requestVideoFrameCallback) {
      video.requestVideoFrameCallback(() => { if (ticket === generation) showFrame(); });
    } else showFrame();
  }
  function fault() {
    if (signal.aborted || !video.hasAttribute('src') || !video.error) return;
    if (level > 720) return choose(720);
    stopWaiting();
    failed = true;
    video.classList.remove('has-frame');
    message('未能载入视频，已保留封面');
    if (seek) seek.disabled = true;
    label();
  }
  function play() {
    if (!wanted() || pending || !video.paused) return;
    const ticket = generation;
    video.muted = true;
    pending = true;
    waiting();
    video.play().catch(error => {
      if (signal.aborted || ticket !== generation || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        blocked = true;
        stopWaiting();
        message('点播放开始观看');
        label();
        refreshMotion();
      } else fault();
    }).finally(() => { if (ticket === generation) pending = false; });
  }
  function unload() {
    generation++;
    pending = false;
    stopWaiting();
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    video.classList.remove('has-frame');
  }
  function choose(size) {
    targetTime = video.currentTime || 0;
    unload();
    failed = blocked = false;
    level = size;
    sample = null;
    options.forEach(b => b.setAttribute('aria-pressed', +b.dataset.size === size));
    if (seek) seek.disabled = true;
    video.src = files[level];
    message('');
    label();
    play();
  }
  function sync(retry = false) {
    if (retry) {
      blocked = false;
      if (failed) choose(720);
    }
    if (!wanted()) {
      stopWaiting();
      video.pause();
      if (!detail && state.process && video.hasAttribute('src')) unload();
    } else if (!video.hasAttribute('src')) choose(720);
    else play();
    label();
  }
  on('playing', present);
  on('waiting', waiting);
  on('error', fault);
  on('loadedmetadata', () => {
    if (targetTime && video.duration > targetTime) video.currentTime = targetTime;
    if (seek) {
      if (Number.isFinite(video.duration)) seek.max = video.duration;
      seek.disabled = false;
    }
    updateClock();
  });
  on('timeupdate', () => {
    updateClock();
    if (video.paused || document.hidden || video.readyState < 2) return;
    if (timer && video.currentTime > 0) showFrame();
    if (level === 720 || !video.getVideoPlaybackQuality) return;
    const q = video.getVideoPlaybackQuality();
    sample ??= q;
    const frames = q.totalVideoFrames - sample.totalVideoFrames;
    if (frames < 150) return;
    if ((q.droppedVideoFrames - sample.droppedVideoFrames) / frames > .08) {
      choose(level === 2160 ? 1080 : 720);
    } else sample = q;
  });
  if (detail) {
    updateClock();
    button.onclick = () => {
      if (failed || blocked || manualPause || state.paused) {
        manualPause = false;
        state.paused = false;
        syncMedia(true);
      } else {
        manualPause = true;
        message('');
        sync();
      }
    };
    seek.oninput = () => { video.currentTime = +seek.value; updateClock(); };
    options.forEach(b => b.onclick = () => {
      if (level === +b.dataset.size && !failed && !blocked) return;
      manualPause = state.paused = false;
      choose(+b.dataset.size);
      syncMedia();
    });
  } else {
    const observer = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    observer.observe(video);
    signal.addEventListener('abort', () => observer.disconnect(), {once:true});
  }
  upgradeImage(poster, 'assets/light/' + key + '.webp', signal);
  signal.addEventListener('abort', unload, {once:true});
  return { sync, needsPlay: () => blocked || failed };
}

function refreshMotion() {
  const play = state.paused || (players.length && players.every(p => p.needsPlay()));
  all('[data-action=motion]').forEach(btn => {
    btn.innerHTML = icon(play ? 'play' : 'pause');
    btn.title = btn.ariaLabel = play ? '播放动画' : '暂停动画';
  });
}
function syncMedia(retry = false) {
  document.body.classList.toggle('paused', state.paused);
  players.forEach(player => player.sync(retry === true));
  refreshMotion();
}
function releaseMedia() {
  mediaVisit.abort();
  mediaVisit = new AbortController();
  players = [];
}
function watchVideos() {
  const selector = boardVisible() ? '#cards video' : '.screen video';
  players = all(selector).map(video => playerFor(video, mediaVisit.signal));
  syncMedia();
}
document.addEventListener('visibilitychange', syncMedia);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => {
  state.paused = e.matches;
  syncMedia();
});
