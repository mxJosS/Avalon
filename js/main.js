// ============================================================
// main.js — Une la lógica (game.js), la red (network.js) y la UI (ui.js).
//
// Reconexión: en el celular, al cambiar de app la pestaña se "duerme" y se
// corta la conexión. Para que nadie pierda su lugar:
//   - Cada navegador tiene una ficha secreta (token) guardada en localStorage.
//     Al volver a entrar con esa ficha, el anfitrión le devuelve su mismo
//     asiento y su mismo rol.
//   - Los jugadores mandan 'ping' cada 4 s. Si dejan de oír al anfitrión,
//     se reconectan solos. Si el anfitrión deja de oír a alguien, lo marca
//     como desconectado (sin sacarlo de la partida).
//   - El anfitrión guarda la partida en localStorage. Si recarga la página,
//     puede recuperar la misma sala con el mismo código.
// ============================================================

const SESSION_KEY = 'avalon-session';
const SESSION_MAX_AGE = 6 * 60 * 60 * 1000; // 6 horas
const HEARTBEAT_MS = 4000;
const HOST_SILENCE_MS = 12000;   // el jugador no oye al anfitrión en 12 s -> reconecta
const PLAYER_SILENCE_MS = 15000; // el anfitrión no oye a un jugador en 15 s -> desconectado

let mode = null;       // 'host' | 'client'
let myId = null;       // mi id de jugador
let roomCode = null;
let gameState = null;  // ¡SOLO existe en el navegador del anfitrión!
let hostConn = null;
let clientConn = null;
let session = null;    // { role, code, name, ... } guardado en localStorage

// ---------- Utilidades ----------

function randomId(length) {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

// Ficha secreta de este navegador (no se le muestra a nadie)
function getPlayerToken() {
  try {
    let token = localStorage.getItem('avalon-token');
    if (!token) {
      token = randomId(24);
      localStorage.setItem('avalon-token', token);
    }
    return token;
  } catch {
    if (!getPlayerToken.memory) getPlayerToken.memory = randomId(24);
    return getPlayerToken.memory;
  }
}

function saveSession(data) {
  session = { ...session, ...data, ts: Date.now() };
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* sin espacio: no pasa nada */ }
}

function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (saved && saved.code && Date.now() - saved.ts < SESSION_MAX_AGE) return saved;
  } catch { /* nada guardado */ }
  return null;
}

function clearSession() {
  session = null;
  try { localStorage.removeItem(SESSION_KEY); } catch { /* nada */ }
}

// ============================================================
// ANFITRIÓN
// ============================================================

const tokenToPlayer = new Map(); // ficha secreta -> id de jugador
const peerToPlayer = new Map();  // conexión -> id de jugador
const playerToPeer = new Map();  // id de jugador -> conexión
const lastSeen = new Map();      // id de jugador -> última vez que supimos de él
let hostTimer = null;
let lastTick = 0;

// Chat: vive SOLO en la memoria del anfitrión mientras dura la partida.
// No se guarda en localStorage ni en ningún lado; se borra al empezar
// una partida nueva y desaparece al cerrar la sala.
let chatLog = [];
const lastChatAt = new Map();

// payload: { text } o { sticker }  y opcionalmente { replyTo: id del mensaje que se responde }
function handleChat(playerId, payload) {
  const player = findPlayer(gameState, playerId);
  if (!player || !payload) return;

  const message = { id: randomId(8), playerId, name: player.name, ts: Date.now() };

  if (payload.sticker) {
    // Solo stickers que existen (STICKERS viene de chat.js)
    if (!STICKERS.some((s) => s.id === payload.sticker)) return;
    message.sticker = payload.sticker;
  } else {
    const text = String(payload.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!text) return;
    message.text = text;
  }

  // Respuesta: copiamos la cita del mensaje original que guarda el anfitrión
  // (no la que manda el jugador, para que nadie invente citas)
  if (payload.replyTo) {
    const original = chatLog.find((m) => m.id === payload.replyTo);
    if (original) {
      message.replyTo = {
        id: original.id,
        name: original.name,
        text: original.text ? original.text.slice(0, 90) : null,
        sticker: original.sticker || null,
      };
    }
  }

  // Máximo un mensaje cada 0.6 s por jugador
  if (message.ts - (lastChatAt.get(playerId) || 0) < 600) return;
  lastChatAt.set(playerId, message.ts);

  chatLog.push(message);
  if (chatLog.length > 100) chatLog.shift();
  sendToEveryone({ type: 'chat', message });
}

function resetChat() {
  chatLog = [];
  sendToEveryone({ type: 'chat_reset' });
}

// Mensajes que no son la vista del juego (chat): a todos, incluido yo
function sendToEveryone(msg) {
  for (const player of gameState.players) {
    if (player.id === myId) {
      handleChatEvent(msg);
    } else {
      const peerId = playerToPeer.get(player.id);
      if (peerId) hostConn.sendTo(peerId, msg);
    }
  }
}

// resume: sesión guardada para recuperar una sala después de recargar
function hostGame(name, resume = null) {
  stopClient();
  mode = 'host';
  session = null;
  tokenToPlayer.clear();
  peerToPlayer.clear();
  playerToPeer.clear();
  lastSeen.clear();
  chatLog = [];
  handleChatEvent({ type: 'chat_reset' });
  renderHome(resume ? `Recuperando la sala ${resume.code}…` : 'Creando sala…');

  hostConn = new HostConnection({
    onReady(code) {
      roomCode = code;

      if (resume) {
        gameState = resume.state;
        myId = gameState.hostId;
        for (const [token, playerId] of resume.tokens) tokenToPlayer.set(token, playerId);
        // Todos menos yo aparecen desconectados hasta que vuelvan a entrar
        if (gameState.phase === 'lobby') {
          gameState.players = gameState.players.filter((p) => p.id === myId);
        } else {
          for (const p of gameState.players) if (p.id !== myId) p.connected = false;
        }
      } else {
        myId = 'host-' + randomId(6);
        gameState = createGame(myId);
        addPlayer(gameState, myId, name);
      }

      tokenToPlayer.set(getPlayerToken(), myId);
      saveSession({ role: 'host', code, name });
      startHostHeartbeat();
      broadcastState();
    },
    onMessage: handleHostMessage,
    onPeerLeft: handlePeerLeft,
    onRetrying(attempt) {
      renderHome(`Recuperando la sala ${resume.code}… (intento ${attempt})`);
    },
    onError(err) {
      if (err.type === 'unavailable-id' && resume) {
        showToast('No se pudo recuperar la sala. Crea una nueva.');
        clearSession();
        renderHome();
        return;
      }
      showToast('Error de conexión: ' + err.type);
    },
  });

  hostConn.start(resume ? resume.code : null);
}

function handleHostMessage(peerId, msg) {
  if (!gameState || !msg || typeof msg !== 'object') return;
  if (msg.type === 'join') {
    handleJoin(peerId, msg);
    return;
  }

  const playerId = peerToPlayer.get(peerId);
  if (!playerId) return;
  markSeen(playerId);

  if (msg.type === 'ping') {
    hostConn.sendTo(peerId, { type: 'pong' });
    return;
  }
  if (msg.type === 'chat') {
    handleChat(playerId, { text: msg.text, sticker: msg.sticker, replyTo: msg.replyTo });
    return;
  }
  if (msg.type === 'leave') {
    // Se fue a propósito: en el lobby deja su lugar; en partida queda desconectado
    peerToPlayer.delete(peerId);
    playerToPeer.delete(playerId);
    hostConn.closePeer(peerId);
    playerGone(playerId);
    return;
  }
  processAction(playerId, msg);
}

// Alguien entra (o regresa) a la sala
function handleJoin(peerId, msg) {
  const token = typeof msg.token === 'string' ? msg.token.slice(0, 64) : '';
  if (!token) {
    hostConn.sendTo(peerId, { type: 'error', error: 'No se pudo identificar tu navegador.' });
    return;
  }

  let playerId = tokenToPlayer.get(token);
  if (playerId === myId) {
    hostConn.sendTo(peerId, { type: 'error', error: 'Ya estás en esta sala en otra pestaña.' });
    return;
  }

  let player = playerId ? findPlayer(gameState, playerId) : null;
  if (!player) {
    // Jugador nuevo (o alguien que salió del lobby y regresa)
    playerId = playerId || 'p-' + randomId(8);
    const result = addPlayer(gameState, playerId, msg.name);
    if (!result.ok) {
      hostConn.sendTo(peerId, { type: 'error', error: result.error });
      return;
    }
    tokenToPlayer.set(token, playerId);
    player = findPlayer(gameState, playerId);
  }

  // Si todavía tenía una conexión vieja abierta, la soltamos
  const oldPeer = playerToPeer.get(playerId);
  if (oldPeer && oldPeer !== peerId) {
    peerToPlayer.delete(oldPeer);
    hostConn.closePeer(oldPeer);
  }

  peerToPlayer.set(peerId, playerId);
  playerToPeer.set(playerId, peerId);
  player.connected = true;
  lastSeen.set(playerId, Date.now());
  broadcastState();
  hostConn.sendTo(peerId, { type: 'chat_history', messages: chatLog });
}

function markSeen(playerId) {
  lastSeen.set(playerId, Date.now());
  const player = findPlayer(gameState, playerId);
  if (player && !player.connected) {
    player.connected = true;
    broadcastState();
  }
}

function handlePeerLeft(peerId) {
  const playerId = peerToPlayer.get(peerId);
  peerToPlayer.delete(peerId);
  if (!playerId || playerToPeer.get(playerId) !== peerId) return;
  playerToPeer.delete(playerId);
  playerGone(playerId);
}

// En el lobby se va de la mesa; a mitad de partida solo queda "desconectado"
function playerGone(playerId) {
  if (!gameState) return;
  removePlayer(gameState, playerId);
  broadcastState();
}

// Revisa cada 4 s quién dejó de mandar señales
function startHostHeartbeat() {
  clearInterval(hostTimer);
  lastTick = Date.now();
  hostTimer = setInterval(() => {
    const now = Date.now();
    const wasAsleep = now - lastTick > HEARTBEAT_MS * 3;
    lastTick = now;

    // Si MI pestaña estuvo dormida, no es culpa de los demás: les damos chance
    if (wasAsleep) {
      for (const id of lastSeen.keys()) lastSeen.set(id, now);
      return;
    }

    for (const p of [...gameState.players]) {
      if (p.id === myId || !p.connected) continue;
      if (now - (lastSeen.get(p.id) || 0) < PLAYER_SILENCE_MS) continue;
      const peerId = playerToPeer.get(p.id);
      if (peerId) {
        peerToPlayer.delete(peerId);
        playerToPeer.delete(p.id);
        hostConn.closePeer(peerId);
      }
      playerGone(p.id);
    }
  }, HEARTBEAT_MS);
}

// Toda acción (mía o de otro jugador) pasa por aquí
function processAction(playerId, action) {
  const result = handleAction(gameState, playerId, action);
  if (!result.ok) {
    sendError(playerId, result.error);
    return;
  }
  broadcastState();
  if (action.type === 'start') resetChat(); // cada partida empieza con el chat vacío
}

// Manda a cada jugador SU vista personalizada y guarda la partida
function broadcastState() {
  for (const player of gameState.players) {
    const view = getPlayerView(gameState, player.id);
    view.roomCode = roomCode;
    if (player.id === myId) {
      renderView(view); // el anfitrión se dibuja a sí mismo directo
    } else {
      const peerId = playerToPeer.get(player.id);
      if (peerId) hostConn.sendTo(peerId, { type: 'state', view });
    }
  }
  saveSession({ role: 'host', code: roomCode, state: gameState, tokens: [...tokenToPlayer] });
}

function sendError(playerId, error) {
  if (playerId === myId) {
    showToast(error);
    return;
  }
  const peerId = playerToPeer.get(playerId);
  if (peerId) hostConn.sendTo(peerId, { type: 'error', error });
}

// ============================================================
// JUGADOR
// ============================================================

let reconnectTimer = null;
let reconnectAttempts = 0;
let lastHostMessage = 0;
let clientTimer = null;

function joinGame(code, name) {
  stopHost();
  mode = 'client';
  session = null;
  saveSession({ role: 'client', code, name });
  reconnectAttempts = 0;
  renderHome(`Conectando a la sala ${code}…`);
  connectClient();
  startClientHeartbeat();
}

function connectClient() {
  if (clientConn) clientConn.close();
  lastHostMessage = Date.now();

  clientConn = new ClientConnection({
    onOpen() {
      clientConn.send({ type: 'join', name: session.name, token: getPlayerToken() });
    },
    onMessage(msg) {
      lastHostMessage = Date.now();
      if (msg.type === 'state') {
        reconnectAttempts = 0;
        setConnectionBanner(false);
        saveSession({});
        renderView(msg.view);
      } else if (msg.type === 'chat' || msg.type === 'chat_history' || msg.type === 'chat_reset') {
        handleChatEvent(msg);
      } else if (msg.type === 'room_closed') {
        showToast('El anfitrión cerró la sala.');
        leaveRoom();
      } else if (msg.type === 'error') {
        showToast(msg.error);
        // Si me rechazaron al entrar (nombre repetido, sala llena...), vuelvo al inicio
        if (!currentView) leaveRoom();
      }
    },
    onClose() {
      scheduleReconnect();
    },
    onError(err) {
      if (err.type === 'peer-unavailable' && !currentView && reconnectAttempts >= 1) {
        showToast('No encontramos una sala con ese código.');
        leaveRoom();
        return;
      }
      scheduleReconnect();
    },
  });

  clientConn.join(session.code);
}

function scheduleReconnect() {
  if (mode !== 'client' || !session || reconnectTimer) return;
  reconnectAttempts++;

  // Nunca logramos entrar: probablemente el código está mal o la red lo bloquea
  if (!currentView && reconnectAttempts > 4) {
    showToast('No se pudo conectar con la sala. Revisa el código o prueben con datos móviles.');
    leaveRoom();
    return;
  }

  if (currentView) setConnectionBanner(true, 'Se perdió la conexión. Reconectando…');
  const delay = Math.min(1000 * reconnectAttempts, 5000);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectClient();
  }, delay);
}

function reconnectNow() {
  clearTimeout(reconnectTimer);
  reconnectTimer = null;
  if (currentView) setConnectionBanner(true, 'Reconectando…');
  connectClient();
}

function startClientHeartbeat() {
  clearInterval(clientTimer);
  clientTimer = setInterval(() => {
    if (mode !== 'client' || !clientConn) return;
    if (clientConn.isOpen()) clientConn.send({ type: 'ping' });
    const silent = Date.now() - lastHostMessage > HOST_SILENCE_MS;
    if (silent && document.visibilityState === 'visible') scheduleReconnect();
  }, HEARTBEAT_MS);
}

// ---------- Mandar un mensaje de chat (lo usa chat.js) ----------

// payload: { text } o { sticker }, con { replyTo } opcional
function sendChat(payload) {
  if (mode === 'host') {
    handleChat(myId, payload);
    return true;
  }
  if (clientConn && clientConn.isOpen()) {
    clientConn.send({ type: 'chat', ...payload });
    return true;
  }
  showToast('Sin conexión. Tu mensaje no se envió.');
  return false;
}

// ---------- Mandar acciones (lo usa ui.js) ----------

function sendAction(action) {
  if (mode === 'host') {
    processAction(myId, action);
  } else if (clientConn && clientConn.isOpen()) {
    clientConn.send(action);
  } else {
    showToast('Sin conexión. Espera a que se reconecte e inténtalo otra vez.');
    reconnectNow();
  }
}

// ============================================================
// Regresar a la pestaña / salir
// ============================================================

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;

  if (mode === 'host' && hostConn) hostConn.ensureOnline();

  if (mode === 'client' && session) {
    if (!clientConn || !clientConn.isOpen()) {
      reconnectNow();
      return;
    }
    // La conexión "parece" abierta: preguntamos y si no contesta en 3 s, reconectamos
    const before = lastHostMessage;
    clientConn.send({ type: 'ping' });
    setTimeout(() => {
      if (mode === 'client' && lastHostMessage === before) reconnectNow();
    }, 3000);
  }
});

function stopClient() {
  clearInterval(clientTimer);
  clearTimeout(reconnectTimer);
  reconnectTimer = null;
  if (clientConn) clientConn.close();
  clientConn = null;
}

function stopHost() {
  clearInterval(hostTimer);
  if (hostConn && hostConn.peer && !hostConn.peer.destroyed) hostConn.peer.destroy();
  hostConn = null;
  gameState = null;
}

// Salir de la sala a propósito (o cuando no se pudo entrar)
function leaveRoom() {
  // Avisamos antes de cortar para que nadie se quede esperando
  if (mode === 'client' && clientConn) clientConn.send({ type: 'leave' });
  if (mode === 'host' && hostConn) {
    for (const peerId of playerToPeer.values()) hostConn.sendTo(peerId, { type: 'room_closed' });
  }
  const oldClient = clientConn;
  const oldHost = hostConn;
  clientConn = null;
  hostConn = null;
  // Damos un momento para que salgan los mensajes y luego cerramos
  setTimeout(() => {
    if (oldClient) oldClient.close();
    if (oldHost && oldHost.peer && !oldHost.peer.destroyed) oldHost.peer.destroy();
  }, 400);

  stopClient();
  stopHost();
  clearSession();
  chatLog = [];
  handleChatEvent({ type: 'chat_reset' });
  mode = null;
  myId = null;
  setConnectionBanner(false);
  renderHome();
}

// Volver a la partida guardada (botón de la pantalla de inicio)
function resumeSession() {
  const saved = loadSession();
  if (!saved) {
    renderHome();
    return;
  }
  if (saved.role === 'host' && saved.state) {
    hostGame(saved.name, saved);
  } else {
    joinGame(saved.code, saved.name);
  }
}

// ---------- Arranque ----------
renderHome();
