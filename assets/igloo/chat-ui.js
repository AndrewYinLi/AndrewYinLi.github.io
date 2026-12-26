import { chatResponse, isProfane } from './chat.js';

const anonymous = uid => 'Anonymous#' + uid.slice(-5);
const nameKey = 'sandcastle.name';
const clock = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const fullTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

// Keep offline messages separate. Never upload local conversations on reconnect.
function localChat() {
  const key = 'sandcastle.localChat';
  let rows = [];
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) rows = saved.slice(-50);
  } catch { /* Storage may be disabled. */ }
  const uid = rows[0]?.uid || Math.random().toString(36).slice(2, 7);
  renderHistory(rows);
  return {
    uid,
    send(text, name) {
      const at = Date.now();
      if (rows.length === 50 && rows[0].at >= at - at % 86400000) {
        throw new Error('Daily limit reached. Chat resets at midnight UTC.');
      }
      const id = String(at);
      const response = chatResponse(text, id);
      rows = [...rows, { uid, id, name, text: response.text, at }].slice(-50);
      try { localStorage.setItem(key, JSON.stringify(rows)); } catch { /* In memory only. */ }
      renderHistory(rows);
      return response;
    }
  };
}

function renderHistory(messages) {
  const log = document.querySelector('#chat-log');
  const lines = document.createElement('div');
  function line(name, text, at, host = false) {
    const row = document.createElement('div');
    const time = document.createElement('time');
    time.dateTime = new Date(at).toISOString();
    time.textContent = clock.format(at);
    time.title = fullTime.format(at);
    const label = document.createElement('b');
    if (host) label.className = 'host';
    label.textContent = name + ': ';
    row.append(time, label, text);
    lines.append(row);
  }
  for (const { uid, name, id, text, at } of messages) {
    // Filter again on display in case a visitor wrote directly to the database.
    const response = chatResponse(text, id);
    const author = name && !isProfane(name) ? name : anonymous(uid);
    line(author, response.text, at);
    if (response.reply) line('Andrew', response.reply, at, true);
  }
  log.replaceChildren(lines);
  log.hidden = !messages.length;
}

export function chatUI(bar, field, speak) {
  const notice = document.querySelector('#chat-notice');
  const change = document.querySelector('#set-name');
  const form = document.querySelector('#name-form');
  const input = document.querySelector('#nickname');
  const submit = bar.querySelector('[type="submit"]');
  let name = '', timer;
  try { name = localStorage.getItem(nameKey) || ''; } catch { /* Storage may be disabled. */ }
  if (isProfane(name)) name = '';

  function notify(text) {
    clearTimeout(timer);
    notice.textContent = text;
    notice.hidden = false;
    timer = setTimeout(() => { notice.hidden = true; }, 4500);
  }

  const unavailable = () => notify('Public chat is unavailable. Reload to reconnect.');
  const ready = import('./chat-store.js')
    .then(({ connectChat }) => connectChat(renderHistory, unavailable))
    .catch(() => {
      field.placeholder = 'Local chat';
      field.setAttribute('aria-label', 'Local chat message');
      notify('Public chat offline. Messages stay in this browser.');
      return localChat();
    })
    .then(store => {
      input.placeholder = anonymous(store.uid);
      return store;
    });

  function toggleName(open) {
    form.hidden = !open;
    change.setAttribute('aria-expanded', String(open));
    if (!open) return;
    notice.hidden = true;
    input.value = name;
    input.setCustomValidity('');
    input.focus();
    input.select();
  }

  change.addEventListener('click', () => toggleName(form.hidden));
  document.querySelector('#cancel-name').addEventListener('click', () => toggleName(false));
  document.addEventListener('pointerdown', event => {
    if (!form.hidden && !form.contains(event.target) && event.target !== change) toggleName(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !form.hidden) {
      toggleName(false);
      change.focus();
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const next = input.value.trim();
    if (next && !/^[a-zA-Z0-9_][-a-zA-Z0-9_ ]{0,19}$/.test(next)) {
      input.setCustomValidity('Use letters, numbers, spaces, hyphens or underscores.');
    } else if (/^andrew$/i.test(next) || isProfane(next)) {
      input.setCustomValidity('Choose a different name.');
    }
    if (!input.reportValidity()) return;
    name = next;
    try { localStorage.setItem(nameKey, name); } catch { /* Keep this session's name. */ }
    toggleName(false);
    field.focus();
  });

  bar.addEventListener('submit', async event => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text || submit.disabled) return;
    submit.disabled = true;
    const author = name;
    field.blur();
    try {
      const store = await ready;
      const response = await store.send(text, author);
      // The log uses column-reverse, so zero is the newest line.
      document.querySelector('#chat-log').scrollTop = 0;
      if (field.value.trim() === text) field.value = '';
      notice.hidden = true;
      speak(response);
    } catch (error) {
      notify(error.message);
    } finally {
      submit.disabled = false;
    }
  });
}
