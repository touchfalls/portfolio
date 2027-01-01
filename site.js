const project = document.body.dataset.project;

function setupRack() {
  const dataEl = document.getElementById('projects-data');
  const viewport = document.getElementById('rack-viewport');
  const projects = JSON.parse(dataEl.textContent);
  const items = [...viewport.querySelectorAll('.cart-item')];
  const stage = viewport.querySelector('.rack-stage');
  const hero = viewport.closest('.home-hero');
  const captionTitle = document.getElementById('rack-title');
  const sheet = document.getElementById('project-sheet');
  const sheetSubject = document.getElementById('sheet-subject');
  const sheetTech = document.getElementById('sheet-tech');
  const sheetOpen = document.getElementById('sheet-open');
  const sheetLinks = document.getElementById('sheet-links');

  let activeIndex = null;
  let didDrag = false;
  let pointerStart = null;
  let swipeOffset = 0;

  function updateExitDistances() {
    if (activeIndex === null) return;
    const stageTop = stage.getBoundingClientRect().top;
    stage.style.setProperty('--rack-top', `${-stageTop - window.scrollY}px`);
    stage.style.setProperty('--rack-bottom', `${hero.getBoundingClientRect().bottom - stageTop}px`);
  }

  new ResizeObserver(updateExitDistances).observe(hero);

  function renderSheet(itemData) {
    captionTitle.textContent = itemData.title;
    sheetSubject.textContent = itemData.subject;
    sheetTech.textContent = itemData.tech || '';
    sheetTech.hidden = !itemData.tech;
    sheetOpen.href = itemData.url;
    sheetLinks.replaceChildren(sheetOpen, ...itemData.links.map(([label, href]) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      return a;
    }));
  }

  function openCartridge(index) {
    const moveFocus = viewport.querySelector('.cart-trigger:focus') || sheet.contains(document.activeElement);
    activeIndex = index;
    viewport.dataset.mode = 'open';
    items.forEach((item, i) => { item.inert = i !== index; });
    if (moveFocus) items[index].querySelector('a').focus({ preventScroll: true });
    sheet.hidden = false;
    renderSheet(projects[index]);
    updateExitDistances();
    if (viewport.getBoundingClientRect().top < 0) viewport.scrollIntoView();
    if (window.ym && location.hostname === 'curlz.xyz') {
      window.ym(114267165, 'reachGoal', 'cartridge_open', {
        project: projects[index].id,
        lang: document.documentElement.lang
      });
    }
  }

  function closeCartridge(restoreFocus = false) {
    const selected = items[activeIndex];
    activeIndex = null;
    viewport.dataset.mode = 'shelf';
    items.forEach(item => { item.inert = false; });
    sheet.hidden = true;
    captionTitle.textContent = '';
    const link = selected.querySelector('a');
    if (restoreFocus) link.focus({ preventScroll: true });
    else if (document.activeElement === link) link.blur();
  }

  function step(dir) {
    openCartridge((activeIndex + dir + items.length) % items.length);
  }

  items.forEach((el, idx) => {
    el.querySelector('a').addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (didDrag) return;
      if (activeIndex === idx) closeCartridge();
      else openCartridge(idx);
    });
  });

  viewport.addEventListener('click', event => {
    if (activeIndex !== null && !event.target.closest('.cart-item')) {
      closeCartridge();
    }
  });

  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    didDrag = false;
    pointerStart = event.clientX;
    swipeOffset = 0;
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
      closeCartridge(true);
    } else if (event.key === 'ArrowRight' && activeIndex !== null) {
      event.preventDefault();
      step(1);
    } else if (event.key === 'ArrowLeft' && activeIndex !== null) {
      event.preventDefault();
      step(-1);
    }
  });
}

if (document.getElementById('projects-data')) setupRack();

const nameToggle = document.querySelector('.name-toggle');
if (nameToggle) {
  const shortName = nameToggle.querySelector('.name-short');
  const fullName = nameToggle.querySelector('.name-full');
  const setWidth = expanded => {
    nameToggle.style.width = `${(expanded ? fullName : shortName).offsetWidth}px`;
  };
  window.addEventListener('resize', () => {
    if (nameToggle.style.width) setWidth(nameToggle.getAttribute('aria-expanded') === 'true');
  });
  nameToggle.onclick = () => {
    const expanded = nameToggle.getAttribute('aria-expanded') === 'true';
    const next = !expanded;
    setWidth(expanded);
    nameToggle.setAttribute('aria-expanded', String(next));
    nameToggle.setAttribute('aria-label', next ? 'constantino néstor venceslao' : 'touchfalls');
    // Force layout once so CSS transitions cleanly from the previous width.
    void nameToggle.offsetWidth;
    setWidth(next);
  };
}

const themeToggle = document.getElementById('theme-toggle');
if (themeToggle) {
  themeToggle.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#181917' : '#ffffff';
    try { localStorage.setItem('theme', next); } catch {}
  };
}

if (location.hostname === 'curlz.xyz') {
  const counter = 114267165;
  const ym = window.ym = (...args) => (ym.a ||= []).push(args);
  ym.l = Date.now();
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

  // Load Metrica script after first interaction or idle delay to keep initial TBT near zero.
  let loaded = false;
  const loadMetrica = () => {
    if (loaded) return;
    loaded = true;
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(tag);
  };
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
    window.addEventListener(ev, loadMetrica, { once: true, passive: true });
  }
  window.addEventListener('load', () => setTimeout(loadMetrica, 4500), { once: true });
}
