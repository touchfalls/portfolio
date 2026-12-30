const english = document.documentElement.lang === 'en';
const t = (ru, en) => (english ? en : ru);
const project = document.body.dataset.project;

function setupRack() {
  const dataEl = document.getElementById('projects-data');
  const viewport = document.getElementById('rack-viewport');
  const scroll = document.getElementById('rack-scroll');
  const stage = document.getElementById('rack-stage');
  if (!dataEl || !viewport || !scroll || !stage) return;

  const projects = JSON.parse(dataEl.textContent);
  const byIndex = new Map(projects.map(p => [p.index, p]));
  const items = [...stage.querySelectorAll('.cart-item')];
  const captionTitle = document.getElementById('rack-title');
  const captionMeta = document.getElementById('rack-meta');
  const controls = document.getElementById('rack-controls');
  const counter = document.getElementById('number');
  const prevBtn = document.getElementById('prev');
  const nextBtn = document.getElementById('next');
  const closeBtn = document.getElementById('rack-close');
  const sheet = document.getElementById('project-sheet');
  const sheetSummary = document.getElementById('sheet-summary');
  const sheetStory = document.getElementById('sheet-story');
  const sheetTech = document.getElementById('sheet-tech');
  const sheetOpen = document.getElementById('sheet-open');
  const sheetOpenLabel = document.getElementById('sheet-open-label');
  const sheetLinks = document.getElementById('sheet-links');
  const filters = [...document.querySelectorAll('[data-filter]')];

  const arrowSvg = '<svg class="arrow up-right" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M4 12h15M12 5l7 7-7 7"/></svg>';
  let activeIndex = null;
  let hoveredIndex = null;
  let didDrag = false;
  let pointerStart = null;
  let swipeOffset = 0;

  const visibleItems = () => items.filter(el => !el.hidden);

  function setCaption(itemData) {
    if (itemData) {
      captionTitle.textContent = itemData.title;
      captionMeta.textContent = itemData.type;
    } else {
      captionTitle.textContent = '';
      captionMeta.textContent = '';
    }
  }

  function renderSheet(itemData, pos, total) {
    counter.textContent = `${pos + 1} / ${total}`;
    sheetSummary.textContent = itemData.summary;
    sheetStory.textContent = itemData.story;
    sheetStory.hidden = !itemData.story;
    sheetTech.textContent = itemData.tech || '';
    sheetTech.hidden = !itemData.tech;
    sheetOpen.href = itemData.url;
    sheetOpenLabel.textContent = t('Открыть проект', 'Open project');
    sheetLinks.replaceChildren(...itemData.links.map(([label, href]) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label + ' ';
      a.insertAdjacentHTML('beforeend', arrowSvg);
      return a;
    }));
  }

  function layout() {
    const visible = visibleItems();
    const styles = getComputedStyle(viewport);
    const pitch = parseFloat(styles.getPropertyValue('--pitch')) || 58;
    const width = viewport.clientWidth || 680;

    if (activeIndex === null) {
      viewport.dataset.mode = 'shelf';
      closeBtn.hidden = true;
      controls.hidden = true;
      sheet.hidden = true;
      const span = Math.max(0, visible.length - 1) * pitch + 180;
      stage.style.width = `${Math.max(scroll.clientWidth, span)}px`;

      visible.forEach((el, vi) => {
        const tx = (vi - (visible.length - 1) / 2) * pitch;
        const body = el.querySelector('.cart-body');
        el.removeAttribute('data-state');
        el.style.setProperty('--tx', `${tx.toFixed(1)}px`);
        el.style.setProperty('--ty', '0px');
        el.style.setProperty('--sc', '1');
        el.style.setProperty('--z', String(vi + 1));
        body.style.setProperty('--ry', '66deg');
        body.style.setProperty('--rx', '-4deg');
      });

      setCaption(hoveredIndex !== null ? byIndex.get(hoveredIndex) : null);
      return;
    }

    const activePos = visible.findIndex(el => Number(el.dataset.index) === activeIndex);
    if (activePos === -1) {
      activeIndex = null;
      return layout();
    }

    viewport.dataset.mode = 'open';
    scroll.scrollLeft = 0;
    stage.style.width = '100%';
    closeBtn.hidden = false;
    controls.hidden = visible.length < 2;
    sheet.hidden = false;

    const sideOffset = Math.min(248, Math.max(166, width * 0.44));

    visible.forEach((el, vi) => {
      const delta = vi - activePos;
      const abs = Math.abs(delta);
      const body = el.querySelector('.cart-body');

      if (delta === 0) {
        el.dataset.state = 'active';
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
        el.style.setProperty('--sc', '1.08');
        el.style.setProperty('--z', '30');
        body.style.setProperty('--ry', '0deg');
        body.style.setProperty('--rx', '2deg');
      } else {
        const tx = Math.sign(delta) * (sideOffset + (abs - 1) * 72);
        el.dataset.state = abs === 1 ? 'side' : 'hidden';
        el.style.setProperty('--tx', `${tx.toFixed(1)}px`);
        el.style.setProperty('--ty', '6px');
        el.style.setProperty('--sc', '0.92');
        el.style.setProperty('--z', String(20 - abs));
        body.style.setProperty('--ry', delta < 0 ? '68deg' : '-68deg');
        body.style.setProperty('--rx', '-4deg');
      }
    });

    const itemData = byIndex.get(activeIndex);
    setCaption(itemData);
    renderSheet(itemData, activePos, visible.length);
  }

  function openCartridge(index) {
    activeIndex = index;
    layout();
    if (window.ym && location.hostname === 'curlz.xyz') {
      window.ym(114267165, 'reachGoal', 'cartridge_open', {
        project: byIndex.get(index)?.id || 'unknown',
        lang: document.documentElement.lang
      });
    }
  }

  function closeCartridge() {
    if (activeIndex === null) return;
    activeIndex = null;
    layout();
  }

  function step(dir) {
    const visible = visibleItems();
    if (!visible.length) return;
    if (activeIndex === null) {
      openCartridge(Number(visible[0].dataset.index));
      return;
    }
    const pos = visible.findIndex(el => Number(el.dataset.index) === activeIndex);
    const next = visible[(pos + dir + visible.length) % visible.length];
    openCartridge(Number(next.dataset.index));
  }

  items.forEach(el => {
    const idx = Number(el.dataset.index);
    const trigger = el.querySelector('.cart-trigger');

    trigger.addEventListener('click', event => {
      if (didDrag) {
        event.preventDefault();
        return;
      }
      if (activeIndex !== idx) {
        event.preventDefault();
        openCartridge(idx);
      }
    });

    el.addEventListener('pointerenter', () => {
      if (activeIndex !== null) return;
      hoveredIndex = idx;
      setCaption(byIndex.get(idx));
    });
    el.addEventListener('pointerleave', () => {
      if (hoveredIndex === idx) {
        hoveredIndex = null;
        if (activeIndex === null) setCaption(null);
      }
    });
    trigger.addEventListener('focus', () => {
      if (activeIndex === null) {
        hoveredIndex = idx;
        setCaption(byIndex.get(idx));
      }
    });
  });

  closeBtn.onclick = closeCartridge;
  prevBtn.onclick = () => step(-1);
  nextBtn.onclick = () => step(1);

  viewport.addEventListener('click', event => {
    if (activeIndex !== null && !event.target.closest('.cart-item, .rack-controls')) {
      closeCartridge();
    }
  });

  // Track horizontal scroll / swipe gestures so dragging does not accidentally click.
  let scrollStartLeft = 0;
  scroll.addEventListener('scroll', () => {
    if (Math.abs(scroll.scrollLeft - scrollStartLeft) > 6) didDrag = true;
  }, { passive: true });

  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    didDrag = false;
    pointerStart = event.clientX;
    swipeOffset = 0;
    scrollStartLeft = scroll.scrollLeft;
  });

  viewport.addEventListener('pointermove', event => {
    if (pointerStart === null || !event.isPrimary) return;
    swipeOffset = event.clientX - pointerStart;
    if (Math.abs(swipeOffset) > 10) didDrag = true;
  });

  function finishSwipe(event) {
    if (pointerStart === null || !event.isPrimary) return;
    const dx = swipeOffset;
    pointerStart = null;
    swipeOffset = 0;
    if (activeIndex !== null && event.type === 'pointerup' && Math.abs(dx) > 45) {
      step(dx < 0 ? 1 : -1);
    }
    setTimeout(() => { didDrag = false; }, 0);
  }
  window.addEventListener('pointerup', finishSwipe);
  window.addEventListener('pointercancel', finishSwipe);

  document.getElementById('projects').addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeIndex !== null) {
      event.preventDefault();
      closeCartridge();
    } else if (event.key === 'ArrowRight' && activeIndex !== null) {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft' && activeIndex !== null) {
      event.preventDefault();
      step(-1);
    }
  });

  function applyFilter(filter, syncUrl = true) {
    const valid = filters.some(b => b.dataset.filter === filter) ? filter : 'all';
    filters.forEach(item => item.setAttribute('aria-pressed', item.dataset.filter === valid));
    items.forEach(el => {
      el.hidden = valid !== 'all' && !el.dataset.tags.split(' ').includes(valid);
    });
    if (activeIndex !== null) {
      const stillVisible = items.some(el => !el.hidden && Number(el.dataset.index) === activeIndex);
      if (!stillVisible) {
        const first = visibleItems()[0];
        activeIndex = first ? Number(first.dataset.index) : null;
      }
    }
    if (syncUrl) {
      const next = new URL(location.href);
      if (valid === 'all') next.searchParams.delete('filter');
      else next.searchParams.set('filter', valid);
      history.replaceState(null, '', next);
    }
    hoveredIndex = null;
    scroll.scrollLeft = 0;
    layout();
  }

  filters.forEach(button => {
    button.onclick = () => applyFilter(button.dataset.filter);
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 60);
  });

  const initialFilter = new URLSearchParams(location.search).get('filter');
  if (initialFilter && initialFilter !== 'all') applyFilter(initialFilter, false);
  else layout();
  requestAnimationFrame(() => viewport.classList.add('rack-ready'));
}

if (document.getElementById('projects-data')) setupRack();

const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
  themeToggle.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#181917' : '#f6f6f4';
    try { localStorage.setItem('theme', next); } catch {}
  };
}

if (location.hostname === 'curlz.xyz') {
  const counter = 114267165;
  const ym = window.ym = (...args) => (ym.a ||= []).push(args);
  ym.l = Date.now();
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.append(tag);
  ym(counter, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
  const goal = name => window.ym(counter, 'reachGoal', name, { project: project || 'other', lang: document.documentElement.lang });
  if (project) goal('project_open');
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.hostname === 't.me' && link.pathname === '/zqape') goal('telegram');
    if (link.hostname === 'kwork.ru') goal('kwork');
    if (link.hostname === 'github.com') goal('github');
    if (link.protocol === 'mailto:') goal('email');
  });
}
