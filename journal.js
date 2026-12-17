'use strict';

// Only the dotted board scrolls. The first two studies stay on the opening collage.
function journal(p) {
  const cards = p.studies.slice(2);
  return `<div class="study-tools tools">
      <button data-zoom="-1" data-icon="minus" aria-label="缩小手记"></button>
      <button data-zoom="0" aria-label="重置手记">100%</button>
      <button data-zoom="1" data-icon="plus" aria-label="放大手记"></button>
    </div>
    <div class="study-scroll" tabindex="0" role="region" aria-label="${p.title}创作过程，可在此向下滚动">
      <div class="study-roll">
        <div class="study-intro">
          <div class="process-canvas">
            <figure class="paper method-main"><img src="${previews[p.id]}" data-cover="${p.id}" alt="${p.title}"> ${focusFrame}</figure>
            <svg class="notes-arrow" viewBox="0 0 160 115" aria-hidden="true"><path d="M153 20Q82 6 11 95L36 89M11 95L16 69"/></svg>
            ${p.studies
              .slice(0, 2)
              .map((note, i) => noteCard(note, i))
              .join('')}
          </div>
        </div>
        ${
          cards.length
            ? `<div class="note-trail">
          ${cards.map((note, i) => `<div class="note-slot" data-index="${i + 2}"></div>`).join('')}
        </div>
        <button class="to-cover">${icon('up')} 回到开头</button>`
            : ''
        }
      </div>
    </div>
    ${
      cards.length
        ? `<button class="read-more">${icon('down')} 下滑查看更多</button>
      <span class="study-meter" aria-hidden="true"><i></i></span>`
        : ''
    }`;
}
function noteCard([file, title, desc], i) {
  return `<button class="paper method ${i < 2 ? 'm' + i : 'slip'}" data-study="${i}" aria-label="放大${title}">
    <img src="assets/${file}.webp" alt="${title}" draggable="false">
    <strong>${title} ${icon('ne')}</strong><span>${desc}</span>
  </button>`;
}

function initJournal(p) {
  const panel = $('.behind'),
    scroll = $('.study-scroll', panel),
    roll = $('.study-roll', panel);
  const more = $('.read-more', panel),
    thumb = $('.study-meter i', panel);
  const label = $('[data-zoom="0"]', panel);
  let amount = 1;
  const slots = all('.note-slot', roll);
  function fill(slot) {
    if (slot.firstChild) return;
    const i = +slot.dataset.index;
    slot.classList.add('waiting');
    slot.innerHTML = noteCard(p.studies[i], i);
  }
  function pop(slot) {
    fill(slot);
    slot.classList.remove('waiting');
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) pop(entry.target);
      }
      progress();
    },
    { root: scroll, rootMargin: '0px 0px -92px 0px' },
  );
  slots.forEach((slot) => observer.observe(slot));
  function progress() {
    if (!more) return;
    const top = scroll.scrollTop;
    const extent = scroll.scrollHeight - scroll.clientHeight;
    thumb.style.top = clamp(top / Math.max(1, extent), 0, 1) * 84 + '%';
    // Replay the paper animation after returning to the cover, never on a tiny
    // reversal near the reveal threshold while a card is still visible.
    if (top <= 35 && more.hidden && amount >= 1) {
      for (const slot of slots) slot.classList.add('waiting');
    }
    more.hidden = top > 35;
    panel.classList.toggle('reading-notes', top > 85);
  }
  function zoom(by) {
    const previous = amount;
    amount = by ? clamp(amount + by * 0.2, 0.8, 1.6) : 1;
    if (!by) all('.process-canvas .paper', roll).forEach((el) => el.removeAttribute('style'));
    const h = scroll.clientHeight,
      w = scroll.clientWidth;
    const cy = (scroll.scrollTop + h / 2) / previous,
      cx = previous <= 1 ? w / 2 : (scroll.scrollLeft + w / 2) / previous;
    roll.style.zoom = amount;
    scroll.scrollTop = cy * amount - h / 2;
    scroll.scrollLeft = cx * amount - w / 2;
    label.textContent = Math.round(amount * 100) + '%';
    $('[data-zoom="-1"]', panel).disabled = amount <= 0.81;
    $('[data-zoom="1"]', panel).disabled = amount >= 1.59;
    progress();
  }
  all('[data-zoom]', panel).forEach((el) => (el.onclick = () => zoom(+el.dataset.zoom)));
  const size = new ResizeObserver(() => {
    roll.style.setProperty('--board-width', scroll.clientWidth + 'px');
    roll.style.setProperty('--board-height', scroll.clientHeight + 'px');
    if (mobile.matches && amount !== 1) zoom(0);
    progress();
  });
  size.observe(scroll);
  // Controls float above the scrolling surface. A wheel gesture here still belongs to the board.
  panel.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || scroll.contains(e.target) || viewer.open) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? scroll.clientHeight : 1;
      scroll.scrollBy(e.deltaX * unit, e.deltaY * unit);
    },
    { passive: false },
  );
  scroll.addEventListener('scroll', progress, { passive: true });
  function go(top) {
    scroll.focus({ preventScroll: true });
    scroll.scrollTo({ top, behavior: reduce.matches ? 'auto' : 'smooth' });
  }
  if (more) {
    more.onclick = () => go($('.study-intro', roll).offsetHeight * amount - 79);
    $('.to-cover', roll).onclick = () => go(0);
  }
  function boardKey(e) {
    if (viewer.open || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.target !== page && e.target !== document.body && !panel.contains(e.target)) return;
    const step = Math.max(1, scroll.clientHeight - 100);
    switch (e.key) {
      case 'PageDown':
        go(scroll.scrollTop + step);
        break;
      case 'PageUp':
        go(scroll.scrollTop - step);
        break;
      case 'Home':
        go(0);
        break;
      case 'End':
        // Resolve text wrapping before calculating the final scroll position.
        // The observer still reveals each note only as it enters the panel.
        slots.forEach(fill);
        go(scroll.scrollHeight);
        break;
      case '+':
      case '=':
        zoom(1);
        break;
      case '-':
        zoom(-1);
        break;
      case '0':
        zoom(0);
        break;
      default:
        return;
    }
    e.preventDefault();
  }
  document.addEventListener('keydown', boardKey);
  // When focus advances with Tab, make the next note available to keyboard navigation.
  roll.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    const from = e.target.closest('[data-study]');
    if (from && +from.dataset.study >= 1) {
      const next = slots[+from.dataset.study - 1];
      if (next) pop(next);
    }
  });
  initStudies($('.process-canvas', panel), () => roll.getBoundingClientRect().width / roll.offsetWidth);
  return () => {
    document.removeEventListener('keydown', boardKey);
    observer.disconnect();
    size.disconnect();
  };
}
