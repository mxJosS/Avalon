// ============================================================
// ui.js — Dibuja las pantallas y escucha los botones.
// No sabe nada de la red: solo recibe una "vista" (renderView)
// y manda acciones con sendAction() (definida en main.js).
// ============================================================

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

let currentView = null;        // última vista recibida
let selectedTeam = new Set();  // equipo que el líder va eligiendo
let roleVisible = false;       // carta de rol oculta por defecto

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

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toastEl.classList.add('hidden'), 3000);
}

function loadSavedName() {
  try { return localStorage.getItem('avalon-name') || ''; } catch { return ''; }
}

function saveName(name) {
  try { localStorage.setItem('avalon-name', name); } catch { /* no pasa nada */ }
}

// ---------- Pantalla de inicio ----------

function renderHome(status = '') {
  currentView = null;
  app.innerHTML = `
    <section class="card home">
      <h1>Avalon</h1>
      <p class="subtitle">La resistencia de Arturo</p>
      <label>Tu nombre
        <input id="name-input" maxlength="20" placeholder="Ej. Ana" value="${escapeHtml(loadSavedName())}">
      </label>
      <button data-action="create-room">Crear sala</button>
      <div class="divider">o únete a una</div>
      <label>Código de sala
        <input id="code-input" maxlength="4" placeholder="ABCD" autocapitalize="characters">
      </label>
      <button class="secondary" data-action="join-room">Unirme</button>
      <p class="status">${escapeHtml(status)}</p>
    </section>`;
}

// ---------- Pantalla principal (según la fase) ----------

function renderView(view) {
  currentView = view;

  // Solo conservamos la selección mientras yo sea el líder eligiendo
  if (view.phase !== 'team_building' || view.leaderId !== view.myId) selectedTeam.clear();
  if (view.phase === 'lobby') roleVisible = false;

  if (view.phase === 'lobby') {
    app.innerHTML = renderLobby(view);
    return;
  }

  app.innerHTML =
    renderRoleCard(view) +
    renderBoard(view) +
    renderPhase(view) +
    renderLastResults(view) +
    renderPlayers(view);
}

function renderLobby(view) {
  const isHost = view.myId === view.hostId;
  const n = view.players.length;
  const enoughPlayers = n >= minimo_jugadores && n <= maximo_jugadores;
  const check = checkCharacters(view.options, n);
  const canStart = enoughPlayers && check.ok;

  const playerList = view.players.map((p) => `
    <li>${escapeHtml(p.name)}${p.id === view.hostId ? ' <span class="badge">anfitrión</span>' : ''}${p.id === view.myId ? ' (tú)' : ''}</li>
  `).join('');

  let startLabel = 'Empezar partida';
  if (!enoughPlayers) startLabel = `Faltan jugadores (${n}/${minimo_jugadores})`;
  else if (!check.ok) startLabel = 'Ajusta los personajes';

  const hostControls = isHost ? `
    <button data-action="start-game" ${canStart ? '' : 'disabled'}>${startLabel}</button>
  ` : '<p class="muted">Esperando a que el anfitrión empiece la partida…</p>';

  return `
    <section class="card">
      <p class="muted">Código de la sala</p>
      <div class="room-code">${escapeHtml(view.roomCode || '')}</div>
      <p class="muted">Compártelo con tus amigos</p>
    </section>
    <section class="card">
      <h2>Jugadores (${n}/${maximo_jugadores})</h2>
      <ul class="player-list">${playerList}</ul>
    </section>
    ${renderCharacterPicker(view, isHost, check)}
    <section class="card">${hostControls}</section>`;
}

// Revisa si los personajes elegidos caben con este número de jugadores
function checkCharacters(options, n) {
  const { good, evil } = chosenCharacters(options); // viene de game.js
  const evilSlots = cantidad_malos[n];
  if (!evilSlots) return { ok: true, good, evil, goodSlots: null, evilSlots: null };

  const goodSlots = n - evilSlots;
  let warning = '';
  if (good.length > goodSlots) warning = `Hay ${goodSlots} lugares buenos y elegiste ${good.length} personajes buenos.`;
  else if (evil.length > evilSlots) warning = `Hay ${evilSlots} lugares malos y elegiste ${evil.length} personajes malos.`;

  return { ok: !warning, warning, good, evil, goodSlots, evilSlots };
}

// Lista de personajes con casillas. El anfitrión las cambia; los demás solo las ven.
function renderCharacterPicker(view, isHost, check) {
  const items = personajes_opcionales.map((id) => {
    const role = roles[id];
    const label = id === 'MERLIN' ? 'Merlín + Asesino' : role.name;
    return `
      <label class="character ${role.team}">
        <input type="checkbox" data-option="${id}" ${view.options[id] ? 'checked' : ''} ${isHost ? '' : 'disabled'}>
        <span>
          <strong>${label}</strong>
          <small>${id === 'MERLIN' ? 'Van juntos. Sin Merlín, los buenos ganan con 3 misiones.' : role.description}</small>
        </span>
      </label>`;
  }).join('');

  let summary = '<p class="muted">Los lugares que sobren se llenan con Leales servidores y Esbirros.</p>';
  if (check.goodSlots !== null) {
    summary = `
      <p class="slots">
        <span class="good-text">Buenos: ${check.good.length}/${check.goodSlots}</span> ·
        <span class="evil-text">Malos: ${check.evil.length}/${check.evilSlots}</span>
      </p>
      <p class="muted">Los lugares que sobren se llenan con Leales servidores y Esbirros.</p>`;
  }
  if (view.options.MORGANA && !view.options.PERCIVAL) {
    summary += '<p class="muted">Ojo: Morgana sin Percival no tiene a quién engañar.</p>';
  }
  if (!check.ok) summary += `<p class="warning">${check.warning}</p>`;

  return `
    <section class="card">
      <h2>Personajes</h2>
      ${items}
      ${summary}
    </section>`;
}

function renderRoleCard(view) {
  if (!view.me) return '';
  if (!roleVisible) {
    return `<section class="card role-card hidden-role">
      <button class="secondary" data-action="toggle-role">👁 Ver mi rol (que nadie mire)</button>
    </section>`;
  }

  const { me } = view;
  const knowledge = me.knowledge && me.knowledge.ids.length
    ? `<p><strong>${me.knowledge.label}</strong><br>${me.knowledge.ids.map((id) => nameOf(view, id)).join(', ')}</p>`
    : '';

  return `
    <section class="card role-card ${me.team}">
      <p class="muted">Tu rol</p>
      <h2>${me.roleName}</h2>
      <p class="team-label">${me.team === 'good' ? 'Leal a Arturo' : 'Siervo de Mordred'}</p>
      <p>${me.description}</p>
      ${knowledge}
      <button class="secondary" data-action="toggle-role">Ocultar</button>
    </section>`;
}

function renderBoard(view) {
  const quests = view.questSizes.map((size, i) => {
    const result = view.questResults[i];
    let cls = 'quest';
    if (result) cls += result.success ? ' success' : ' fail';
    else if (i === view.questIndex) cls += ' current';
    const star = view.failsRequired[i] === 2 ? '<small>2✗</small>' : '';
    return `<div class="${cls}">${size}${star}</div>`;
  }).join('');

  const rejections = Array.from({ length: max_rejections }, (_, i) =>
    `<span class="dot ${i < view.rejections ? 'on' : ''}"></span>`).join('');

  return `
    <section class="card">
      <div class="quests">${quests}</div>
      <div class="rejections">Rechazos: ${rejections}</div>
    </section>`;
}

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

function renderTeamBuilding(view) {
  const size = view.questSizes[view.questIndex];

  if (view.leaderId !== view.myId) {
    return `<section class="card"><h2>Misión ${view.questIndex + 1}</h2>
      <p>👑 <strong>${nameOf(view, view.leaderId)}</strong> está eligiendo un equipo de ${size}.</p></section>`;
  }

  const options = view.players.map((p) => `
    <button class="pick ${selectedTeam.has(p.id) ? 'selected' : ''}" data-action="toggle-member" data-id="${escapeHtml(p.id)}">
      ${escapeHtml(p.name)}${p.id === view.myId ? ' (tú)' : ''}
    </button>`).join('');

  return `
    <section class="card">
      <h2>👑 Eres el líder</h2>
      <p>Elige ${size} jugadores para la misión ${view.questIndex + 1}.</p>
      <div class="pick-list">${options}</div>
      <button data-action="propose-team" ${selectedTeam.size === size ? '' : 'disabled'}>
        Proponer equipo (${selectedTeam.size}/${size})
      </button>
    </section>`;
}

function renderTeamVote(view) {
  const voted = view.votedIds.includes(view.myId);
  const team = view.proposedTeam.map((id) => nameOf(view, id)).join(', ');

  const actions = voted
    ? `<p class="muted">Votaste. Esperando a los demás (${view.votedIds.length}/${view.players.length})…</p>`
    : `<div class="row">
         <button class="approve" data-action="vote" data-value="yes">Aprobar</button>
         <button class="reject" data-action="vote" data-value="no">Rechazar</button>
       </div>`;

  return `
    <section class="card">
      <h2>Votación del equipo</h2>
      <p>${nameOf(view, view.leaderId)} propone: <strong>${team}</strong></p>
      ${actions}
    </section>`;
}

function renderQuest(view) {
  const inTeam = view.proposedTeam.includes(view.myId);
  const played = view.playedIds.includes(view.myId);
  const team = view.proposedTeam.map((id) => nameOf(view, id)).join(', ');
  const progress = `${view.playedIds.length}/${view.proposedTeam.length}`;

  let body;
  if (!inTeam) {
    body = `<p class="muted">El equipo está en la misión (${progress})…</p>`;
  } else if (played) {
    body = `<p class="muted">Ya jugaste tu carta. Esperando (${progress})…</p>`;
  } else {
    // Se muestran los dos botones a todos para que nadie se delate
    // por la pantalla. Si un leal toca Fracaso, el anfitrión lo rechaza.
    body = `<div class="row">
      <button class="approve" data-action="quest-card" data-value="success">Éxito</button>
      <button class="reject" data-action="quest-card" data-value="fail">Fracaso</button>
    </div>`;
  }

  return `
    <section class="card">
      <h2>Misión ${view.questIndex + 1}</h2>
      <p>Equipo: <strong>${team}</strong></p>
      ${body}
    </section>`;
}

function renderAssassination(view) {
  if (!view.me || view.me.role !== 'ASSASSIN') {
    return `<section class="card"><h2>¡Los buenos ganaron 3 misiones!</h2>
      <p>Pero el Asesino tiene una última oportunidad: si adivina quién es Merlín, ganan los malos…</p></section>`;
  }

  const targets = view.players
    .filter((p) => p.id !== view.myId)
    .map((p) => `<button class="pick" data-action="assassinate" data-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>`)
    .join('');

  return `
    <section class="card">
      <h2>🗡 Eres el Asesino</h2>
      <p>¿Quién es Merlín? Platícalo con tus compañeros y elige.</p>
      <div class="pick-list">${targets}</div>
    </section>`;
}

function renderGameOver(view) {
  const isHost = view.myId === view.hostId;
  const listaRoles = view.revealedRoles.map((r) => `
    <li class="${r.team}">${nameOf(view, r.id)} — ${r.roleName}${r.id === view.assassinTargetId ? ' 🗡' : ''}</li>
  `).join('');

  return `
    <section class="card ${view.winner}">
      <h2>${view.winner === 'good' ? '🛡 ¡Ganan los leales a Arturo!' : '🔥 ¡Ganan los siervos de Mordred!'}</h2>
      <p>${escapeHtml(view.winReason)}</p>
      <ul class="player-list roles">${listaRoles}</ul>
      ${isHost ? '<button data-action="back-to-lobby">Jugar otra vez</button>' : ''}
    </section>`;
}

function renderLastResults(view) {
  let html = '';

  if (view.lastVote && view.phase !== 'game_over') {
    const yes = Object.keys(view.lastVote.votes).filter((id) => view.lastVote.votes[id]).map((id) => nameOf(view, id));
    const no = Object.keys(view.lastVote.votes).filter((id) => !view.lastVote.votes[id]).map((id) => nameOf(view, id));
    html += `<p><strong>Última votación:</strong> ${view.lastVote.approved ? 'aprobada ✅' : 'rechazada ❌'}<br>
      <small>A favor: ${yes.join(', ') || '—'} · En contra: ${no.join(', ') || '—'}</small></p>`;
  }

  if (view.lastQuest) {
    html += `<p><strong>Misión ${view.lastQuest.questNumber}:</strong>
      ${view.lastQuest.success ? 'éxito ✅' : 'fracaso ❌'} (${view.lastQuest.fails} carta(s) de fracaso)</p>`;
  }

  return html ? `<section class="card results">${html}</section>` : '';
}

function renderPlayers(view) {
  const items = view.players.map((p) => `
    <li class="${p.connected ? '' : 'offline'}">
      ${p.id === view.leaderId ? '👑 ' : ''}${escapeHtml(p.name)}${p.id === view.myId ? ' (tú)' : ''}
      ${view.proposedTeam.includes(p.id) ? '<span class="badge">equipo</span>' : ''}
      ${p.connected ? '' : '<span class="badge">desconectado</span>'}
    </li>`).join('');
  return `<section class="card"><h3>Jugadores</h3><ul class="player-list">${items}</ul></section>`;
}

// ---------- Eventos (un solo listener para todos los botones) ----------

function readName() {
  const name = document.getElementById('name-input').value.trim();
  if (!name) { showToast('Escribe tu nombre.'); return null; }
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
      if (code.length !== 4) { showToast('El código tiene 4 letras.'); break; }
      joinGame(code, name);
      break;
    }
    case 'toggle-role':
      roleVisible = !roleVisible;
      renderView(currentView);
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
      if (confirm(`¿Seguro que quieres asesinar a ${el.textContent.trim()}?`)) {
        sendAction({ type: 'assassinate', targetId: el.dataset.id });
      }
      break;
    case 'back-to-lobby':
      sendAction({ type: 'back_to_lobby' });
      break;
  }
});

// Checkboxes de opciones del lobby (solo el anfitrión los ve)
app.addEventListener('change', (e) => {
  const el = e.target.closest('[data-option]');
  if (!el) return;
  sendAction({ type: 'set_options', options: { [el.dataset.option]: el.checked } });
});