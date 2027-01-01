const lang = document.documentElement.lang;
const t = (ru, en) => lang === 'ru' ? ru : en;
const get = id => document.getElementById(id);

try {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.dataset.theme = savedTheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = savedTheme === 'dark' ? '#181917' : '#ffffff';
  }
} catch {}

const themeToggle = get('theme-toggle');
if (themeToggle) {
  themeToggle.onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#181917' : '#ffffff';
    try { localStorage.setItem('theme', next); } catch {}
  };
}

const address = get('server-address').textContent;
const copy = get('ip-copy');
copy.hidden = !navigator.clipboard;
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(address);
    get('copy-status').textContent = t('Адрес скопирован.', 'Address copied.');
  } catch {
    get('copy-status').textContent = t('Скопируйте адрес вручную.', 'Copy the address manually.');
  }
};

async function getJSON(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

async function showServerStatus() {
  const badge = get('mc-status');
  badge.textContent = t('Проверяем статус…', 'Checking server status…');
  const lookup = kind => getJSON(`https://api.mcstatus.io/v2/status/${kind}/${encodeURIComponent(address)}`).catch(() => null);
  let data = await lookup('java');
  if (!data?.online) {
    const bedrock = await lookup('bedrock');
    if (!data || bedrock?.online) data = bedrock;
  }
  if (!data) {
    badge.textContent = t('Статус недоступен', 'Status unavailable');
    return;
  }
  if (!data.online) {
    badge.textContent = t('Сервер офлайн', 'Server offline');
    return;
  }

  const online = data.players?.online ?? 0;
  const max = data.players?.max ?? 0;
  badge.dataset.online = 'true';
  badge.textContent = t('Сервер онлайн', 'Server online') + (max > 0 ? ` (${online}/${max})` : '');
  const players = get('mc-players');
  for (const player of data.players?.list || []) {
    const icon = new Image(28, 28);
    icon.src = `https://mc-heads.net/avatar/${encodeURIComponent(player.uuid || player.name_clean)}/28`;
    icon.alt = '';
    icon.loading = 'lazy';
    const item = document.createElement('li');
    item.append(icon, player.name_clean);
    players.append(item);
  }
  players.hidden = !players.childElementCount;
  if (players.hidden) badge.textContent += online > 0 ? t(' · Ники скрыты', ' · Player names hidden') : t(' · Игроков нет', ' · No players');
}

showServerStatus();
getJSON('https://discord.com/api/v10/invites/XJTZtrzbRh?with_counts=true').then(data => {
  const { approximate_presence_count: online, approximate_member_count: members } = data;
  if (!Number.isInteger(online) || !Number.isInteger(members)) return;
  const counts = get('discord-counts');
  counts.textContent = t(`В сети ${online} из ${members}`, `${online} of ${members} members online`);
  counts.hidden = false;
}).catch(() => {});

const form = get('ap-form');
const fields = form.querySelector('fieldset');
const status = get('ap-status');
const submit = get('ap-submit');
const verificationError = t(
  'Не удалось пройти проверку. Попробуйте ещё раз или подайте заявку через Telegram.',
  'Verification failed. Try again or apply via Telegram.'
);
const messages = {
  duplicate: t('Заявка с таким ником уже есть.', 'An application with this username already exists.'),
  'too many': t('С вашей сети отправлено слишком много заявок. Попробуйте завтра.', 'Too many applications from your network. Try again tomorrow.'),
  'bad form': t('Проверьте ник, контакт и возраст.', 'Check your username, contact details and age.'),
  'captcha failed': verificationError,
  'delivery failed': t(
    'Заявка сохранена, но уведомление в Telegram не отправилось. Повторите отправку с тем же ником и контактом.',
    'Your application was saved, but Telegram could not be notified. Try again with the same username and contact details.'
  ),
  'delivery pending': t(
    'Уведомление в Telegram ещё отправляется. Подождите немного и попробуйте снова.',
    'Telegram is still being notified. Wait a moment and try again.'
  )
};

const captcha = document.createElement('script');
captcha.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
captcha.onerror = () => { status.textContent = verificationError; };
let widget, finishVerification;
captcha.onload = () => {
  try {
    widget = window.turnstile.render('#ap-captcha', {
      sitekey: '0x4AAAAAAFtGdMckXwpC0pjR',
      language: lang,
      theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
      appearance: 'interaction-only',
      execution: 'execute',
      size: 'compact',
      'response-field': false,
      retry: 'never',
      callback: token => finishVerification?.(token),
      'error-callback': () => { finishVerification?.(''); return true; },
      'timeout-callback': () => finishVerification?.(''),
      'unsupported-callback': () => finishVerification?.('')
    });
    if (widget == null) throw new Error('Verification unavailable');
    submit.disabled = false;
  } catch {
    captcha.onerror();
  }
};

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const application = Object.fromEntries(new FormData(form));
  fields.disabled = submit.disabled = true;
  status.textContent = t('Выполняем проверку…', 'Verifying…');
  let timer;
  try {
    const token = await new Promise(resolve => {
      finishVerification = resolve;
      timer = setTimeout(() => resolve(''), 90000);
      window.turnstile.execute('#ap-captcha');
    });
    if (!token) {
      status.textContent = verificationError;
      return;
    }
    status.textContent = t('Отправляем заявку…', 'Sending application…');
    const res = await fetch('https://shoutbox.curlz.xyz/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...application, token }),
      signal: AbortSignal.timeout(18000)
    });
    const result = await res.json();
    if (!res.ok || result.ok !== true) throw new Error(result.error);
    form.reset();
    status.textContent = t('Заявка отправлена. Администратор свяжется с вами.', 'Application sent. The admin will get in touch.');
  } catch (error) {
    status.textContent = Object.hasOwn(messages, error.message)
      ? messages[error.message]
      : t('Не удалось отправить заявку. Попробуйте ещё раз или напишите в Telegram.', 'Could not send your application. Try again or apply via Telegram.');
  } finally {
    clearTimeout(timer);
    finishVerification = null;
    fields.disabled = submit.disabled = false;
    window.turnstile.reset(widget);
  }
});

document.head.append(captcha);
