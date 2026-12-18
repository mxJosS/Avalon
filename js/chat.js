// ============================================================
// chat.js — Chat de la mesa.
// Los mensajes llegan del anfitrión (handleChatEvent) y se mandan con
// sendChat() de main.js. Nada se guarda: al cerrar la sala desaparece.
// ============================================================

const chatToggle = document.getElementById('chat-toggle');
const chatBadge = document.getElementById('chat-badge');
const chatPanel = document.getElementById('chat');
const chatList = document.getElementById('chat-list');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatPeek = document.getElementById('chat-peek');

let chatMessages = [];
let chatOpen = false;
let chatUnread = 0;
let chatPeekTimer = null;

function myPlayerId() {
  return currentView ? currentView.myId : null;
}

// Mensajes del anfitrión: { type: 'chat' | 'chat_history' | 'chat_reset', ... }
function handleChatEvent(msg) {
  if (msg.type === 'chat_reset') {
    chatMessages = [];
    chatUnread = 0;
  } else if (msg.type === 'chat_history') {
    chatMessages = Array.isArray(msg.messages) ? msg.messages.slice(-100) : [];
  } else if (msg.type === 'chat') {
    chatMessages.push(msg.message);
    if (chatMessages.length > 100) chatMessages.shift();
    const mine = msg.message.playerId === myPlayerId();
    if (!chatOpen && !mine) {
      chatUnread++;
      showChatPeek(msg.message);
    }
    if (chatOpen) {
      appendChatMessage(msg.message, true);
      updateChatBadge();
      return;
    }
  }
  renderChatList();
  updateChatBadge();
}

// El botón del chat solo existe dentro de una sala
function showChatButton(show) {
  chatToggle.hidden = !show;
  if (!show) {
    closeChat();
    chatPeek.hidden = true;
  }
}

function chatItemHtml(m, animate) {
  const mine = m.playerId === myPlayerId();
  const time = new Date(m.ts).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  return `
    <li class="msg ${mine ? 'mine' : ''} ${animate ? 'msg-in' : ''}">
      ${mine ? '' : `<strong>${escapeHtml(m.name)}</strong>`}
      <span class="msg-text">${escapeHtml(m.text)}</span>
      <time>${time}</time>
    </li>`;
}

function renderChatList() {
  chatList.innerHTML = chatMessages.length
    ? chatMessages.map((m) => chatItemHtml(m, false)).join('')
    : '<li class="chat-empty">Todavía no hay mensajes. Lo que escriban aquí se borra al terminar la partida.</li>';
  chatList.scrollTop = chatList.scrollHeight;
}

function appendChatMessage(m, animate) {
  const empty = chatList.querySelector('.chat-empty');
  if (empty) empty.remove();
  chatList.insertAdjacentHTML('beforeend', chatItemHtml(m, animate));
  chatList.scrollTop = chatList.scrollHeight;
}

function updateChatBadge() {
  chatBadge.hidden = chatUnread === 0;
  chatBadge.textContent = chatUnread > 9 ? '9+' : String(chatUnread);
  chatToggle.setAttribute('aria-label', chatUnread ? `Abrir chat, ${chatUnread} sin leer` : 'Abrir chat');
}

// Burbuja pequeña con el último mensaje cuando el chat está cerrado
function showChatPeek(m) {
  chatPeek.innerHTML = `<strong>${escapeHtml(m.name)}</strong> ${escapeHtml(m.text)}`;
  chatPeek.hidden = false;
  chatPeek.classList.remove('peek-in');
  void chatPeek.offsetWidth; // reinicia la animación
  chatPeek.classList.add('peek-in');
  clearTimeout(chatPeekTimer);
  chatPeekTimer = setTimeout(() => { chatPeek.hidden = true; }, 3500);
}

function openChat() {
  chatOpen = true;
  chatUnread = 0;
  chatPeek.hidden = true;
  chatPanel.hidden = false;
  chatToggle.setAttribute('aria-expanded', 'true');
  renderChatList();
  updateChatBadge();
  chatInput.focus({ preventScroll: true });
}

function closeChat() {
  chatOpen = false;
  chatPanel.hidden = true;
  chatToggle.setAttribute('aria-expanded', 'false');
}

chatToggle.addEventListener('click', () => (chatOpen ? closeChat() : openChat()));
chatPeek.addEventListener('click', openChat);

chatPanel.addEventListener('click', (e) => {
  if (e.target.closest('[data-chat="close"]')) closeChat();
});

chatPanel.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeChat();
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  if (sendChat(text)) chatInput.value = ''; // sendChat viene de main.js
});
