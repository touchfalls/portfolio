const project = document.body.dataset.project;

function setupRack() {
  const dataEl = document.getElementById('projects-data');
  const viewport = document.getElementById('rack-viewport');
  const projects = JSON.parse(dataEl.textContent);
  const items = [...viewport.querySelectorAll('.cart-item')];
  import('./cartridges.js').then(({ mount }) => mount(viewport, items))
    .catch(error => console.warn('Using CSS cartridges', error));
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
    viewport.classList.remove('arriving');
    viewport.dataset.mode = 'open';
    items.forEach((item, i) => { item.inert = i !== index; });
    if (moveFocus) items[index].querySelector('a').focus({ preventScroll: true });
    sheet.hidden = false;
    renderSheet(projects[index]);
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
  const sizeName = () => {
    const expanded = nameToggle.getAttribute('aria-expanded') === 'true';
    nameToggle.style.width = `${(expanded ? fullName : shortName).offsetWidth}px`;
  };
  sizeName();
  window.addEventListener('resize', sizeName);
  document.fonts.ready.then(sizeName);
  nameToggle.onclick = () => {
    const expanded = nameToggle.getAttribute('aria-expanded') === 'true';
    nameToggle.setAttribute('aria-expanded', String(!expanded));
    nameToggle.setAttribute('aria-label', expanded ? 'touchfalls' : 'constantino néstor venceslao');
    sizeName();
  };
}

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
