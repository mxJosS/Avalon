// ============================================================
// config.js — Reglas del juego y roles.
// ============================================================

const minimo_jugadores = 5; // el Avalon oficial empieza en 5 (no hay reglas para 4)
const maximo_jugadores = 10;
const max_rejections = 5;

// Cuántos malos hay según el número de jugadores
const cantidad_malos = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };

// Tamaño del equipo en cada una de las 5 misiones
const tamaño_j = {
    5: [2, 3, 2, 3, 3],
    6: [2, 3, 4, 3, 4],
    7: [2, 3, 3, 4, 4],
    8: [3, 4, 4, 5, 5],
    9: [3, 4, 4, 5, 5],
    10: [3, 4, 4, 5, 5],
};

// Con 7 o más jugadores, la 4ª misión necesita 2 fracasos
function failsRequired(numJugadores, questIndex) {
    return numJugadores >= 7 && questIndex === 3 ? 2 : 1;
}

// Personajes que el anfitrión puede activar o quitar antes de empezar.
// Merlín y el Asesino van juntos: si quitas a Merlín, tampoco hay Asesino.
// Leal servidor y Esbirro no se eligen: rellenan los lugares que sobren.
const personajes_opcionales = ['MERLIN', 'PERCIVAL', 'MORGANA', 'MORDRED', 'OBERON'];

// Cuáles vienen activados al crear la sala
const personajes_por_defecto = { MERLIN: true, PERCIVAL: true, MORGANA: true, MORDRED: false, OBERON: false };

const roles = {
    // ---------- Buenos ----------
    MERLIN: {
        name: 'Merlín', team: 'good',
        description: 'Conoces a los malvados (excepto a Mordred). Si el Asesino te descubre al final, pierden los buenos.',
    },
    PERCIVAL: {
        name: 'Percival', team: 'good',
        description: 'Ves a Merlín y a Morgana, pero no sabes quién es quién.',
    },
    SERVANT: {
        name: 'Leal servidor de Arturo', team: 'good',
        description: 'No sabes nada. Descubre a los malvados y gana 3 misiones.',
    },

    // ---------- Malos ----------
    ASSASSIN: {
        name: 'Asesino', team: 'evil',
        description: 'Si los buenos ganan tres misiones, tú eliges a quién asesinar. Si es Merlín, ganan los malos.',
    },
    MORGANA: {
        name: 'Morgana', team: 'evil',
        description: 'Percival te ve como Merlín, ¡confúndelo!',
    },
    MORDRED: {
        name: 'Mordred', team: 'evil',
        description: 'Merlín no sabe que eres malvado.',
    },
    OBERON: {
        name: 'Oberón', team: 'evil',
        description: 'Eres malvado, pero no conoces a los demás, y ellos no te conocen a ti.',
    },
    MINION: {
        name: 'Esbirro de Mordred', team: 'evil',
        description: 'Conoces a tus compañeros malvados. Sabotea las misiones.',
    },
};

// ============================================================
// Conexión entre celulares (servidores ICE)
// ============================================================
// PeerJS ya trae un servidor TURN propio, pero usa el puerto 3478 y muchas
// redes de oficina solo dejan salir por los puertos 80 y 443.
// Para que funcione ahí, crea una cuenta gratis en Open Relay de Metered
// (https://www.metered.ca/tools/openrelay/, 20 GB al mes), entra al panel,
// en "TURN Server" toca "Add Credential" y copia tu usuario y clave aquí.
// Mientras esté vacío, el juego usa solo los servidores de PeerJS.
const TURN_PROPIO = [
  // { urls: 'turn:global.relay.metered.ca:80', username: 'TU_USUARIO', credential: 'TU_CLAVE' },
  // { urls: 'turn:global.relay.metered.ca:443', username: 'TU_USUARIO', credential: 'TU_CLAVE' },
  // { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: 'TU_USUARIO', credential: 'TU_CLAVE' },
];
