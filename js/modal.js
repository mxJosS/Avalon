// ============================================================
// modal.js — Ventanas del juego (en lugar de confirm/prompt del navegador).
//
//   const ok = await confirmModal({ title, message, confirmLabel, danger });
//   const choice = await openModal({ title, body, actions: [...] });
//
// openModal devuelve el "value" del botón que se tocó, o null si se cerró.
// ============================================================

const modalEl = document.getElementById('modal');
let modalResolve = null;

function openModal({ title, body = '', actions = [], dismissible = true, tone = '' }) {
  // Si había otra ventana abierta, la cerramos sin respuesta
  if (modalResolve) finishModal(null);

  const buttons = actions.map((a) => `
    <button type="button" class="btn ${a.kind || 'ghost'}" data-modal-value="${a.value}">
      ${a.label}
    </button>`).join('');

  modalEl.className = `modal ${tone}`;
  modalEl.dataset.dismissible = dismissible ? 'yes' : 'no';
  modalEl.innerHTML = `
    <h2 class="modal-title">${title}</h2>
    <div class="modal-body">${body}</div>
    <div class="modal-actions">${buttons}</div>`;

  if (!modalEl.open) modalEl.showModal();
  const first = modalEl.querySelector('[data-modal-value]');
  if (first) first.focus();

  return new Promise((resolve) => { modalResolve = resolve; });
}

function finishModal(value) {
  const resolve = modalResolve;
  modalResolve = null;
  if (modalEl.open) modalEl.close();
  if (resolve) resolve(value);
}

function closeModal() {
  finishModal(null);
}

// Pregunta de sí/no
async function confirmModal({ title, message, confirmLabel = 'Aceptar', cancelLabel = 'Cancelar', danger = false }) {
  const value = await openModal({
    title,
    body: `<p>${message}</p>`,
    tone: danger ? 'danger' : '',
    actions: [
      { label: confirmLabel, value: 'yes', kind: danger ? 'reject' : 'primary' },
      { label: cancelLabel, value: 'no', kind: 'ink' },
    ],
  });
  return value === 'yes';
}

modalEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-modal-value]');
  if (btn) {
    finishModal(btn.dataset.modalValue);
    return;
  }
  // Toque fuera de la ventana = cancelar (si se puede)
  if (e.target === modalEl && modalEl.dataset.dismissible === 'yes') finishModal(null);
});

// Tecla Esc
modalEl.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (modalEl.dataset.dismissible === 'yes') finishModal(null);
});
