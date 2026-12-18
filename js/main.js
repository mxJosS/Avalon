// ============================================================
// main.js — Une la lógica (game.js), la red (network.js) y la UI (ui.js).
// ============================================================

let mode = null;       // 'host' | 'client'
let myId = null;       // mi id de PeerJS
let roomCode = null;
let gameState = null;  // ¡SOLO existe en el navegador del anfitrión!
let hostConn = null;
let clientConn = null;

// ---------- Anfitrión ----------

function hostGame(name) {
  mode = 'host';
  renderHome('Creando sala...');

  hostConn = new HostConnection({
    onReady(code, peerId) {
      roomCode = code;
      myId = peerId;
      gameState = createGame(myId);
      addPlayer(gameState, myId, name);
      broadcastState();
    },
    onMessage(fromId, msg) {
      processAction(fromId, msg);
    },
    onPlayerLeft(id) {
      if (!gameState) return;
      removePlayer(gameState, id);
      broadcastState();
    },
    onError(err) {
      showToast('Error de conexión: ' + err.type);
    },
  });

  hostConn.start();

  // Aviso si el anfitrión intenta cerrar la pestaña (se acabaría la partida)
  window.addEventListener('beforeunload', (e) => {
    if (gameState && gameState.players.length > 1) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

// Toda acción (mía o de otro jugador) pasa por aquí
function processAction(fromId, action) {
  if (!gameState || !action || typeof action !== 'object') return;

  const result = action.type === 'join'
    ? addPlayer(gameState, fromId, action.name)
    : handleAction(gameState, fromId, action);

  if (!result.ok) {
    sendError(fromId, result.error);
    return;
  }
  broadcastState();
}

// Manda a cada jugador SU vista personalizada
function broadcastState() {
  for (const player of gameState.players) {
    const view = getPlayerView(gameState, player.id);
    view.roomCode = roomCode;
    if (player.id === myId) {
      renderView(view); // el anfitrión se dibuja a sí mismo directo
    } else {
      hostConn.sendTo(player.id, { type: 'state', view });
    }
  }
}

function sendError(toId, error) {
  if (toId === myId) showToast(error);
  else hostConn.sendTo(toId, { type: 'error', error });
}

// ---------- Jugador ----------

function joinGame(code, name) {
  mode = 'client';
  renderHome(`Conectando a la sala ${code}...`);

  clientConn = new ClientConnection({
    onOpen(peerId) {
      myId = peerId;
      clientConn.send({ type: 'join', name });
    },
    onMessage(msg) {
      if (msg.type === 'state') {
        renderView(msg.view);
      } else if (msg.type === 'error') {
        showToast(msg.error);
        // Si me rechazaron al entrar (nombre repetido, sala llena...), vuelvo al inicio
        if (!currentView) {
          clientConn.close();
          renderHome();
        }
      }
    },
    onClose() {
      showToast('Se perdió la conexión con el anfitrión.');
      renderHome();
    },
    onError(err) {
      if (err.type === 'peer-unavailable') {
        showToast('No existe una sala con ese código.');
        clientConn.close();
        renderHome();
      } else {
        showToast('Error de conexión: ' + err.type);
      }
    },
  });

  clientConn.join(code);
}

// ---------- Mandar acciones (lo usa ui.js) ----------

function sendAction(action) {
  if (mode === 'host') processAction(myId, action);
  else if (clientConn) clientConn.send(action);
}

// ---------- Arranque ----------
renderHome();
