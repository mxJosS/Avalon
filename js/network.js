// ============================================================
// network.js — Conexión entre navegadores con PeerJS.
//
// Modelo "anfitrión":
//   - El anfitrión crea un Peer con un id fijo (prefijo + código de 4 letras).
//   - Los demás se conectan a ese id.
//   - Jugadores -> anfitrión: acciones  ({ type: 'vote', approve: true }, etc.)
//   - Anfitrión -> jugadores: su vista ({ type: 'state', view }) o errores.
// ============================================================

// Cambia este prefijo por algo tuyo para no chocar con otras apps
// que usen el servidor público de PeerJS.
const PEER_PREFIX = 'avalon-amigos-';

function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O para no confundir
  let code = '';
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

class HostConnection {
  // handlers: { onReady(code, peerId), onMessage(fromId, msg), onPlayerLeft(id), onError(err) }
  constructor(handlers) {
    this.handlers = handlers;
    this.connections = new Map(); // peerId -> conexión
    this.peer = null;
    this.code = null;
  }

  start() {
    this.code = generateRoomCode();
    this.peer = new Peer(PEER_PREFIX + this.code);

    this.peer.on('open', (id) => this.handlers.onReady(this.code, id));
    this.peer.on('connection', (conn) => this.setupConnection(conn));

    // Si se cae la conexión con el servidor de PeerJS, reintenta
    // (las conexiones con los jugadores siguen vivas).
    this.peer.on('disconnected', () => {
      if (!this.peer.destroyed) this.peer.reconnect();
    });

    this.peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // Ese código ya existe: generamos otro
        this.peer.destroy();
        this.start();
      } else {
        this.handlers.onError(err);
      }
    });
  }

  setupConnection(conn) {
    this.connections.set(conn.peer, conn);
    conn.on('data', (msg) => this.handlers.onMessage(conn.peer, msg));
    conn.on('close', () => {
      this.connections.delete(conn.peer);
      this.handlers.onPlayerLeft(conn.peer);
    });
  }

  sendTo(peerId, msg) {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) conn.send(msg);
  }
}

class ClientConnection {
  // handlers: { onOpen(myPeerId), onMessage(msg), onClose(), onError(err) }
  constructor(handlers) {
    this.handlers = handlers;
    this.peer = null;
    this.conn = null;
  }

  join(code) {
    this.peer = new Peer(); // id aleatorio para el jugador

    this.peer.on('open', (myId) => {
      this.conn = this.peer.connect(PEER_PREFIX + code, { reliable: true });
      this.conn.on('open', () => this.handlers.onOpen(myId));
      this.conn.on('data', (msg) => this.handlers.onMessage(msg));
      this.conn.on('close', () => this.handlers.onClose());
    });

    this.peer.on('error', (err) => this.handlers.onError(err));
  }

  send(msg) {
    if (this.conn && this.conn.open) this.conn.send(msg);
  }

  close() {
    this.handlers.onClose = () => {}; // cierre intencional: no avisar
    if (this.peer) this.peer.destroy();
  }
}