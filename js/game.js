// ============================================================
// game.js — Lógica pura del juego (sin red y sin HTML).
//
// IMPORTANTE: solo el ANFITRIÓN ejecuta estas funciones y guarda
// el estado completo. Los demás jugadores reciben una "vista"
// (getPlayerView) con lo que les toca ver, nada más.
// Así nadie puede ver los roles de otros desde su navegador.
// ============================================================

// Fases del juego:
// 'lobby' -> 'team_building' -> 'team_vote' -> 'quest' -> (repite)
//   -> 'assassination' (si los buenos ganan 3) -> 'game_over'

function createGame(hostId) {
  return {
    hostId,
    phase: 'lobby',
    players: [],          // { id, name, role, connected }
    options: { ...personajes_por_defecto, lady: false }, // personajes + Dama del Lago
    leaderIndex: 0,
    questIndex: 0,        // 0 a 4
    questResults: [],     // { success, fails, team }
    rejections: 0,        // rechazos seguidos
    proposedTeam: [],     // ids de los jugadores propuestos
    votes: {},            // { playerId: true (aprueba) / false (rechaza) }
    questCards: {},       // { playerId: true (éxito) / false (fracaso) }
    lastVote: null,
    lastQuest: null,
    winner: null,         // 'good' | 'evil'
    winReason: '',
    assassinTargetId: null,
    voteHistory: [],      // cada equipo votado: { questIndex, leaderId, team, votes, approved }
    lady: null,           // Dama del Lago: { holderId, heldBy: [ids], checks: [{ holderId, targetId, team, afterQuest }] }
  };
}

// ---------- Utilidades ----------

const okResult = () => ({ ok: true });
const errorResult = (error) => ({ ok: false, error });

function findPlayer(state, id) {
  return state.players.find((p) => p.id === id);
}

function isEvil(player) {
  return roles[player.role].team === 'evil';
}

function currentLeader(state) {
  return state.players[state.leaderIndex];
}

function currentQuestSize(state) {
  return tamaño_j[state.players.length][state.questIndex];
}

function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- Lobby ----------

function addPlayer(state, id, name) {
  name = String(name || '').trim().slice(0, 20);
  if (!name) return errorResult('Escribe un nombre.');
  if (state.phase !== 'lobby') return errorResult('La partida ya empezó.');
  if (findPlayer(state, id)) return okResult();
  if (state.players.length >= maximo_jugadores) return errorResult('La sala está llena.');
  if (state.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    return errorResult('Ese nombre ya está en uso.');
  }
  state.players.push({ id, name, role: null, connected: true });
  return okResult();
}

function removePlayer(state, id) {
  if (state.phase === 'lobby') {
    state.players = state.players.filter((p) => p.id !== id);
  } else {
    // A mitad de partida no lo borramos (rompería los turnos), solo lo marcamos
    const p = findPlayer(state, id);
    if (p) p.connected = false;
  }
}

// ---------- Inicio ----------

// Separa los personajes elegidos en buenos y malos
function chosenCharacters(options) {
  const good = [];
  const evil = [];
  for (const id of personajes_opcionales) {
    if (!options[id]) continue;
    if (id === 'MERLIN') {
      good.push('MERLIN');
      evil.push('ASSASSIN'); // Merlín y Asesino van juntos
    } else if (roles[id].team === 'good') {
      good.push(id);
    } else {
      evil.push(id);
    }
  }
  return { good, evil };
}

// Devuelve { ok: true, roles: [...] } o un error si no caben los personajes
function buildRoleList(numPlayers, options) {
  const evilCount = cantidad_malos[numPlayers];
  const goodCount = numPlayers - evilCount;
  const { good, evil } = chosenCharacters(options);

  if (good.length > goodCount) {
    return errorResult(`Con ${numPlayers} jugadores solo hay ${goodCount} buenos, pero elegiste ${good.length} personajes buenos.`);
  }
  if (evil.length > evilCount) {
    return errorResult(`Con ${numPlayers} jugadores solo hay ${evilCount} malos, pero elegiste ${evil.length} personajes malos.`);
  }

  // Los lugares que sobran se rellenan con leales y esbirros
  while (good.length < goodCount) good.push('SERVANT');
  while (evil.length < evilCount) evil.push('MINION');

  return { ok: true, roles: shuffle([...good, ...evil]) };
}

function startGame(state) {
  const n = state.players.length;
  if (n < minimo_jugadores || n > maximo_jugadores) {
    return errorResult(`Se necesitan de ${minimo_jugadores} a ${maximo_jugadores} jugadores.`);
  }
  const result = buildRoleList(n, state.options);
  if (!result.ok) return result;
  state.players.forEach((p, i) => { p.role = result.roles[i]; });

  const leaderIndex = Math.floor(Math.random() * n);
  // La Dama empieza con quien está a la derecha del primer líder (el anterior en la mesa)
  const ladyHolder = state.players[(leaderIndex - 1 + n) % n];

  Object.assign(state, {
    phase: 'team_building',
    leaderIndex,
    questIndex: 0,
    questResults: [],
    rejections: 0,
    proposedTeam: [],
    votes: {},
    questCards: {},
    lastVote: null,
    lastQuest: null,
    winner: null,
    winReason: '',
    assassinTargetId: null,
    voteHistory: [],
    lady: state.options.lady
      ? { holderId: ladyHolder.id, heldBy: [ladyHolder.id], checks: [] }
      : null,
  });
  return okResult();
}

// ---------- Acciones de los jugadores ----------
// Todas las acciones (del anfitrión y de los demás) pasan por aquí.

function handleAction(state, playerId, action) {
  const player = findPlayer(state, playerId);
  if (!player) return errorResult('No estás en esta partida.');
  const isHost = playerId === state.hostId;

  switch (action.type) {
    case 'set_options': {
      if (!isHost || state.phase !== 'lobby') return errorResult('Solo el anfitrión cambia las opciones.');
      const opts = action.options || {};
      for (const id of personajes_opcionales) {
        if (id in opts) state.options[id] = !!opts[id];
      }
      if ('lady' in opts) state.options.lady = !!opts.lady;
      return okResult();
    }
    case 'start':
      if (!isHost) return errorResult('Solo el anfitrión puede iniciar.');
      if (state.phase !== 'lobby') return errorResult('La partida ya empezó.');
      return startGame(state);

    case 'propose_team':
      return proposeTeam(state, player, action.team);

    case 'vote':
      return castVote(state, player, action.approve);

    case 'quest_card':
      return playQuestCard(state, player, action.success);

    case 'assassinate':
      return assassinate(state, player, action.targetId);

    case 'lady':
      return useLady(state, player, action.targetId);

    case 'back_to_lobby':
      if (!isHost || state.phase !== 'game_over') return errorResult('Solo el anfitrión puede reiniciar.');
      backToLobby(state);
      return okResult();

    case 'end_game':
      if (!isHost) return errorResult('Solo el anfitrión puede terminar la partida.');
      if (state.phase === 'lobby' || state.phase === 'game_over') return errorResult('No hay partida en curso.');
      endGame(state, null, 'El anfitrión terminó la partida antes de tiempo.');
      return okResult();

    // --- Botones de emergencia del anfitrión cuando alguien se desconecta ---

    case 'skip_leader': {
      if (!isHost) return errorResult('Solo el anfitrión puede pasar el turno.');
      if (state.phase !== 'team_building') return errorResult('No es momento de elegir equipo.');
      if (currentLeader(state).connected) return errorResult('El líder sigue conectado.');
      nextLeader(state); // no cuenta como rechazo
      return okResult();
    }

    case 'skip_lady': {
      if (!isHost) return errorResult('Solo el anfitrión puede saltar la Dama.');
      if (state.phase !== 'lady') return errorResult('No es momento de la Dama del Lago.');
      if (findPlayer(state, state.lady.holderId).connected) return errorResult('Quien tiene la Dama sigue conectado.');
      nextLeader(state); // esta vez no se usa; la Dama se queda con quien la tiene
      return okResult();
    }

    case 'close_vote': {
      if (!isHost) return errorResult('Solo el anfitrión puede cerrar la votación.');
      if (state.phase !== 'team_vote') return errorResult('No hay votación abierta.');
      const waitingOnline = state.players.some((p) => !(p.id in state.votes) && p.connected);
      if (waitingOnline) return errorResult('Todavía falta que voten jugadores conectados.');
      if (Object.keys(state.votes).length === 0) return errorResult('Nadie ha votado todavía.');
      closeVoteWithCurrentVotes(state);
      return okResult();
    }

    default:
      return errorResult('Acción desconocida.');
  }
}

function proposeTeam(state, player, team) {
  if (state.phase !== 'team_building') return errorResult('No es momento de proponer equipo.');
  if (currentLeader(state).id !== player.id) return errorResult('Solo el líder propone el equipo.');
  if (!Array.isArray(team)) return errorResult('Equipo inválido.');

  const unique = [...new Set(team)];
  const size = currentQuestSize(state);
  if (unique.length !== size) return errorResult(`El equipo debe tener ${size} jugadores.`);
  if (!unique.every((id) => findPlayer(state, id))) return errorResult('Hay jugadores que no existen.');

  state.proposedTeam = unique;
  state.votes = {};
  state.phase = 'team_vote';
  return okResult();
}

function castVote(state, player, approve) {
  if (state.phase !== 'team_vote') return errorResult('No es momento de votar.');
  if (player.id in state.votes) return errorResult('Ya votaste.');

  state.votes[player.id] = !!approve;
  checkVoteMajority(state);
  return okResult();
}

// Votos que hacen falta para aprobar: más de la mitad de la mesa (con 4 son 3, con 5 son 3)
function votesNeeded(state) {
  return Math.floor(state.players.length / 2) + 1;
}

// La votación se decide en cuanto ya no puede cambiar:
//  - si los "Aprobar" ya son mayoría -> el equipo va a la misión
//  - si aunque los que faltan aprueben no se llega a la mayoría -> rechazado
function checkVoteMajority(state) {
  const needed = votesNeeded(state);
  const yes = Object.values(state.votes).filter((v) => v).length;
  const missing = state.players.length - Object.keys(state.votes).length;

  if (yes >= needed) resolveVote(state, true);
  else if (yes + missing < needed) resolveVote(state, false);
}

// Para cuando alguien se desconectó y no regresa: se decide con los votos
// que ya hay (más Aprobar que Rechazar = pasa). Solo lo puede hacer el anfitrión.
function closeVoteWithCurrentVotes(state) {
  const yes = Object.values(state.votes).filter((v) => v).length;
  const no = Object.keys(state.votes).length - yes;
  resolveVote(state, yes > no);
}

function resolveVote(state, approved) {
  state.lastVote = { team: [...state.proposedTeam], votes: { ...state.votes }, approved };
  state.voteHistory.push({
    questIndex: state.questIndex,
    leaderId: currentLeader(state).id,
    team: [...state.proposedTeam],
    votes: { ...state.votes },
    approved,
  });

  if (approved) {
    state.rejections = 0;
    state.questCards = {};
    state.phase = 'quest';
  } else {
    state.rejections++;
    if (state.rejections >= max_rejections) {
      endGame(state, 'evil', `${max_rejections} equipos rechazados seguidos.`);
      return;
    }
    nextLeader(state);
  }
}

function playQuestCard(state, player, success) {
  if (state.phase !== 'quest') return errorResult('No hay misión en curso.');
  if (!state.proposedTeam.includes(player.id)) return errorResult('No estás en el equipo de la misión.');
  if (player.id in state.questCards) return errorResult('Ya jugaste tu carta.');
  if (!success && !isEvil(player)) return errorResult('Los leales a Arturo solo pueden jugar Éxito.');

  state.questCards[player.id] = !!success;
  if (Object.keys(state.questCards).length === state.proposedTeam.length) resolveQuest(state);
  return okResult();
}

function resolveQuest(state) {
  const fails = Object.values(state.questCards).filter((c) => !c).length;
  const success = fails < failsRequired(state.players.length, state.questIndex);

  state.questResults.push({ success, fails, team: [...state.proposedTeam] });
  state.lastQuest = { success, fails, questNumber: state.questIndex + 1, teamSize: state.proposedTeam.length };
  state.questCards = {};

  const wins = state.questResults.filter((r) => r.success).length;
  const losses = state.questResults.length - wins;

  if (wins >= 3) {
    state.proposedTeam = [];
    // Sin Merlín no hay Asesino: los buenos ganan directo
    if (state.players.some((p) => p.role === 'ASSASSIN')) {
      state.phase = 'assassination';
    } else {
      endGame(state, 'good', 'Ganaron 3 misiones.');
    }
    return;
  }
  if (losses >= 3) {
    endGame(state, 'evil', 'Fracasaron 3 misiones.');
    return;
  }
  state.questIndex++;
  // Dama del Lago: se usa al terminar la 2ª, 3ª y 4ª misión
  if (state.lady && state.questResults.length >= 2 && state.questResults.length <= 4) {
    state.proposedTeam = [];
    state.phase = 'lady';
    return;
  }
  nextLeader(state);
}

// ---------- Dama del Lago ----------

// A quién puede examinar: a nadie que ya haya tenido la Dama (ni a sí mismo)
function ladyCandidates(state) {
  if (!state.lady) return [];
  return state.players.filter((p) => !state.lady.heldBy.includes(p.id)).map((p) => p.id);
}

function useLady(state, player, targetId) {
  if (state.phase !== 'lady' || !state.lady) return errorResult('No es momento de la Dama del Lago.');
  if (state.lady.holderId !== player.id) return errorResult('No tienes a la Dama del Lago.');
  if (!ladyCandidates(state).includes(targetId)) return errorResult('No puedes examinar a ese jugador.');

  const target = findPlayer(state, targetId);
  state.lady.checks.push({
    holderId: player.id,
    targetId,
    team: roles[target.role].team, // solo el bando, nunca el personaje
    afterQuest: state.questResults.length,
  });
  // La Dama pasa al jugador examinado
  state.lady.holderId = targetId;
  state.lady.heldBy.push(targetId);
  nextLeader(state);
  return okResult();
}

function assassinate(state, player, targetId) {
  if (state.phase !== 'assassination') return errorResult('No es momento del asesinato.');
  if (player.role !== 'ASSASSIN') return errorResult('Solo el Asesino puede elegir.');

  const target = findPlayer(state, targetId);
  if (!target || target.id === player.id) return errorResult('Objetivo inválido.');

  state.assassinTargetId = target.id;
  if (target.role === 'MERLIN') {
    endGame(state, 'evil', `El Asesino encontró a Merlín (${target.name}).`);
  } else {
    endGame(state, 'good', `El Asesino falló: ${target.name} no era Merlín.`);
  }
  return okResult();
}

function nextLeader(state) {
  state.leaderIndex = (state.leaderIndex + 1) % state.players.length;
  state.proposedTeam = [];
  state.votes = {};
  state.phase = 'team_building';
}

function endGame(state, winner, reason) {
  state.winner = winner;
  state.winReason = reason;
  state.phase = 'game_over';
}

function backToLobby(state) {
  state.players = state.players.filter((p) => p.connected);
  state.players.forEach((p) => { p.role = null; });
  state.phase = 'lobby';
}

// ---------- Lo que ve cada jugador ----------

function getKnowledge(state, player) {
  const others = state.players.filter((p) => p.id !== player.id);
  const role = player.role;

  if (role === 'MERLIN') {
    return {
      label: 'Estos jugadores son malvados:',
      ids: others.filter((p) => isEvil(p) && p.role !== 'MORDRED').map((p) => p.id),
    };
  }
  if (role === 'PERCIVAL') {
    const hayMorgana = state.players.some((p) => p.role === 'MORGANA');
    return {
      label: hayMorgana ? 'Uno de ellos es Merlín y el otro es Morgana:' : 'Merlín es:',
      ids: others.filter((p) => p.role === 'MERLIN' || p.role === 'MORGANA').map((p) => p.id),
    };
  }
  if (isEvil(player) && role !== 'OBERON') {
    return {
      label: 'Tus compañeros malvados:',
      ids: others.filter((p) => isEvil(p) && p.role !== 'OBERON').map((p) => p.id),
    };
  }
  return null; // Leales y Oberón no saben nada
}

function getPlayerView(state, playerId) {
  const me = findPlayer(state, playerId);
  const n = state.players.length;
  const sizes = tamaño_j[n] || null;
  const leader = state.phase !== 'lobby' ? currentLeader(state) : null;

  return {
    myId: playerId,
    hostId: state.hostId,
    phase: state.phase,
    options: { ...state.options },
    players: state.players.map((p) => ({ id: p.id, name: p.name, connected: p.connected })),
    leaderId: leader ? leader.id : null,
    questIndex: state.questIndex,
    questSizes: sizes,
    failsRequired: sizes ? sizes.map((_, i) => failsRequired(n, i)) : null,
    votesNeeded: votesNeeded(state),
    questResults: state.questResults.map((r) => ({ success: r.success, fails: r.fails, team: [...r.team] })),
    // Historial público: en Avalon los equipos y los votos se ven
    voteHistory: state.voteHistory || [],
    // Dama del Lago: todos ven quién examinó a quién; el bando solo lo ve quien la usó
    lady: state.lady
      ? {
          holderId: state.lady.holderId,
          heldBy: [...state.lady.heldBy],
          candidates: state.phase === 'lady' ? ladyCandidates(state) : [],
          checks: state.lady.checks.map((c) => ({ holderId: c.holderId, targetId: c.targetId, afterQuest: c.afterQuest })),
          myChecks: state.lady.checks.filter((c) => c.holderId === playerId).map((c) => ({ ...c })),
        }
      : null,
    rejections: state.rejections,
    proposedTeam: [...state.proposedTeam],
    votedIds: Object.keys(state.votes),        // quién ya votó (no qué votó)
    playedIds: Object.keys(state.questCards),  // quién ya jugó carta (no cuál)
    lastVote: state.lastVote,                  // en Avalon los votos de equipo son públicos
    lastQuest: state.lastQuest,                // de las misiones solo se sabe cuántos fracasos
    me: me && me.role
      ? {
          role: me.role,
          roleName: roles[me.role].name,
          team: roles[me.role].team,
          description: roles[me.role].description,
          knowledge: getKnowledge(state, me),
        }
      : null,
    winner: state.winner,
    winReason: state.winReason,
    assassinTargetId: state.assassinTargetId,
    // Cuando los leales ganan 3 misiones, los malvados se revelan ante todos
    // (como en el juego de mesa) para ayudar al Asesino a encontrar a Merlín
    revealedEvil: state.phase === 'assassination'
      ? state.players.filter(isEvil).map((p) => ({ id: p.id, role: p.role, roleName: roles[p.role].name, team: 'evil' }))
      : null,
    // Los roles de todos solo se revelan al final
    revealedRoles: state.phase === 'game_over'
      ? state.players.map((p) => ({ id: p.id, role: p.role, roleName: roles[p.role].name, team: roles[p.role].team }))
      : null,
  };
}
