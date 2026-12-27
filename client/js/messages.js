import { api } from './api.js';
import { requireLogin } from './auth.js';
import { renderNavbar } from './navbar.js';

requireLogin();
renderNavbar();

const me = await api('/users/me').catch((error) => {
  document.getElementById('messages-error').textContent = error.message;
  return null;
});

const conversationList = document.getElementById('conversation-list');
const chatMessages = document.getElementById('chat-messages');
const chatTitle = document.getElementById('chat-title');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const sendForm = document.getElementById('send-form');
const errorMessage = document.getElementById('messages-error');
let conversationId = new URLSearchParams(window.location.search).get('with');
let pollInterval = null;

async function loadConversationPeople() {
  try {
    // CHECK: backend conversations endpoint
    const messages = await api('/messages');
    const people = new Map();
    (Array.isArray(messages) ? messages : []).forEach((message) => {
      // CHECK: backend field name
      const senderId = String(message.sender_id);
      // CHECK: backend field name
      const receiverId = String(message.receiver_id);
      const personId = senderId === String(me.id) ? receiverId : senderId;
      if (personId && personId !== String(me.id) && !people.has(personId)) {
        people.set(personId, message.sender_name || message.receiver_name || `User ${personId}`);
      }
    });

    conversationList.innerHTML = '';
    if (people.size === 0) {
      conversationList.textContent = 'No conversations yet';
    } else {
      people.forEach((name, id) => {
        const link = document.createElement('button');
        link.type = 'button';
        link.className = `rounded-lg border border-slate-300 px-3 py-2 text-left text-slate-700 hover:bg-slate-50 ${conversationId === id ? 'border-blue-600 text-blue-600' : ''}`;
        link.textContent = name;
        link.addEventListener('click', () => openConversation(id));
        conversationList.appendChild(link);
      });
    }
  } catch (error) {
    conversationList.textContent = error.message;
  }
}

async function loadChat() {
  if (!conversationId) {
    chatMessages.innerHTML = '';
    chatTitle.textContent = 'Select a conversation';
    sendButton.disabled = true;
    return;
  }
  chatTitle.textContent = `Conversation with user ${conversationId}`;
  sendButton.disabled = messageInput.value.trim().length === 0;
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
    // CHECK: backend field name
    const mine = String(message.sender_id) === String(me.id);
    const bubble = document.createElement('div');
    bubble.className = mine ? 'mb-2 flex justify-end' : 'mb-2 flex justify-start';
    bubble.innerHTML = `<div class="${mine ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-900'} max-w-[80%] break-words rounded-lg p-3">${escapeHtml(message.body)}</div>`;
    chatMessages.appendChild(bubble);
  });
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value == null ? '' : value;
  return element.innerHTML;
}

function openConversation(id) {
  conversationId = id;
  const url = new URL(window.location.href);
  url.searchParams.set('with', id);
  window.history.replaceState({}, '', url);
  errorMessage.textContent = '';
  loadChat();
  loadConversationPeople();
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
    await api('/messages', {
      method: 'POST',
      body: JSON.stringify({ receiver_id: conversationId, body })
    });
    messageInput.value = '';
    await loadChat();
  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    sendButton.disabled = messageInput.value.trim().length === 0;
  }
});

if (me) {
  loadConversationPeople();
  loadChat();
  pollInterval = window.setInterval(loadChat, 5000);
}

window.addEventListener('beforeunload', () => {
  if (pollInterval) window.clearInterval(pollInterval);
});
