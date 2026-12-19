// ============================================================
// chat.js — Chat de la mesa.
// Los mensajes llegan del anfitrión (handleChatEvent) y se mandan con
// sendChat() de main.js. Nada se guarda: al cerrar la sala desaparece.
//
//  - Deslizar un mensaje a la izquierda = responderlo (como WhatsApp)
//  - Stickers de Avalon (imágenes en assets/stickers/)
//  - Se acomoda al espacio que deja el teclado del celular
// ============================================================

// Stickers: la imagen va en assets/stickers/<id>.webp y la mini en assets/stickers/small/<id>.webp.
// Mientras no exista la imagen, se muestra el retrato del personaje con su texto.
const STICKERS = [
  { id: 'risa', label: '¡Jajaja!', role: 'MERLIN' },
  { id: 'derrota', label: 'Perdimos…', role: 'SERVANT' },
  { id: 'eligeme', label: '¡Elígeme a mí!', role: 'SERVANT' },
  { id: 'sospecha', label: 'Mmm… sospechoso', role: 'PERCIVAL' },
  { id: 'yo-no-fui', label: 'Yo no fui', role: 'MORGANA' },
  { id: 'confia', label: 'Confía en mí', role: 'MINION' },
  { id: 'shh', label: 'Yo sé algo…', role: 'MERLIN' },
  { id: 'traicion', label: '¡Traición!', role: 'MORDRED' },
  { id: 'victoria', label: '¡Victoria!', role: 'PERCIVAL' },
];

const chatToggle = document.getElementById('chat-toggle');
const chatBadge = document.getElementById('chat-badge');
const chatPanel = document.getElementById('chat');
const chatList = document.getElementById('chat-list');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatPeek = document.getElementById('chat-peek');
const replyBar = document.getElementById('reply-bar');
const stickerTray = document.getElementById('sticker-tray');
const stickerButton = document.getElementById('sticker-button');

let chatMessages = [];
let chatOpen = false;
let chatUnread = 0;
let chatPeekTimer = null;
let replyingTo = null; // mensaje que estoy respondiendo

function myPlayerId() {
  return currentView ? currentView.myId : null;
}

function stickerById(id) {
  return STICKERS.find((s) => s.id === id);
}

// Texto corto de un mensaje (para citas y la burbuja de aviso)
function messagePreview(m) {
  if (m.sticker) {
    const s = stickerById(m.sticker);
    return `Sticker: ${s ? s.label : ''}`;
  }
  return m.text || '';
}

// ---------- Mensajes del anfitrión ----------

// { type: 'chat' | 'chat_history' | 'chat_reset', ... }
function handleChatEvent(msg) {
  if (msg.type === 'chat_reset') {
    chatMessages = [];
    chatUnread = 0;
    cancelReply();
  } else if (msg.type === 'chat_history') {
    chatMessages = Array.isArray(msg.messages) ? msg.messages.slice(-100) : [];
  } else if (msg.type === 'chat') {
    chatMessages.push(msg.message);
    if (chatMessages.length > 100) chatMessages.shift();
    const mine = msg.message.playerId === myPlayerId();
    if (!mine) playSound('tick'); // viene de sound.js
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

// ---------- Dibujar mensajes ----------

// Ruta de la imagen: la bandeja usa la versión mini (240 px), el chat la grande (512 px)
function stickerSrc(id, small = false) {
  return `assets/stickers/${small ? 'small/' : ''}${id}.webp`;
}

function stickerHtml(id, size = '') {
  const s = stickerById(id);
  if (!s) return '';
  // Si la imagen no existe, queda el retrato del personaje con su texto
  return `
    <span class="sticker ${size}">
      <img src="${stickerSrc(s.id, size === 'small')}" alt="${escapeHtml(s.label)}" decoding="async"
           onload="this.parentNode.classList.add('has-img')" onerror="this.remove()">
      <span class="sticker-fallback team-${roles[s.role].team}" aria-hidden="true">
        <span class="sticker-face">${optionalImg(roleThumbImage(s.role))}</span>
        <span class="sticker-label">${escapeHtml(s.label)}</span>
      </span>
    </span>`;
}

function quoteHtml(r) {
  if (!r) return '';
  const body = r.sticker
    ? `Sticker: ${escapeHtml((stickerById(r.sticker) || {}).label || '')}`
    : escapeHtml(r.text || '');
  return `
    <button type="button" class="reply-quote" data-goto="${escapeHtml(r.id)}">
      <strong>${escapeHtml(r.name)}</strong>
      <span>${body}</span>
    </button>`;
}

function chatItemHtml(m, animate) {
  const mine = m.playerId === myPlayerId();
  const time = new Date(m.ts).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  const classes = ['msg'];
  if (mine) classes.push('mine');
  if (m.sticker) classes.push('is-sticker');
  if (animate) classes.push('msg-in');

  return `
    <li class="${classes.join(' ')}" data-id="${escapeHtml(m.id)}">
      ${mine ? '' : `<strong class="msg-name">${escapeHtml(m.name)}</strong>`}
      ${quoteHtml(m.replyTo)}
      ${m.sticker ? stickerHtml(m.sticker) : `<span class="msg-text">${escapeHtml(m.text)}</span>`}
      <time>${time}</time>
      <button type="button" class="msg-reply-btn" data-reply="${escapeHtml(m.id)}" aria-label="Responder">↩</button>
      <span class="swipe-icon" aria-hidden="true">↩</span>
    </li>`;
}

function renderChatList() {
  chatList.innerHTML = chatMessages.length
    ? chatMessages.map((m) => chatItemHtml(m, false)).join('')
    : '<li class="chat-empty">Todavía no hay mensajes. Desliza un mensaje a la izquierda para responderlo. Todo se borra al terminar la partida.</li>';
  scrollChatToBottom();
}

function appendChatMessage(m, animate) {
  const empty = chatList.querySelector('.chat-empty');
  if (empty) empty.remove();
  chatList.insertAdjacentHTML('beforeend', chatItemHtml(m, animate));
  scrollChatToBottom();
}

function scrollChatToBottom() {
  chatList.scrollTop = chatList.scrollHeight;
}

function updateChatBadge() {
  chatBadge.hidden = chatUnread === 0;
  chatBadge.textContent = chatUnread > 9 ? '9+' : String(chatUnread);
  chatToggle.setAttribute('aria-label', chatUnread ? `Abrir chat, ${chatUnread} sin leer` : 'Abrir chat');
}

// Burbuja pequeña con el último mensaje cuando el chat está cerrado
function showChatPeek(m) {
  chatPeek.innerHTML = `<strong>${escapeHtml(m.name)}</strong> ${escapeHtml(messagePreview(m))}`;
  chatPeek.hidden = false;
  chatPeek.classList.remove('peek-in');
  void chatPeek.offsetWidth; // reinicia la animación
  chatPeek.classList.add('peek-in');
  clearTimeout(chatPeekTimer);
  chatPeekTimer = setTimeout(() => { chatPeek.hidden = true; }, 3500);
}

// ---------- Abrir / cerrar ----------

function openChat() {
  chatOpen = true;
  chatUnread = 0;
  chatPeek.hidden = true;
  chatPanel.hidden = false;
  document.body.classList.add('chat-open');
  chatToggle.setAttribute('aria-expanded', 'true');
  fitChatToViewport();
  renderChatList();
  updateChatBadge();
  // En celular no abrimos el teclado de golpe: primero que lean
  if (!isTouchDevice()) chatInput.focus({ preventScroll: true });
}

function closeChat() {
  chatOpen = false;
  chatPanel.hidden = true;
  document.body.classList.remove('chat-open');
  chatToggle.setAttribute('aria-expanded', 'false');
  closeStickerTray();
  cancelReply();
  chatInput.blur();
}

function isTouchDevice() {
  return window.matchMedia('(pointer: coarse)').matches;
}

// ---------- Responder ----------

function startReply(id) {
  const m = chatMessages.find((x) => x.id === id);
  if (!m) return;
  replyingTo = m;
  replyBar.innerHTML = `
    <div class="reply-bar-text">
      <strong>Respondiendo a ${m.playerId === myPlayerId() ? 'ti' : escapeHtml(m.name)}</strong>
      <span>${escapeHtml(messagePreview(m))}</span>
    </div>
    <button type="button" class="reply-cancel" data-chat="cancel-reply" aria-label="Cancelar respuesta">✕</button>`;
  replyBar.hidden = false;
  chatInput.focus({ preventScroll: true });
}

function cancelReply() {
  replyingTo = null;
  replyBar.hidden = true;
  replyBar.innerHTML = '';
}

// Tocar una cita lleva al mensaje original y lo ilumina
function goToMessage(id) {
  const li = chatList.querySelector(`.msg[data-id="${CSS.escape(id)}"]`);
  if (!li) {
    showToast('Ese mensaje ya no está en el chat.');
    return;
  }
  li.scrollIntoView({ block: 'center', behavior: 'smooth' });
  li.classList.remove('flash');
  void li.offsetWidth;
  li.classList.add('flash');
}

// ---------- Deslizar a la izquierda para responder ----------

const SWIPE_TRIGGER = 60; // px que hay que deslizar
let swipe = null;

chatList.addEventListener('pointerdown', (e) => {
  const li = e.target.closest('.msg');
  if (!li || e.button > 0 || e.target.closest('button')) return;
  swipe = { li, id: e.pointerId, x: e.clientX, y: e.clientY, active: false, armed: false };
});

chatList.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;

  if (!swipe.active) {
    // Si se mueve más en vertical, es scroll: no es un deslizamiento
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
    if (dx < -10 && Math.abs(dx) > Math.abs(dy)) {
      swipe.active = true;
      swipe.li.classList.add('swiping');
      try { swipe.li.setPointerCapture(e.pointerId); } catch { /* nada */ }
    } else {
      return;
    }
  }

  // Después del punto de disparo se mueve más lento (se siente como liga)
  const pull = Math.max(Math.min(dx, 0), -120);
  const shown = pull > -SWIPE_TRIGGER ? pull : -SWIPE_TRIGGER + (pull + SWIPE_TRIGGER) * 0.3;
  swipe.li.style.transform = `translateX(${shown}px)`;
  swipe.li.style.setProperty('--reply-progress', Math.min(1, -pull / SWIPE_TRIGGER).toFixed(2));

  const armed = pull <= -SWIPE_TRIGGER;
  if (armed && !swipe.armed && navigator.vibrate) navigator.vibrate(12);
  swipe.armed = armed;
  swipe.li.classList.toggle('armed', armed);
});

function endSwipe() {
  if (!swipe) return;
  const { li, active, armed } = swipe;
  swipe = null;
  if (!active) return;
  li.classList.remove('swiping', 'armed');
  li.style.transform = '';
  li.style.removeProperty('--reply-progress');
  if (armed) startReply(li.dataset.id);
}

chatList.addEventListener('pointerup', endSwipe);
chatList.addEventListener('pointercancel', endSwipe);

// ---------- Stickers ----------

function renderStickerTray() {
  stickerTray.innerHTML = STICKERS.map((s) => `
    <button type="button" class="sticker-option" data-sticker="${s.id}" aria-label="Enviar sticker: ${escapeHtml(s.label)}">
      ${stickerHtml(s.id, 'small')}
    </button>`).join('');
}

function toggleStickerTray() {
  if (stickerTray.hidden) openStickerTray();
  else closeStickerTray();
}

function openStickerTray() {
  if (!stickerTray.childElementCount) renderStickerTray();
  stickerTray.hidden = false;
  stickerButton.setAttribute('aria-expanded', 'true');
  chatInput.blur(); // que se esconda el teclado para ver los stickers
}

function closeStickerTray() {
  stickerTray.hidden = true;
  stickerButton.setAttribute('aria-expanded', 'false');
}

function sendSticker(id) {
  const payload = { sticker: id };
  if (replyingTo) payload.replyTo = replyingTo.id;
  if (sendChat(payload)) { // sendChat viene de main.js
    cancelReply();
    closeStickerTray();
  }
}

// ---------- Teclado del celular ----------
// En iPhone el teclado tapa la parte de abajo de la pantalla; en Android
// la achica. Con visualViewport sabemos el espacio que de verdad se ve y
// ponemos el chat justo en ese espacio.

function fitChatToViewport() {
  const vv = window.visualViewport;
  const root = document.documentElement;
  if (!vv) return;
  root.style.setProperty('--vv-height', `${vv.height}px`);
  root.style.setProperty('--vv-top', `${vv.offsetTop}px`);

  const keyboardOpen = window.innerHeight - vv.height > 120 || document.activeElement === chatInput && isTouchDevice();
  chatPanel.classList.toggle('kb-open', chatOpen && keyboardOpen && isTouchDevice());
  if (chatOpen) scrollChatToBottom();
}

if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', fitChatToViewport);
  window.visualViewport.addEventListener('scroll', fitChatToViewport);
}
chatInput.addEventListener('focus', () => {
  closeStickerTray();
  // El teclado tarda un poco en aparecer
  setTimeout(fitChatToViewport, 50);
  setTimeout(fitChatToViewport, 350);
});
chatInput.addEventListener('blur', () => setTimeout(fitChatToViewport, 100));

// ---------- Eventos ----------

chatToggle.addEventListener('click', () => (chatOpen ? closeChat() : openChat()));
chatPeek.addEventListener('click', openChat);

chatPanel.addEventListener('click', (e) => {
  if (e.target.closest('[data-chat="close"]')) { closeChat(); return; }
  if (e.target.closest('[data-chat="cancel-reply"]')) { cancelReply(); return; }
  const reply = e.target.closest('[data-reply]');
  if (reply) { startReply(reply.dataset.reply); return; }
  const quote = e.target.closest('[data-goto]');
  if (quote) { goToMessage(quote.dataset.goto); return; }
  const sticker = e.target.closest('[data-sticker]');
  if (sticker) { sendSticker(sticker.dataset.sticker); return; }
  if (e.target.closest('#sticker-button')) toggleStickerTray();
});

chatPanel.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!stickerTray.hidden) closeStickerTray();
  else if (replyingTo) cancelReply();
  else closeChat();
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  const payload = { text };
  if (replyingTo) payload.replyTo = replyingTo.id;
  if (sendChat(payload)) { // sendChat viene de main.js
    chatInput.value = '';
    cancelReply();
  }
});
