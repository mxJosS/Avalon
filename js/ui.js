// ============================================================
// ui.js — Dibuja las pantallas y escucha los botones.
// No sabe nada de la red: solo recibe una "vista" (renderView)
// y manda acciones con sendAction() (definida en main.js).
//
// Las imágenes viven en /assets. Si una imagen no existe todavía,
// se quita sola (onerror) y queda el diseño de respaldo con CSS.
// ============================================================

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

let currentView = null;        // última vista recibida
let selectedTeam = new Set();  // equipo que el líder va eligiendo
let roleVisible = false;       // carta de rol oculta por defecto

// Animaciones: solo se disparan cuando algo CAMBIA (no en cada redibujo)
let anim = emptyAnim();
let voteFlash = null;          // votos que se muestran unos segundos sobre los asientos
let voteFlashTimer = null;
let roleJustOpened = false;

// ---------- Utilidades ----------

// Siempre escapa los nombres antes de meterlos en innerHTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function nameOf(view, id) {
  const p = view.players.find((pl) => pl.id === id);
  return p ? escapeHtml(p.name) : '???';
}

// "Ana López" -> "AL", "Beto" -> "BE"
function initials(name) {
  const parts = String(name).trim().split(/\s+/);
  const text = parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2);
  return escapeHtml(text.toUpperCase());
}

// Imagen opcional: si el archivo no existe, desaparece y queda el respaldo
function optionalImg(src, alt = '', className = '') {
  return `<img class="${className}" src="${src}" alt="${escapeHtml(alt)}" decoding="async" onerror="this.remove()">`;
}

// Retrato grande (carta de rol) y miniatura cuadrada de la cara (mesa, lobby, final)
function roleImage(roleId) {
  return `assets/roles/${roleId.toLowerCase()}.webp`;
}

function roleThumbImage(roleId) {
  return `assets/roles/thumbs/${roleId.toLowerCase()}.webp`;
}

// Descarga todas las imágenes del juego en segundo plano (una sola vez),
// para que la carta de rol y los sellos aparezcan al instante después.
let imagesPreloaded = false;
function preloadGameImages() {
  if (imagesPreloaded) return;
  imagesPreloaded = true;
  const files = ['assets/card-back.webp', 'assets/table.webp', 'assets/bg-game.webp',
    'assets/seal-success.webp', 'assets/seal-fail.webp'];
  for (const id of Object.keys(roles)) files.push(roleImage(id), roleThumbImage(id));
  const load = () => files.forEach((src) => { const img = new Image(); img.decoding = 'async'; img.src = src; });
  // Esperamos a que el navegador esté libre para no frenar la pantalla actual
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2000 });
  else setTimeout(load, 300);
}

// Retrato pequeño y redondo de un personaje (con inicial de respaldo)
function roleThumb(roleId, size = 'md') {
  const role = roles[roleId];
  return `<span class="thumb thumb-${size} team-${role.team}" aria-hidden="true">
    <span class="thumb-letter">${role.name[0]}</span>
    ${optionalImg(roleThumbImage(roleId))}
  </span>`;
}

function isHostView(view) {
  return view.myId === view.hostId;
}

// Barra de arriba que dice "Reconectando…"
const connBanner = document.getElementById('conn-banner');

function setConnectionBanner(show, text = 'Reconectando…') {
  connBanner.hidden = !show;
  document.getElementById('conn-text').textContent = text;
}

connBanner.addEventListener('click', (e) => {
  if (e.target.closest('[data-conn="leave"]') && confirm('¿Salir de la sala? Podrás volver a entrar con el código.')) {
    leaveRoom();
  }
});

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.add('hidden'), 3200);
}

function loadSavedName() {
  try { return localStorage.getItem('avalon-name') || ''; } catch { return ''; }
}

function saveName(name) {
  try { localStorage.setItem('avalon-name', name); } catch { /* no pasa nada */ }
}

// ---------- Pantalla de inicio ----------

// Si alguien entró con el link del QR (…/index.html?sala=ABCD), traemos ese código
function invitedRoomCode() {
  const code = new URLSearchParams(location.search).get('sala') || '';
  return /^[A-Z]{4}$/i.test(code) ? code.toUpperCase() : '';
}

function renderHome(status = '') {
  currentView = null;
  document.body.dataset.screen = 'home';
  closeQrDialog();
  hideQuestReveal();
  anim = emptyAnim();
  voteFlash = null;

  const invited = invitedRoomCode();
  if (!status && invited) status = `Te invitaron a la sala ${invited}. Escribe tu nombre y toca Unirme.`;

  // ¿Hay una partida guardada? (se cerró la pestaña o se recargó la página)
  const saved = status ? null : loadSession(); // loadSession viene de main.js
  const resumeBlock = saved && (!invited || invited === saved.code)
    ? `<div class="resume">
         <p>Tienes una partida en la sala <strong>${escapeHtml(saved.code)}</strong>${saved.role === 'host' ? ' (eres el anfitrión)' : ''}.</p>
         <button class="btn primary" data-action="resume-session">Volver a la partida</button>
         <button class="link-btn" data-action="forget-session">Empezar de cero</button>
       </div>`
    : '';

  app.innerHTML = `
    <section class="home">
      <header class="home-brand">
        ${optionalImg('assets/logo.webp', '', 'logo')}
        <h1>Avalon</h1>
        <p class="tagline">Leales y traidores alrededor de la mesa redonda.</p>
      </header>

      <div class="home-form">
        ${resumeBlock}
        <label for="name-input">Tu nombre</label>
        <input id="name-input" maxlength="20" placeholder="Como te conocen tus amigos" autocomplete="nickname"
               value="${escapeHtml(loadSavedName())}">
        <button class="btn primary" data-action="create-room">Crear sala</button>

        <p class="or">o entra a la sala de un amigo</p>

        <label for="code-input">Código de sala</label>
        <div class="join-row">
          <input id="code-input" class="code-input" maxlength="4" placeholder="ABCD"
                 autocapitalize="characters" autocomplete="off" value="${escapeHtml(invited)}">
          <button class="btn ghost" data-action="join-room">Unirme</button>
        </div>

        <p class="status" role="status">${escapeHtml(status)}</p>
      </div>
    </section>`;
}

// ---------- Pantalla de juego ----------

function emptyAnim() {
  return { newSeats: new Set(), leaderMoved: false, phaseChanged: false, questReveal: null, gameOver: false };
}

// Compara la vista anterior con la nueva para saber qué animar
function detectChanges(prev, view) {
  const a = emptyAnim();
  if (!prev || prev === view || prev.roomCode !== view.roomCode) return a;

  const before = new Set(prev.players.map((p) => p.id));
  for (const p of view.players) if (!before.has(p.id)) a.newSeats.add(p.id);

  a.phaseChanged = prev.phase !== view.phase;
  a.leaderMoved = view.phase !== 'lobby' && view.phase !== 'game_over' && prev.leaderId !== view.leaderId;
  a.gameOver = prev.phase !== 'game_over' && view.phase === 'game_over';

  const q = view.lastQuest;
  if (q && (!prev.lastQuest || prev.lastQuest.questNumber !== q.questNumber)) a.questReveal = q;

  if (view.lastVote && JSON.stringify(view.lastVote) !== JSON.stringify(prev.lastVote)) {
    voteFlash = { votes: view.lastVote.votes, fresh: true };
    clearTimeout(voteFlashTimer);
    voteFlashTimer = setTimeout(() => {
      voteFlash = null;
      if (currentView) renderView(currentView);
    }, 4500);
  }
  return a;
}

function renderView(view) {
  anim = detectChanges(currentView, view);
  currentView = view;
  document.body.dataset.screen = 'game';
  if (anim.questReveal) showQuestReveal(anim.questReveal);

  // Solo conservamos la selección mientras yo sea el líder eligiendo
  if (view.phase !== 'team_building' || view.leaderId !== view.myId) selectedTeam.clear();

  preloadGameImages(); // ya estamos en una sala: bajamos las imágenes mientras esperan

  if (view.phase === 'lobby') {
    roleVisible = false;
    app.innerHTML = renderTopbar(view) + renderLobby(view);
  } else {
    closeQrDialog(); // ya empezó la partida
    app.innerHTML =
      renderTopbar(view) +
      renderRoleCard(view) +
      renderTable(view, renderTableCenter(view)) +
      `<section class="panel ${anim.phaseChanged ? 'panel-enter' : ''}">${renderPhase(view)}</section>` +
      renderLastResults(view);
  }

  // Lo "nuevo" ya se animó una vez; en el siguiente redibujo no se repite
  if (voteFlash) voteFlash.fresh = false;
  roleJustOpened = false;
}

// Barra de arriba: código de sala, Terminar (anfitrión) y Salir
function renderTopbar(view) {
  const inGame = view.phase !== 'lobby' && view.phase !== 'game_over';
  const endButton = isHostView(view) && inGame
    ? '<button class="chip-btn" data-action="end-game">Terminar partida</button>'
    : '';
  return `
    <header class="topbar">
      <span class="topbar-room">Sala <strong>${escapeHtml(view.roomCode || '')}</strong></span>
      <div class="topbar-actions">
        ${endButton}
        <button class="chip-btn" data-action="leave-room">Salir</button>
      </div>
    </header>`;
}

// ---------- La mesa redonda ----------

// ¿Los asientos se pueden tocar ahora? (líder eligiendo o asesino apuntando)
function seatMode(view) {
  if (view.phase === 'team_building' && view.leaderId === view.myId) return 'pick-team';
  if (view.phase === 'assassination' && view.me && view.me.role === 'ASSASSIN') return 'assassinate';
  return null;
}

function renderTable(view, centerHtml) {
  const n = view.players.length;
  const mode = seatMode(view);
  const revealed = view.revealedRoles || [];

  const seats = view.players.map((p, i) => {
    // Repartimos a los jugadores en círculo, empezando arriba y en sentido horario
    const angle = (-90 + (360 / Math.max(n, 1)) * i) * (Math.PI / 180);
    const x = 50 + 41 * Math.cos(angle);
    const y = 50 + 41 * Math.sin(angle);

    const inTeam = mode === 'pick-team' ? selectedTeam.has(p.id) : view.proposedTeam.includes(p.id);
    const done =
      (view.phase === 'team_vote' && view.votedIds.includes(p.id)) ||
      (view.phase === 'quest' && view.playedIds.includes(p.id));
    const reveal = revealed.find((r) => r.id === p.id);

    const classes = ['seat'];
    if (y < 50) classes.push('upper'); // en la mitad de arriba el nombre va arriba (por fuera de la mesa)
    if (p.id === view.leaderId) classes.push('is-leader');
    if (p.id === view.myId) classes.push('is-me');
    if (!p.connected) classes.push('is-offline');
    if (inTeam) classes.push('in-team');
    if (done) classes.push('is-done');
    if (reveal) classes.push(`team-${reveal.team}`);
    if (view.phase === 'game_over' && p.id === view.assassinTargetId) classes.push('is-target');
    if (anim.newSeats.has(p.id)) classes.push('seat-enter');
    if (anim.leaderMoved && p.id === view.leaderId) classes.push('leader-new');
    if (anim.gameOver && reveal) classes.push('reveal-flip');

    let action = '';
    if (mode === 'pick-team') action = `data-action="toggle-member" aria-pressed="${inTeam}"`;
    if (mode === 'assassinate' && p.id !== view.myId) action = 'data-action="assassinate"';
    const tag = action ? 'button' : 'div';

    const label = `${escapeHtml(p.name)}${p.id === view.myId ? ' (tú)' : ''}`;

    return `
      <${tag} class="${classes.join(' ')}" style="--x:${x.toFixed(2)}%; --y:${y.toFixed(2)}%; --i:${i}"
              data-id="${escapeHtml(p.id)}" data-name="${escapeHtml(p.name)}" ${action}
              aria-label="${label}${p.id === view.leaderId ? ', líder' : ''}">
        <span class="token">
          ${p.id === view.leaderId ? '<span class="crown" aria-hidden="true">♛</span>' : ''}
          ${reveal ? roleThumb(reveal.role, 'seat') : initials(p.name)}
          ${voteChip(p.id)}
        </span>
        <span class="seat-name">${escapeHtml(p.name)}</span>
      </${tag}>`;
  }).join('');

  return `
    <section class="round-table" aria-label="Mesa redonda">
      <div class="table-top">${centerHtml}</div>
      ${seats}
    </section>`;
}

// ✓ o ✗ sobre el asiento justo después de una votación
function voteChip(playerId) {
  if (!voteFlash || !(playerId in voteFlash.votes)) return '';
  const yes = voteFlash.votes[playerId];
  return `<span class="vote-chip ${yes ? 'yes' : 'no'} ${voteFlash.fresh ? 'pop' : ''}" aria-label="${yes ? 'aprobó' : 'rechazó'}">${yes ? '✓' : '✗'}</span>`;
}

function renderTableCenter(view) {
  const seals = view.questSizes.map((size, i) => {
    const result = view.questResults[i];
    const twoFails = view.failsRequired[i] === 2;
    let cls = 'seal';
    let inner = size;
    if (result) {
      cls += result.success ? ' success' : ' fail';
      if (anim.questReveal && anim.questReveal.questNumber === i + 1) cls += ' stamp';
      inner = `${result.success ? '✓' : '✗'}${optionalImg(result.success ? 'assets/seal-success.webp' : 'assets/seal-fail.webp')}`;
    } else if (i === view.questIndex) {
      cls += ' current';
    }
    const title = `Misión ${i + 1}: equipo de ${size}${twoFails ? ', necesita 2 fracasos' : ''}`;
    const delay = anim.questReveal ? `style="--stamp-delay:${questRevealSeconds(anim.questReveal)}s"` : '';
    return `<span class="${cls}" ${delay} title="${title}">${inner}${twoFails && !result ? '<i class="two">2✗</i>' : ''}</span>`;
  }).join('');

  const pips = Array.from({ length: max_rejections }, (_, i) =>
    `<span class="pip ${i < view.rejections ? 'on' : ''}"></span>`).join('');

  const caption = view.phase === 'game_over' ? 'Fin de la partida' : `Misión ${view.questIndex + 1}`;

  return `
    <p class="table-caption">${caption}</p>
    <div class="quests">${seals}</div>
    <div class="rejections" title="5 equipos rechazados seguidos y ganan los malos">Rechazos ${pips}</div>`;
}

// ---------- Lobby ----------

function renderLobby(view) {
  const isHost = view.myId === view.hostId;
  const n = view.players.length;
  const enoughPlayers = n >= minimo_jugadores && n <= maximo_jugadores;
  const check = checkCharacters(view.options, n);
  const canStart = enoughPlayers && check.ok;
  const host = view.players.find((p) => p.id === view.hostId);

  const center = `
    <p class="table-caption">Código de sala</p>
    <p class="room-code">${escapeHtml(view.roomCode || '····')}</p>
    <p class="table-caption small">${n} de ${maximo_jugadores} lugares</p>`;

  let startLabel = 'Empezar partida';
  if (!enoughPlayers) startLabel = `Faltan ${minimo_jugadores - n} jugador(es)`;
  else if (!check.ok) startLabel = 'Ajusta los personajes';

  const inviteButton = '<button class="btn ghost" data-action="show-qr">Invitar con QR</button>';

  const panel = isHost
    ? `<p>Comparte el código o el QR con tus amigos. Cuando estén todos en la mesa, empieza.</p>
       ${inviteButton}
       <button class="btn primary" data-action="start-game" ${canStart ? '' : 'disabled'}>${startLabel}</button>`
    : `<p>Ya estás en la mesa. ${host ? escapeHtml(host.name) : 'El anfitrión'} empezará la partida cuando estén todos.</p>
       ${inviteButton}`;

  return `
    ${renderTable(view, center)}
    <section class="panel">${panel}</section>
    ${renderCharacterPicker(view, isHost, check)}`;
}

// Revisa si los personajes elegidos caben con este número de jugadores
function checkCharacters(options, n) {
  const { good, evil } = chosenCharacters(options); // viene de game.js
  const evilSlots = cantidad_malos[n];
  if (!evilSlots) return { ok: true, good, evil, goodSlots: null, evilSlots: null };

  const goodSlots = n - evilSlots;
  let warning = '';
  if (good.length > goodSlots) warning = `Hay ${goodSlots} lugares buenos y elegiste ${good.length} personajes buenos. Quita alguno.`;
  else if (evil.length > evilSlots) warning = `Hay ${evilSlots} lugares malos y elegiste ${evil.length} personajes malos. Quita alguno.`;

  return { ok: !warning, warning, good, evil, goodSlots, evilSlots };
}

// Lista de personajes con interruptores. El anfitrión los cambia; los demás solo los ven.
function renderCharacterPicker(view, isHost, check) {
  const items = personajes_opcionales.map((id) => {
    const role = roles[id];
    const label = id === 'MERLIN' ? 'Merlín y el Asesino' : role.name;
    const desc = id === 'MERLIN'
      ? 'Van juntos. Sin ellos, los buenos ganan directo con 3 misiones.'
      : role.description;
    return `
      <label class="character team-${role.team}">
        ${roleThumb(id)}
        <span class="character-text">
          <strong>${label}</strong>
          <small>${desc}</small>
        </span>
        <input type="checkbox" class="switch" data-option="${id}"
               ${view.options[id] ? 'checked' : ''} ${isHost ? '' : 'disabled'}>
      </label>`;
  }).join('');

  let summary = '';
  if (check.goodSlots !== null) {
    summary = `
      <p class="slots">
        <span class="good-text">Buenos ${check.good.length} de ${check.goodSlots}</span>
        <span class="evil-text">Malos ${check.evil.length} de ${check.evilSlots}</span>
      </p>`;
  }
  summary += '<p class="hint">Los lugares que sobren se llenan con Leales servidores y Esbirros.</p>';
  if (view.options.MORGANA && !view.options.PERCIVAL) {
    summary += '<p class="hint">Morgana sin Percival no tiene a quién engañar.</p>';
  }
  if (!check.ok) summary += `<p class="warning">${check.warning}</p>`;

  return `
    <section class="picker">
      <h2>Personajes</h2>
      ${isHost ? '' : '<p class="hint">Solo el anfitrión puede cambiarlos.</p>'}
      ${items}
      ${summary}
    </section>`;
}

// ---------- Carta de rol ----------

function renderRoleCard(view) {
  if (!view.me || view.phase === 'game_over') return ''; // al final ya se revelan todos
  const { me } = view;

  if (!roleVisible) {
    return `
      <button class="role-sealed" data-action="toggle-role">
        <span class="card-back" aria-hidden="true">${optionalImg('assets/card-back.webp')}</span>
        <span>
          <strong>Ver mi rol</strong>
          <small>Ábrelo cuando nadie esté mirando tu pantalla.</small>
        </span>
      </button>`;
  }

  const knowledge = me.knowledge && me.knowledge.ids.length
    ? `<div class="knowledge">
         <p>${me.knowledge.label}</p>
         <ul>${me.knowledge.ids.map((id) => `<li>${nameOf(view, id)}</li>`).join('')}</ul>
       </div>`
    : '';

  return `
    <section class="role-card team-${me.team} ${roleJustOpened ? 'flip-in' : ''}">
      <div class="role-art">
        <span class="role-letter" aria-hidden="true">${me.roleName[0]}</span>
        ${optionalImg(roleImage(me.role), me.roleName)}
      </div>
      <div class="role-body">
        <p class="role-team">${me.team === 'good' ? 'Leal a Arturo' : 'Siervo de Mordred'}</p>
        <h2>${me.roleName}</h2>
        <p>${me.description}</p>
        ${knowledge}
        <button class="btn ink small" data-action="toggle-role">Ocultar mi rol</button>
      </div>
    </section>`;
}

// ---------- Panel de la fase actual ----------

function renderPhase(view) {
  switch (view.phase) {
    case 'team_building': return renderTeamBuilding(view);
    case 'team_vote': return renderTeamVote(view);
    case 'quest': return renderQuest(view);
    case 'assassination': return renderAssassination(view);
    case 'game_over': return renderGameOver(view);
    default: return '';
  }
}

function teamNames(view) {
  return view.proposedTeam.map((id) => nameOf(view, id)).join(', ');
}

function renderTeamBuilding(view) {
  const size = view.questSizes[view.questIndex];
  const twoFails = view.failsRequired[view.questIndex] === 2
    ? '<p class="hint">Esta misión necesita 2 cartas de fracaso para fallar.</p>'
    : '';

  if (view.leaderId !== view.myId) {
    const leader = view.players.find((p) => p.id === view.leaderId);
    if (leader && !leader.connected) {
      return `
        <h2>${nameOf(view, view.leaderId)} se desconectó</h2>
        <p>Le toca armar el equipo. Esperemos a que regrese a la pestaña.</p>
        ${isHostView(view)
          ? '<button class="btn ghost" data-action="skip-leader">Pasar el turno al siguiente</button>'
          : '<p class="hint">Si no vuelve, el anfitrión puede pasar el turno.</p>'}`;
    }
    return `
      <h2>${nameOf(view, view.leaderId)} arma el equipo</h2>
      <p>Está eligiendo a ${size} jugadores para la misión ${view.questIndex + 1}. Opina en voz alta.</p>
      ${twoFails}`;
  }

  return `
    <h2>Te toca ser el líder</h2>
    <p>Toca en la mesa a los ${size} jugadores que irán a la misión ${view.questIndex + 1}. Puedes incluirte.</p>
    ${twoFails}
    <button class="btn primary" data-action="propose-team" ${selectedTeam.size === size ? '' : 'disabled'}>
      Proponer equipo (${selectedTeam.size} de ${size})
    </button>`;
}

function renderTeamVote(view) {
  const voted = view.votedIds.includes(view.myId);
  const pending = view.players.filter((p) => !view.votedIds.includes(p.id));
  const offline = pending.filter((p) => !p.connected);

  const actions = voted
    ? `<p class="hint">Ya votaste. Faltan ${pending.length}.</p>`
    : `<div class="row">
         <button class="btn approve" data-action="vote" data-value="yes">Aprobar</button>
         <button class="btn reject" data-action="vote" data-value="no">Rechazar</button>
       </div>`;

  let offlineNote = '';
  if (offline.length) {
    const names = offline.map((p) => escapeHtml(p.name)).join(', ');
    const onlyOfflineLeft = pending.every((p) => !p.connected);
    offlineNote = `<p class="hint">Sin conexión: ${names}.</p>`;
    if (onlyOfflineLeft && view.votedIds.length && isHostView(view)) {
      offlineNote += '<button class="btn ghost" data-action="close-vote">Cerrar la votación con los votos que hay</button>';
    }
  }

  return `
    <h2>¿Va este equipo?</h2>
    <p>${nameOf(view, view.leaderId)} propone a <strong>${teamNames(view)}</strong>.</p>
    <p class="hint">Se decide en cuanto ${view.votesNeeded} de ${view.players.length} voten igual.</p>
    ${actions}
    ${offlineNote}`;
}

function renderQuest(view) {
  const inTeam = view.proposedTeam.includes(view.myId);
  const played = view.playedIds.includes(view.myId);
  const left = view.proposedTeam.length - view.playedIds.length;

  const offline = view.players.filter((p) =>
    view.proposedTeam.includes(p.id) && !view.playedIds.includes(p.id) && !p.connected);
  const offlineNote = offline.length
    ? `<p class="hint">Esperando a ${offline.map((p) => escapeHtml(p.name)).join(', ')}, que se desconectó. Avísenle que regrese a la pestaña.</p>`
    : '';

  if (!inTeam) {
    return `
      <h2>El equipo está en la misión</h2>
      <p><strong>${teamNames(view)}</strong> eligen su carta en secreto. Faltan ${left}.</p>
      ${offlineNote}`;
  }
  if (played) {
    return `<h2>Carta entregada</h2><p class="hint">Esperando al resto del equipo. Faltan ${left}.</p>${offlineNote}`;
  }

  // Se muestran los dos botones a todos para que nadie se delate
  // por la pantalla. Si un leal toca Fracaso, el anfitrión lo rechaza.
  return `
    <h2>Elige tu carta en secreto</h2>
    <p>Los leales a Arturo solo pueden jugar Éxito.</p>
    <div class="row">
      <button class="btn approve" data-action="quest-card" data-value="success">Éxito</button>
      <button class="btn reject" data-action="quest-card" data-value="fail">Fracaso</button>
    </div>`;
}

function renderAssassination(view) {
  if (!view.me || view.me.role !== 'ASSASSIN') {
    return `
      <h2>Los buenos ganaron 3 misiones</h2>
      <p>El Asesino tiene una última oportunidad. Si adivina quién es Merlín, ganan los malos.</p>`;
  }
  return `
    <h2>¿Quién es Merlín?</h2>
    <p>Habla con tus compañeros malvados y toca en la mesa a quien quieras asesinar.</p>`;
}

function renderGameOver(view) {
  const isHost = view.myId === view.hostId;
  const list = view.revealedRoles.map((r) => `
    <li class="team-${r.team}">
      ${roleThumb(r.role, 'sm')}
      <span><strong>${nameOf(view, r.id)}</strong> ${r.roleName}${r.id === view.assassinTargetId ? ' (asesinado)' : ''}</span>
    </li>`).join('');

  let title = 'Partida terminada';
  if (view.winner === 'good') title = 'Ganan los leales a Arturo';
  if (view.winner === 'evil') title = 'Ganan los siervos de Mordred';
  const rise = anim.gameOver ? 'rise' : '';
  const delay = anim.gameOver && anim.questReveal ? `style="--rise-delay:${questRevealSeconds(anim.questReveal) + 0.8}s"` : '';

  return `
    <div class="verdict team-${view.winner || 'none'} ${rise}" ${delay}>
      <h2>${title}</h2>
      <p>${escapeHtml(view.winReason)}</p>
    </div>
    <ul class="reveal-list">${list}</ul>
    ${isHost
      ? '<button class="btn primary" data-action="back-to-lobby">Jugar otra vez</button>'
      : '<p class="hint">El anfitrión puede empezar otra partida.</p>'}`;
}

// ---------- Bitácora (último voto y última misión) ----------

function renderLastResults(view) {
  if (view.phase === 'game_over') return '';
  let html = '';

  if (view.lastVote) {
    const yes = Object.keys(view.lastVote.votes).filter((id) => view.lastVote.votes[id]).map((id) => nameOf(view, id));
    const no = Object.keys(view.lastVote.votes).filter((id) => !view.lastVote.votes[id]).map((id) => nameOf(view, id));
    const missing = view.players.filter((p) => !(p.id in view.lastVote.votes)).map((p) => escapeHtml(p.name));
    html += `
      <p><strong>Última votación: ${view.lastVote.approved ? 'aprobada' : 'rechazada'}.</strong><br>
        A favor: ${yes.join(', ') || 'nadie'}. En contra: ${no.join(', ') || 'nadie'}.
        ${missing.length ? `No alcanzaron a votar: ${missing.join(', ')}.` : ''}</p>`;
  }
  if (view.lastQuest) {
    html += `
      <p><strong>Misión ${view.lastQuest.questNumber}: ${view.lastQuest.success ? 'éxito' : 'fracaso'}.</strong>
        ${view.lastQuest.fails === 0 ? 'Nadie jugó fracaso.' : `Hubo ${view.lastQuest.fails} carta(s) de fracaso.`}</p>`;
  }

  return html ? `<section class="log"><h3>Lo último que pasó</h3>${html}</section>` : '';
}

// ---------- Revelación de cartas al terminar una misión ----------

const revealEl = document.getElementById('reveal');
let revealTimer = null;

// Segundos hasta que se ve el resultado (después de voltear todas las cartas)
function questRevealSeconds(q) {
  return 0.7 + q.teamSize * 0.55 + 0.3;
}

function showQuestReveal(q) {
  // Las cartas salen revueltas, como en el juego de mesa: nadie sabe quién jugó cuál
  const cards = shuffle([
    ...Array(q.fails).fill(false),
    ...Array(Math.max(q.teamSize - q.fails, 0)).fill(true),
  ]);

  const cardsHtml = cards.map((ok, i) => `
    <div class="qcard" style="--i:${i}">
      <div class="qcard-inner">
        <div class="qcard-face qcard-back">${optionalImg('assets/card-back.webp')}</div>
        <div class="qcard-face qcard-front ${ok ? 'success' : 'fail'}">
          ${optionalImg(ok ? 'assets/seal-success.webp' : 'assets/seal-fail.webp')}
          <span>${ok ? 'Éxito' : 'Fracaso'}</span>
        </div>
      </div>
    </div>`).join('');

  const seconds = questRevealSeconds(q);
  revealEl.innerHTML = `
    <div class="reveal-box" style="--result-delay:${seconds}s" role="dialog" aria-label="Resultado de la misión ${q.questNumber}">
      <p class="reveal-kicker">Misión ${q.questNumber}</p>
      <div class="qcards">${cardsHtml}</div>
      <div class="reveal-result ${q.success ? 'success' : 'fail'}">
        <h2>${q.success ? 'Misión cumplida' : 'La misión fracasó'}</h2>
        <p>${q.fails === 0 ? 'Nadie jugó fracaso.' : `Hubo ${q.fails} carta(s) de fracaso.`}</p>
        <button class="btn ghost small" data-reveal="close">Continuar</button>
      </div>
    </div>`;
  revealEl.hidden = false;

  clearTimeout(revealTimer);
  revealTimer = setTimeout(hideQuestReveal, (seconds + 3) * 1000);
}

function hideQuestReveal() {
  clearTimeout(revealTimer);
  revealEl.hidden = true;
  revealEl.innerHTML = '';
}

revealEl.addEventListener('click', (e) => {
  if (e.target === revealEl || e.target.closest('[data-reveal="close"]')) hideQuestReveal();
});

// ---------- QR para invitar ----------

const qrDialog = document.getElementById('qr-dialog');
let qrLink = '';

// Link que abre el juego con el código ya escrito: …/index.html?sala=ABCD
function inviteLink(code) {
  return `${location.origin}${location.pathname}?sala=${encodeURIComponent(code)}`;
}

function openQrDialog(code) {
  qrLink = inviteLink(code);
  document.getElementById('qr-room-code').textContent = code;

  // qrcode-generator: tipo 0 = tamaño automático, 'M' = corrección de errores media
  const box = document.getElementById('qr-box');
  if (typeof qrcode === 'function') {
    const qr = qrcode(0, 'M');
    qr.addData(qrLink);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
  } else {
    box.innerHTML = '<p class="qr-help">No se pudo cargar el generador de QR. Revisa tu conexión y comparte el link.</p>';
  }

  // En celulares con "Compartir" (WhatsApp, etc.) usamos eso; si no, copiar
  qrDialog.querySelector('[data-qr="share"]').textContent = navigator.share ? 'Compartir link' : 'Copiar link';

  if (!qrDialog.open) qrDialog.showModal();
}

function closeQrDialog() {
  if (qrDialog && qrDialog.open) qrDialog.close();
}

async function shareInviteLink() {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Avalon', text: 'Únete a mi partida de Avalon', url: qrLink });
    } catch { /* cerraron el menú de compartir */ }
    return;
  }
  try {
    await navigator.clipboard.writeText(qrLink);
    showToast('Link copiado. Pégalo en el chat de tus amigos.');
  } catch {
    window.prompt('Copia este link:', qrLink);
  }
}

qrDialog.addEventListener('click', (e) => {
  if (e.target === qrDialog) { closeQrDialog(); return; } // clic fuera de la ventana
  const el = e.target.closest('[data-qr]');
  if (!el) return;
  if (el.dataset.qr === 'close') closeQrDialog();
  if (el.dataset.qr === 'share') shareInviteLink();
});

// ---------- Eventos (un solo listener para todos los botones) ----------

function readName() {
  const name = document.getElementById('name-input').value.trim();
  if (!name) { showToast('Escribe tu nombre para entrar.'); return null; }
  saveName(name);
  return name;
}

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;

  switch (el.dataset.action) {
    case 'create-room': {
      const name = readName();
      if (name) hostGame(name);
      break;
    }
    case 'join-room': {
      const name = readName();
      if (!name) break;
      const code = document.getElementById('code-input').value.trim().toUpperCase();
      if (code.length !== 4) { showToast('El código de sala tiene 4 letras.'); break; }
      joinGame(code, name);
      break;
    }
    case 'toggle-role':
      roleVisible = !roleVisible;
      roleJustOpened = roleVisible;
      renderView(currentView);
      break;
    case 'resume-session':
      resumeSession();
      break;
    case 'forget-session':
      clearSession();
      renderHome();
      break;
    case 'leave-room': {
      const host = currentView && isHostView(currentView);
      const msg = host
        ? '¿Salir de la sala? Eres el anfitrión: la partida se acaba para todos.'
        : '¿Salir de la sala? Podrás volver a entrar con el código.';
      if (confirm(msg)) leaveRoom();
      break;
    }
    case 'end-game':
      if (confirm('¿Terminar la partida? Se revelan los roles de todos y pueden jugar otra vez.')) {
        sendAction({ type: 'end_game' });
      }
      break;
    case 'skip-leader':
      sendAction({ type: 'skip_leader' });
      break;
    case 'close-vote':
      if (confirm('¿Cerrar la votación? Se decide con los votos que ya hay.')) sendAction({ type: 'close_vote' });
      break;
    case 'show-qr':
      if (currentView && currentView.roomCode) openQrDialog(currentView.roomCode);
      break;
    case 'start-game':
      sendAction({ type: 'start' });
      break;
    case 'toggle-member': {
      const id = el.dataset.id;
      const size = currentView.questSizes[currentView.questIndex];
      if (selectedTeam.has(id)) selectedTeam.delete(id);
      else if (selectedTeam.size < size) selectedTeam.add(id);
      else showToast(`El equipo es de ${size}. Quita a alguien primero.`);
      renderView(currentView);
      break;
    }
    case 'propose-team':
      sendAction({ type: 'propose_team', team: [...selectedTeam] });
      break;
    case 'vote':
      sendAction({ type: 'vote', approve: el.dataset.value === 'yes' });
      break;
    case 'quest-card':
      sendAction({ type: 'quest_card', success: el.dataset.value === 'success' });
      break;
    case 'assassinate':
      if (confirm(`¿Asesinar a ${el.dataset.name}? No hay vuelta atrás.`)) {
        sendAction({ type: 'assassinate', targetId: el.dataset.id });
      }
      break;
    case 'back-to-lobby':
      sendAction({ type: 'back_to_lobby' });
      break;
  }
});

// Interruptores de personajes del lobby (solo el anfitrión puede moverlos)
app.addEventListener('change', (e) => {
  const el = e.target.closest('[data-option]');
  if (!el) return;
  sendAction({ type: 'set_options', options: { [el.dataset.option]: el.checked } });
});

// Enter en el código de sala = Unirme
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.id === 'code-input') {
    app.querySelector('[data-action="join-room"]').click();
  }
});
