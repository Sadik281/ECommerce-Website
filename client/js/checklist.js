import { renderNavbar } from './navbar.js?v=3';

renderNavbar();

const storageKey = 'member5-testing-checklist';
const steps = [
  'Register a new account',
  'Log in and log out',
  'Add two products to the cart as a customer',
  'Check out and pay with mock payment',
  'View the order in order history (status Paid)',
  'Log in as seller, add a product, update stock',
  'Create a bundle and check it appears on the product page',
  'Send a message customer to seller, then reply within 5 seconds'
];

const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
const checklist = document.getElementById('checklist');
const progress = document.getElementById('progress');

steps.forEach((step, index) => {
  const item = document.createElement('section');
  item.className = 'grid gap-3 bg-white border border-slate-200 rounded-xl p-6 shadow-sm';
  item.innerHTML = `
    <label class="flex items-start gap-2">
      <input type="checkbox" data-check="${index}" class="mt-1 h-4 w-4" ${saved[index]?.done ? 'checked' : ''}>
      <span>${index + 1}. ${step}</span>
    </label>
    <label class="grid gap-1 text-sm">Notes
      <textarea data-note="${index}" class="border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" rows="2">${escapeHtml(saved[index]?.notes || '')}</textarea>
    </label>`;
  checklist.appendChild(item);
});

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value;
  return element.innerHTML;
}

function saveState() {
  const state = {};
  steps.forEach((step, index) => {
    state[index] = {
      done: document.querySelector(`[data-check="${index}"]`).checked,
      notes: document.querySelector(`[data-note="${index}"]`).value
    };
  });
  localStorage.setItem(storageKey, JSON.stringify(state));
  updateProgress();
}

function updateProgress() {
  const done = [...document.querySelectorAll('[data-check]')].filter((box) => box.checked).length;
  progress.textContent = `${done} of 8 done`;
}

checklist.addEventListener('change', saveState);
checklist.addEventListener('input', saveState);

document.getElementById('reset-button').addEventListener('click', () => {
  document.querySelectorAll('[data-check]').forEach((box) => { box.checked = false; });
  document.querySelectorAll('[data-note]').forEach((note) => { note.value = ''; });
  localStorage.removeItem(storageKey);
  updateProgress();
});

updateProgress();
