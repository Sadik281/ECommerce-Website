import { api } from './api.js';
import { getRole, requireLogin } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireLogin();
renderNavbar();
if (getRole() !== 'admin') window.location.href = 'index.html';

const list = document.getElementById('support-list');
const messagesEl = document.getElementById('support-messages');
const title = document.getElementById('support-title');
const input = document.getElementById('support-input');
const send = document.getElementById('support-send');
const form = document.getElementById('support-form');
let active = null;

async function loadList() {
  const rows = await api('/messages/support/conversations');
  list.innerHTML = '';
  rows.forEach((row) => {
    const button = document.createElement('button');
    button.className = 'rounded-lg border border-slate-200 p-3 text-left hover:bg-blue-50';
    const titleEl = document.createElement('strong');
    titleEl.textContent = `${row.sender_name} ↔ ${row.receiver_name}`;
    const preview = document.createElement('p');
    preview.className = 'text-xs text-slate-500 truncate';
    preview.textContent = row.last_message || '';
    button.append(titleEl, preview);
    button.onclick = () => openConversation(row);
    list.append(button);
  });
  const params = new URLSearchParams(window.location.search);
  const senderId = params.get('sender_id');
  const receiverId = params.get('receiver_id');
  if (senderId && receiverId) {
    const row = rows.find((item) =>
      String(item.sender_id) === String(senderId) && String(item.receiver_id) === String(receiverId) ||
      String(item.sender_id) === String(receiverId) && String(item.receiver_id) === String(senderId)
    );
    if (row) await openConversation(row);
  }
}

async function openConversation(row) {
  active = row;
  title.textContent = `${row.sender_name} ↔ ${row.receiver_name}`;
  const messages = await api('/messages/support/conversation?sender_id=' +
    encodeURIComponent(row.sender_id) + '&receiver_id=' + encodeURIComponent(row.receiver_id));
  messagesEl.replaceChildren();
  messages.forEach((m) => {
    const wrapper = document.createElement('div');
    wrapper.className = `mb-2 flex ${Number(m.sender_id) === Number(row.sender_id) ? 'justify-start' : 'justify-end'}`;
    const bubble = document.createElement('div');
    bubble.className = 'max-w-[80%] rounded-lg bg-slate-100 p-3';
    bubble.textContent = m.body || '';
    wrapper.append(bubble);
    messagesEl.append(wrapper);
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

input.addEventListener('input', () => send.disabled = !input.value.trim() || !active);
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = input.value.trim();
  if (!body || !active) return;
  const receiver = active.sender_role === 'customer' ? active.sender_id :
    active.receiver_role === 'customer' ? active.receiver_id : active.sender_id;
  await api('/messages/support/reply', { method:'POST', body:JSON.stringify({ receiver_id:receiver, body }) });
  input.value = '';
  await openConversation(active);
});

loadList().catch((e) => list.textContent = e.message);
