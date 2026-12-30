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
    button.innerHTML = `<strong>${row.sender_name} ↔ ${row.receiver_name}</strong><p class="text-xs text-slate-500 truncate">${row.last_message}</p>`;
    button.onclick = () => openConversation(row);
    list.append(button);
  });
}

async function openConversation(row) {
  active = row;
  title.textContent = `${row.sender_name} ↔ ${row.receiver_name}`;
  const messages = await api('/messages/support/conversation?sender_id=' +
    encodeURIComponent(row.sender_id) + '&receiver_id=' + encodeURIComponent(row.receiver_id));
  messagesEl.innerHTML = messages.map((m) => `<div class="mb-2 flex ${Number(m.sender_id) === Number(row.sender_id) ? 'justify-start' : 'justify-end'}"><div class="max-w-[80%] rounded-lg bg-slate-100 p-3">${m.body}</div></div>`).join('');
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
