// ============================================================
// network.js — Conexión entre navegadores con PeerJS.
//
// Modelo "anfitrión":
//   - El anfitrión crea un Peer con un id fijo (prefijo + código de 4 letras).
//   - Los demás se conectan a ese id.
//   - Jugadores -> anfitrión: acciones  ({ type: 'vote', approve: true }, etc.)
//   - Anfitrión -> jugadores: su vista ({ type: 'state', view }) o errores.
//   - Cada pocos segundos se mandan 'ping'/'pong' para notar cortes de conexión.
// ============================================================

// Cambia este prefijo por algo tuyo para no chocar con otras apps
// que usen el servidor público de PeerJS.
const PEER_PREFIX = 'avalon-amigos-';

// Servidores para que los celulares se encuentren y, si la red bloquea la
// conexión directa, para pasar los datos por un intermediario (TURN).
// Los primeros son los que PeerJS usa por defecto; TURN_PROPIO viene de config.js.
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  {
    urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'],
    username: 'peerjs',
    credential: 'peerjsp',
  },
  ...(typeof TURN_PROPIO !== 'undefined' ? TURN_PROPIO : []),
];
const PEER_OPTIONS = { config: { iceServers: ICE_SERVERS } };

function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin I ni O para no confundir
  let code = '';
  for (let i = 0; i < 4; i++) code += letters[Math.floor(Math.random() * letters.length)];
  return code;
}

class HostConnection {
  // handlers: { onReady(code), onMessage(peerId, msg), onPeerLeft(peerId), onRetrying(intento), onError(err) }
  constructor(handlers) {
    this.handlers = handlers;
    this.connections = new Map(); // peerId -> conexión
    this.peer = null;
    this.code = null;
    this.fixedCode = null;
    this.attempt = 0;
    this.ready = false;
  }

  // fixedCode: para recuperar una sala que ya existía (al recargar la página)
  start(fixedCode = null) {
    this.fixedCode = fixedCode;
    this.attempt = 0;
    this.open();
  }

  open() {
    this.code = this.fixedCode || generateRoomCode();
    this.peer = new Peer(PEER_PREFIX + this.code, PEER_OPTIONS);

    this.peer.on('open', () => {
      // 'open' se repite cada vez que reconectamos al servidor: solo la primera cuenta
      if (this.ready) return;
      this.ready = true;
      this.handlers.onReady(this.code);
    });

    this.peer.on('connection', (conn) => this.setupConnection(conn));

    // Si se cae la conexión con el servidor de PeerJS, reintenta
    // (las conexiones con los jugadores pueden seguir vivas).
    this.peer.on('disconnected', () => this.ensureOnline());

    this.peer.on('error', (err) => {
      if (err.type !== 'unavailable-id') {
        this.handlers.onError(err);
        return;
      }
      this.peer.destroy();
      if (!this.fixedCode) {
        this.open(); // ese código ya existe: probamos otro
        return;
      }
      // Recuperando la sala: el servidor todavía guarda el código viejo unos segundos
      this.attempt++;
      if (this.attempt > 20) {
        this.handlers.onError(err);
        return;
      }
      if (this.handlers.onRetrying) this.handlers.onRetrying(this.attempt);
      setTimeout(() => this.open(), 3000);
    });
  }

  // Vuelve a hablar con el servidor de PeerJS si se desconectó (p. ej. al regresar a la pestaña)
  ensureOnline() {
    if (this.peer && !this.peer.destroyed && this.peer.disconnected) this.peer.reconnect();
  }

  setupConnection(conn) {
    this.connections.set(conn.peer, conn);
    conn.on('data', (msg) => this.handlers.onMessage(conn.peer, msg));
    const gone = () => {
      if (this.connections.get(conn.peer) !== conn) return;
      this.connections.delete(conn.peer);
      this.handlers.onPeerLeft(conn.peer);
    };
    conn.on('close', gone);
    conn.on('error', gone);
  }

  sendTo(peerId, msg) {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) conn.send(msg);
  }

  // Cierra una conexión vieja (cuando el mismo jugador ya entró con una nueva)
  closePeer(peerId) {
    const conn = this.connections.get(peerId);
    if (!conn) return;
    this.connections.delete(peerId);
    conn.close();
  }
}

class ClientConnection {
  // handlers: { onOpen(), onMessage(msg), onClose(), onError(err) }
  constructor(handlers) {
    this.handlers = handlers;
    this.peer = null;
    this.conn = null;
  }

  join(code) {
    this.peer = new Peer(PEER_OPTIONS); // id aleatorio para esta conexión

    this.peer.on('open', () => {
      this.conn = this.peer.connect(PEER_PREFIX + code, { reliable: true });
      this.conn.on('open', () => this.handlers.onOpen());
      this.conn.on('data', (msg) => this.handlers.onMessage(msg));
      this.conn.on('close', () => this.handlers.onClose());
      this.conn.on('error', () => this.handlers.onClose());
    });

    this.peer.on('error', (err) => this.handlers.onError(err));
  }

  isOpen() {
    return !!(this.conn && this.conn.open);
  }

  send(msg) {
    if (this.isOpen()) this.conn.send(msg);
  }

  close() {
    // Cierre intencional: que ya no avise de nada
    this.handlers = { onOpen() {}, onMessage() {}, onClose() {}, onError() {} };
    if (this.peer && !this.peer.destroyed) this.peer.destroy();
  }
}
