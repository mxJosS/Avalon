// ============================================================
// sound.js — Sonidos del juego, generados con Web Audio.
// No hay archivos de audio que descargar: cada sonido se "toca" con
// osciladores y ruido. playSound('flip') / playSound('victory', 0.5)
// El botón de la barra de arriba los silencia (se recuerda).
// ============================================================

let audioCtx = null;
let soundMuted = loadMuted();

function loadMuted() {
  try { return localStorage.getItem('avalon-muted') === '1'; } catch { return false; }
}

function setMuted(muted) {
  soundMuted = muted;
  try { localStorage.setItem('avalon-muted', muted ? '1' : '0'); } catch { /* nada */ }
}

function isMuted() {
  return soundMuted;
}

// El navegador solo deja sonar audio después de que la persona toca algo
function unlockAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('keydown', unlockAudio);

// ---------- Piezas básicas ----------

// Nota con envolvente rápida. slideTo: frecuencia final (para golpes graves)
function tone({ freq, dur, type = 'sine', vol = 0.2, at = 0, slideTo = null, attack = 0.005 }) {
  const t = audioCtx.currentTime + at;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

let noiseBuffer = null;
function getNoise() {
  if (!noiseBuffer) {
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// Ruido filtrado (papel, aire, golpes). sweepTo: el filtro se mueve (zumbido de la daga)
function noise({ dur, freq = 1200, q = 1, vol = 0.2, at = 0, sweepTo = null, type = 'bandpass' }) {
  const t = audioCtx.currentTime + at;
  const src = audioCtx.createBufferSource();
  src.buffer = getNoise();
  const filter = audioCtx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(audioCtx.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

// ---------- Los sonidos del juego ----------

const SOUNDS = {
  // Carta que se voltea
  flip(at) {
    noise({ dur: 0.09, freq: 2600, q: 0.8, vol: 0.18, at });
    tone({ freq: 520, dur: 0.05, type: 'triangle', vol: 0.05, at: at + 0.02 });
  },
  // Sello que cae sobre la mesa
  stamp(at) {
    tone({ freq: 140, dur: 0.22, vol: 0.35, at, slideTo: 50 });
    noise({ dur: 0.08, freq: 400, q: 0.7, vol: 0.2, at, type: 'lowpass' });
  },
  // Misión cumplida
  success(at) {
    [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.35, type: 'triangle', vol: 0.12, at: at + i * 0.09 }));
  },
  // Misión fracasada
  fail(at) {
    tone({ freq: 220, dur: 0.5, type: 'sawtooth', vol: 0.06, at, slideTo: 165 });
    tone({ freq: 233, dur: 0.5, type: 'sawtooth', vol: 0.05, at });
  },
  // Golpe de tambor (los malvados se revelan)
  drum(at) {
    tone({ freq: 110, dur: 0.35, vol: 0.32, at, slideTo: 45 });
    noise({ dur: 0.12, freq: 200, q: 0.5, vol: 0.12, at, type: 'lowpass' });
  },
  // La daga cortando el aire
  whoosh(at) {
    noise({ dur: 0.35, freq: 600, q: 2, vol: 0.22, at, sweepTo: 4000 });
  },
  // La daga se clava
  stab(at) {
    tone({ freq: 1900, dur: 0.12, type: 'square', vol: 0.05, at });
    tone({ freq: 2850, dur: 0.18, type: 'triangle', vol: 0.06, at });
    tone({ freq: 90, dur: 0.2, vol: 0.3, at, slideTo: 40 });
  },
  // Fanfarria de victoria de los leales
  victory(at) {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.13, at: at + i * 0.13 }));
    [523, 659, 784, 1047].forEach((f) => tone({ freq: f, dur: 1.1, type: 'triangle', vol: 0.07, at: at + 0.55 }));
  },
  // Acorde oscuro: ganan los malvados
  defeat(at) {
    [196, 233, 294].forEach((f, i) => tone({ freq: f, dur: 1.4, type: 'sawtooth', vol: 0.045, at: at + i * 0.05 }));
    tone({ freq: 98, dur: 1.6, vol: 0.25, at, slideTo: 70 });
  },
  // Votos que aparecen sobre los asientos
  blip(at) {
    tone({ freq: 880, dur: 0.07, vol: 0.08, at });
  },
  // Nuevo líder
  chime(at) {
    tone({ freq: 1047, dur: 0.6, vol: 0.08, at });
    tone({ freq: 1568, dur: 0.7, vol: 0.05, at: at + 0.06 });
  },
  // Mensaje de chat
  tick(at) {
    tone({ freq: 1320, dur: 0.05, vol: 0.06, at });
    tone({ freq: 1760, dur: 0.05, vol: 0.04, at: at + 0.05 });
  },
  // Dama del Lago: brillo de agua
  lady(at) {
    [784, 988, 1175, 1568, 1976].forEach((f, i) => tone({ freq: f, dur: 0.7, vol: 0.05, at: at + i * 0.08 }));
  },
};

// Toca un sonido (delay en segundos). No hace nada si está silenciado.
function playSound(name, delay = 0) {
  if (soundMuted || !SOUNDS[name]) return;
  if (!audioCtx) unlockAudio();
  if (!audioCtx || audioCtx.state !== 'running') return;
  try { SOUNDS[name](Math.max(0, delay)); } catch { /* si algo falla, sin sonido */ }
}
