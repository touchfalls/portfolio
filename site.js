const english = document.documentElement.lang === 'en';
const t = (ru, en) => english ? en : ru;
const project = document.body.dataset.project;

function setupDemo(id) {
  const box = document.querySelector('.demo');
  if (id === 'clean-cut') return setupAudio(box);
  if (id === 'authsecured') {
    const select = box.querySelector('select');
    const showBuild = () => {
      box.querySelector('p').textContent = select.value === 'Fabric'
        ? t('Серверный мод и Fabric API для вашей версии Minecraft — в папку mods.', 'Place the server mod and Fabric API for your Minecraft version in the mods folder.')
        : t('Плагин AuthSecured для Paper — в папку plugins.', 'Place the AuthSecured Paper plugin in the plugins folder.');
    };
    select.onchange = showBuild;
    showBuild();
    return;
  }
  if (id === 'cleaner') {
    const input = box.querySelector('input');
    const preview = () => box.querySelectorAll('time').forEach(time => {
      const remove = time.dateTime < input.value;
      time.nextElementSibling.textContent = !input.value ? '—' :
        remove ? t('К удалению','To remove') : t('Останется','Keep');
      time.parentElement.classList.toggle('remove', remove);
    });
    input.oninput = preview;
    preview();
    return;
  }
  const button = box.querySelector('button');
  const label = button.textContent;
  if (id === 'curly') {
    const status = box.querySelector('[role=status]');
    const initial = status.textContent;
    let used = false;
    button.onclick = () => {
      used = !used;
      status.textContent = used ? t('Переход выполнен. Ссылка больше не работает.', 'Visit complete. The link has expired.') : initial;
      button.textContent = used ? t('Сбросить пример','Reset example') : label;
    };
    return;
  }
  button.onclick = () => {
    const active = button.getAttribute('aria-pressed') === 'false';
    button.setAttribute('aria-pressed', active);
    if (id === 'habits') {
      box.querySelector('.map i:last-child').classList.toggle('filled', active);
      button.textContent = active ? t('Отменить отметку','Undo check-in') : label;
    } else {
      box.querySelector('output').textContent = active ? t('Забронировано','Reserved') : t('Доступно','Available');
      button.textContent = active ? t('Снять бронь','Cancel reservation') : label;
    }
  };
}

function setupCarousel() {
  const stage = document.querySelector('.stage');
  const cards = [...stage.children];
  const range = document.querySelector('#position');
  const number = document.querySelector('#number');
  let active = 0;
  let start;
  let offset = 0;
  let dragged = false;

  function select(index) {
    active = (index + cards.length) % cards.length;
    cards.forEach((card, i) => {
      const position = (i - active + cards.length + 2) % cards.length - 2;
      card.classList.toggle('distant', Math.abs(position) > 1);
      card.tabIndex = position === 0 ? 0 : -1;
      card.style.setProperty('--pos', position);
      card.classList.toggle('center', position === 0);
    });
    number.textContent = String(active + 1).padStart(2, '0');
    range.value = active + 1;
    range.setAttribute('aria-valuetext', cards[active].querySelector('h3').textContent);
  }

  select(0);
  document.querySelector('#prev').onclick = () => select(active - 1);
  document.querySelector('#next').onclick = () => select(active + 1);
  range.oninput = () => select(Number(range.value) - 1);
  stage.closest('section').onkeydown = event => {
    if (event.target === range || !['ArrowRight','ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    select(active + (event.key === 'ArrowRight' ? 1 : -1));
    if (stage.contains(event.target)) cards[active].focus({preventScroll: true});
  };
  stage.onfocusin = event => {
    if (event.target.matches(':focus-visible')) select(cards.indexOf(event.target));
  };
  stage.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    start = event.clientX;
    dragged = false;
    offset = 0;
  };
  stage.onpointermove = event => {
    if (start === undefined || !event.isPrimary) return;
    offset = event.clientX - start;
    if (!dragged && Math.abs(offset) < 6) return;
    dragged = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    stage.style.setProperty('--dx', offset + 'px');
  };
  function finish(event) {
    if (start === undefined || !event.isPrimary) return;
    start = undefined;
    stage.classList.remove('dragging');
    stage.style.removeProperty('--dx');
    if (event.type === 'pointerup' && Math.abs(offset) > 40) select(active - Math.sign(offset));
  }
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  stage.onclick = event => {
    if (dragged && event.detail) event.preventDefault();
  };
}

function setupFilters() {
  const filters = document.querySelectorAll('[data-filter]');
  filters.forEach(button => {
    button.onclick = () => {
      filters.forEach(item => item.setAttribute('aria-pressed', item === button));
      const filter = button.dataset.filter;
      document.querySelectorAll('.entry').forEach(entry => {
        entry.hidden = filter !== 'all' && !entry.dataset.tags.split(' ').includes(filter);
      });
    };
  });
}


function drawOrbit() {
  const canvas = document.querySelector('#orbit');
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(300, 200);
  const ink = '#191915';
  const circle = Math.PI * 2;
  function ellipse(x, y, a, b, tilt, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, a, b, tilt, 0, circle);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    } else ctx.stroke();
  }
  function line(x, y, u, v) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  ctx.strokeStyle = '#aaa699';
  ctx.lineWidth = 0.7;
  line(-285,0,285,0);
  line(0,-195,0,195);
  ellipse(0,0,173,173,0);
  ctx.setLineDash([3,5]);
  ellipse(0,0,211,131,0);
  ctx.setLineDash([]);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  for (const x of [-257,257]) {
    for (const y of [-144,144]) {
      line(x-6,y,x+6,y);
      line(x,y-6,x,y+6);
    }
  }
  const sun = ctx.createRadialGradient(-32,-56,3,0,0,104);
  sun.addColorStop(0, '#ffb64e');
  sun.addColorStop(0.65, '#ff742c');
  sun.addColorStop(1, '#ff4916');
  ellipse(0,0,102,102,0,sun);
  const pixels = ctx.getImageData(396,196,408,408);
  for (let i=0; i<pixels.data.length; i+=4) {
    const grain = (Math.random() - 0.5) * 55;
    for (let c=0; c<3; c++) pixels.data[i+c] += grain;
  }
  ctx.putImageData(pixels,396,196);
  ctx.lineWidth = 1.15;
  for (let i=0; i<32; i++) {
    const f = i / 31;
    ellipse(0,0,254 - 84*f,57 + 57*f,-0.16 - 0.95*f);
  }
  for (const [x,y,r] of [[-173,0,4],[173,0,4],[0,-173,4],[0,173,4],[-243,54,7],[221,-74,7]]) {
    ellipse(x,y,r,r,0,ink);
  }
}

if (document.querySelector('#demo')) setupDemo(project);
if (document.querySelector('.stage')) {
  drawOrbit();
  setupCarousel();
  setupFilters();
}

if (location.hostname === 'curlz.xyz') {
  const counter = 114267165;
  const ym = window.ym = (...args) => (ym.a ||= []).push(args);
  ym.l = Date.now();
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.append(tag);
  ym(counter, 'init', {clickmap:true, trackLinks:true, accurateTrackBounce:true});
  const goal = name => window.ym(counter, 'reachGoal', name, {project:project || 'other', lang:document.documentElement.lang});
  if (project) goal('project_open');
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.hostname === 't.me' && link.pathname === '/zqape') goal('telegram');
    if (link.hostname === 'kwork.ru') goal('kwork');
    if (link.hostname === 'github.com') goal('github');
    if (link.protocol === 'mailto:') goal('email');
  });
  const demo = document.querySelector('#demo');
  demo?.addEventListener('click', event => {
    if (event.target.closest('button')) goal('demo_use');
  });
  demo?.addEventListener('change', () => goal('demo_use'));
}
