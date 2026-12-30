import { api } from './api.js';
import { requireLogin } from './auth.js';
import { renderNavbar } from './navbar.js?v=3';

requireLogin();
renderNavbar();

const conversationList = document.getElementById('conversation-list');
const chatMessages = document.getElementById('chat-messages');
const chatTitle = document.getElementById('chat-title');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const sendForm = document.getElementById('send-form');
const errorMessage = document.getElementById('messages-error');
const contextBanner = document.getElementById('context-banner');
const liveStatus = document.getElementById('live-status');
let conversationId = new URLSearchParams(window.location.search).get('with');
let activeConversation = null;
let pollInterval = null;
let me = null;

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value == null ? '' : value;
  return element.innerHTML;
}

function formatTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

async function loadConversationList() {
  let people = [];
  try {
    // CHECK: backend /messages/conversations endpoint
    const conversations = await api('/messages/conversations');
    people = Array.isArray(conversations) ? conversations : [];
    conversationList.innerHTML = '';
    if (!people.length) {
      conversationList.textContent = 'No conversations yet';
      return;
    }
    people.forEach((conversation) => {
      const id = String(conversation.id || conversation.participant_id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `w-full rounded-lg border px-3 py-3 text-left transition ${conversationId === id ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300'}`;
      button.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <strong class="truncate text-sm text-slate-900">${escapeHtml(conversation.participant_name || `User ${id}`)}</strong>
          ${Number(conversation.unread) > 0 ? `<span class="rounded-full bg-blue-700 px-2 py-0.5 text-[10px] font-bold text-white">${Number(conversation.unread)}</span>` : ''}
        </div>
        <p class="mt-1 truncate text-xs text-slate-500">${escapeHtml(conversation.preview || 'No messages yet')}</p>
        <div class="mt-2 flex items-center justify-between gap-2">
          <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">${escapeHtml(conversation.type || 'Support')}</span>
          <span class="text-[10px] text-slate-400">${escapeHtml(formatTime(conversation.timestamp))}</span>
        </div>`;
      button.addEventListener('click', () => openConversation(id, conversation));
      conversationList.appendChild(button);
    });
  } catch (error) {
    conversationList.textContent = error.message;
    return [];
  }
  return people;
}

function clearPoll() {
  if (pollInterval) window.clearInterval(pollInterval);
  pollInterval = null;
}

async function loadChat() {
  if (!conversationId) {
    chatMessages.innerHTML = '';
    chatTitle.textContent = 'Select a conversation';
    sendButton.disabled = true;
    liveStatus.classList.add('hidden');
    return;
  }
  try {
    const messages = await api(`/messages?conversationId=${encodeURIComponent(conversationId)}`);
    renderMessages(Array.isArray(messages) ? messages : []);
  } catch (error) {
    errorMessage.textContent = error.message;
  }
}

function renderMessages(messages) {
  chatMessages.innerHTML = '';
  messages.forEach((message) => {
    const mine = String(message.sender_id) === String(me.id);
    const wrapper = document.createElement('div');
    wrapper.className = mine ? 'mb-3 flex justify-end' : 'mb-3 flex justify-start';
    wrapper.innerHTML = `<div class="max-w-[80%]">
      <div class="${mine ? 'rounded-2xl rounded-br-md bg-blue-700 text-white' : 'rounded-2xl rounded-bl-md bg-slate-100 text-slate-900'} break-words px-3 py-2 text-sm">${escapeHtml(message.body)}</div>
      <p class="mt-1 ${mine ? 'text-right' : 'text-left'} text-[10px] text-slate-400">${escapeHtml(formatTime(message.sent_at))}</p>
    </div>`;
    chatMessages.appendChild(wrapper);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function openConversation(id, conversation) {
  clearPoll();
  conversationId = id;
  activeConversation = conversation;
  const url = new URL(window.location.href);
  url.searchParams.set('with', id);
  window.history.replaceState({}, '', url);
  chatTitle.textContent = conversation.participant_name || `Conversation ${id}`;
  contextBanner.classList.toggle('hidden', !conversation.order_id && !conversation.product_id);
  if (conversation.order_id) contextBanner.innerHTML = `Order context: <a class="font-bold underline" href="order.html?id=${encodeURIComponent(conversation.order_id)}">#${escapeHtml(conversation.order_id)}</a>`;
  if (!conversation.order_id && conversation.product_id) contextBanner.innerHTML = `Product context: <a class="font-bold underline" href="product.html?id=${encodeURIComponent(conversation.product_id)}">View product #${escapeHtml(conversation.product_id)}</a>`;
  liveStatus.classList.remove('hidden');
  liveStatus.classList.add('inline-flex');
  sendButton.disabled = messageInput.value.trim().length === 0;
  errorMessage.textContent = '';
  loadChat();
  loadConversationList();
  pollInterval = window.setInterval(loadChat, 5000);
}

messageInput.addEventListener('input', () => {
  sendButton.disabled = messageInput.value.trim().length === 0 || !conversationId;
});

sendForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const body = messageInput.value.trim();
  if (!body || !conversationId) return;
  sendButton.disabled = true;
  try {
    const payload = {
      receiver_id: activeConversation?.participant_id || conversationId,
      body,
    };
    if (activeConversation?.product_id) payload.product_id = activeConversation.product_id;
    if (activeConversation?.order_id) payload.order_id = activeConversation.order_id;
    await api('/messages', { method: 'POST', body: JSON.stringify(payload) });
    messageInput.value = '';
    await loadChat();
  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    sendButton.disabled = messageInput.value.trim().length === 0;
  }
});

window.addEventListener('beforeunload', clearPoll);

me = await api('/users/me').catch((error) => {
  errorMessage.textContent = error.message;
  return null;
});

if (me) {
  const conversations = await loadConversationList();
  if (conversationId) {
    const match = conversations.find((conversation) =>
      String(conversation.id || conversation.participant_id) === String(conversationId)
    );
    openConversation(conversationId, match || {
      id: conversationId,
      participant_id: conversationId,
      participant_name: `Conversation ${conversationId}`,
    });
  } else {
    loadChat();
  }
}