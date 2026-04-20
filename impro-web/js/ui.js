// ui.js — helpers DOM, modal, toast

export const $  = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

export function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

/* ---------- SVG helper ---------- */
// Crea un elemento SVG con atributos y opcionalmente texto.
// Uso: svgNS('rect', { x:0, y:0, width:10, height:10, fill:'#f00' })
//      svgNS('text', { x:5, y:5 }, 'Etiqueta')
export function svgNS(tag, attrs = {}, textContent) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    node.setAttribute(k, v === true ? '' : v);
  }
  if (textContent != null) node.textContent = String(textContent);
  return node;
}

/* ---------- Toast ---------- */

let toastRoot;
export function toast(msg, kind = 'info', ms = 2800) {
  toastRoot ||= document.getElementById('toast-root');
  const t = el('div', { class: `toast ${kind === 'info' ? '' : kind}` }, msg);
  toastRoot.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, ms - 300);
  setTimeout(() => t.remove(), ms);
}

/* ---------- Modal ---------- */

let modalRoot;
let activeModal = null;

export function openModal({ title, body, actions, width }) {
  modalRoot ||= document.getElementById('modal-root');
  closeModal();

  const closeBtn = el('button', { class: 'close', type: 'button', 'aria-label': 'Close' }, '×');
  const header   = el('header', {}, el('h2', {}, title || ''), closeBtn);
  const bodyEl   = el('div', { class: 'body' });
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body) bodyEl.append(body);
  const actionsEl = el('div', { class: 'actions' });
  const buttons = [];
  for (const a of (actions || [])) {
    const b = el('button', { class: a.kind || 'secondary', type: 'button' }, a.label);
    b.addEventListener('click', () => a.onClick && a.onClick({ close: closeModal }));
    actionsEl.appendChild(b);
    buttons.push(b);
  }
  const modal = el('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', style: width ? { minWidth: width } : null },
                  header, bodyEl, actionsEl);
  modalRoot.innerHTML = '';
  modalRoot.appendChild(modal);
  modalRoot.setAttribute('aria-hidden', 'false');
  closeBtn.addEventListener('click', closeModal);
  modalRoot.addEventListener('click', backdropClose);
  document.addEventListener('keydown', escClose);
  activeModal = modal;
  setTimeout(() => {
    const f = modal.querySelector('input, select, textarea, button.primary, button');
    f && f.focus();
  }, 30);
  return { close: closeModal, body: bodyEl, buttons };
}

export function closeModal() {
  if (!modalRoot) return;
  modalRoot.setAttribute('aria-hidden', 'true');
  modalRoot.innerHTML = '';
  modalRoot.removeEventListener('click', backdropClose);
  document.removeEventListener('keydown', escClose);
  activeModal = null;
}

function backdropClose(e) { if (e.target === modalRoot) closeModal(); }
function escClose(e) { if (e.key === 'Escape') closeModal(); }

export function confirmDialog(message, { title, okLabel, cancelLabel, danger = false } = {}) {
  const effectiveTitle      = title      ?? 'Confirm';
  const effectiveOkLabel    = okLabel    ?? 'OK';
  const effectiveCancelLabel = cancelLabel ?? 'Cancel';
  return new Promise(resolve => {
    openModal({
      title: effectiveTitle,
      body: el('p', {}, message),
      actions: [
        { label: effectiveCancelLabel, kind: 'secondary', onClick: ({ close }) => { close(); resolve(false); } },
        { label: effectiveOkLabel, kind: danger ? 'danger' : 'primary', onClick: ({ close }) => { close(); resolve(true); } },
      ]
    });
  });
}

export function promptDialog(message, defaultValue = '', { title, okLabel } = {}) {
  const effectiveTitle   = title   ?? 'Enter value';
  const effectiveOkLabel = okLabel ?? 'OK';
  return new Promise(resolve => {
    const input = el('input', { type: 'text', value: defaultValue });
    const wrap = el('div', {},
      el('p', {}, message),
      el('label', { class: 'field' }, input)
    );
    const m = openModal({
      title: effectiveTitle,
      body: wrap,
      actions: [
        { label: 'Cancel', kind: 'secondary', onClick: ({ close }) => { close(); resolve(null); } },
        { label: effectiveOkLabel, kind: 'primary', onClick: ({ close }) => { const v = input.value.trim(); close(); resolve(v || null); } },
      ]
    });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); m.buttons[1].click(); } });
  });
}
