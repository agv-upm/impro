// views/incompatibilities.js — Gestión de incompatibilidades

import { el, toast, openModal, confirmDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
import * as state from '../state.js';
import { TIPOS_INCOMPATIBILIDAD, SEVERIDAD_INCOMPATIBILIDAD } from '../methodology.js';

const L = (es, en) => lang === 'en' ? en : es;

export async function renderIncompatibilities(root, { go }) {
  await render(root, { go });
}

async function render(root, { go }) {
  root.innerHTML = '';
  const file = state.getFile();
  const proj = state.getProject();
  const acciones = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro);
  const factores = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);
  const incomps  = (await file.getAll('incompatibilidades')).filter(i => i.codpro === proj.codpro);

  const tbody = el('tbody');
  if (incomps.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: 6, class: 'muted', style: 'text-align:center;padding:20px' },
      L('No hay incompatibilidades definidas. Pulse «Nueva incompatibilidad» para empezar.',
        'No incompatibilities defined. Press "New incompatibility" to start.'))));
  } else {
    for (const ic of incomps) {
      const a = resolveItem(ic.itemId1Type, ic.itemId1, acciones, factores);
      const b = resolveItem(ic.itemId2Type, ic.itemId2, acciones, factores);
      const sev = SEVERIDAD_INCOMPATIBILIDAD.find(s => s.value === ic.severidad);
      const tipo = TIPOS_INCOMPATIBILIDAD.find(x => x.value === ic.tipo);
      tbody.append(el('tr', {},
        el('td', {}, tipo?.label || ic.tipo),
        el('td', {}, a),
        el('td', { style: 'text-align:center' }, '⟷'),
        el('td', {}, b),
        el('td', {}, el('span', { style: `color:${sev?.color || '#888'};font-weight:600` }, sev?.label || ic.severidad)),
        el('td', { class: 'small' }, ic.descripcion || ''),
        el('td', {},
          el('button', { class: 'secondary', onclick: () => openEditor(file, proj, acciones, factores, ic, () => render(root, { go })) }, L('Editar', 'Edit')),
          ' ',
          el('button', { class: 'danger', onclick: async () => {
            if (await confirmDialog(L('¿Eliminar esta incompatibilidad?', 'Delete this incompatibility?'), { danger: true, okLabel: t('btn.delete') })) {
              await file.del('incompatibilidades', ic.id);
              render(root, { go });
              toast(L('Incompatibilidad eliminada.', 'Incompatibility deleted.'));
            }
          } }, t('btn.delete')))));
    }
  }

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('incomp.title')),
      el('p', { class: 'muted small' },
        L('Defina pares de acciones, factores o cruces que sean incompatibles entre sí (no deberían coexistir en una misma alternativa). El informe avisará si se detectan en alguna alternativa.',
          'Define pairs of actions, factors or crossings that are mutually incompatible (they should not coexist in the same alternative). The report will warn if any are detected.')),
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: () => openEditor(file, proj, acciones, factores, null, () => render(root, { go })) },
          L('➕ Nueva incompatibilidad', '➕ New incompatibility')))),
    el('div', { class: 'panel' },
      el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', {}, L('Tipo', 'Type')),
          el('th', {}, L('Elemento A', 'Element A')),
          el('th', { style: 'width:30px' }, ''),
          el('th', {}, L('Elemento B', 'Element B')),
          el('th', {}, L('Severidad', 'Severity')),
          el('th', {}, L('Descripción', 'Description')),
          el('th', { style: 'width:170px' }, L('Acciones', 'Actions')))),
        tbody)));
}

function resolveItem(type, id, acciones, factores) {
  if (type === 'accion') {
    const a = acciones.find(x => x.id === id);
    return a ? `🛠️ ${a.codigo || ''} ${a.nombre}` : '?';
  }
  if (type === 'factor') {
    const f = factores.find(x => x.id === id);
    return f ? `🌳 ${f.codigo || ''} ${f.nombre}` : '?';
  }
  return '?';
}

function openEditor(file, proj, acciones, factores, existing, onDone) {
  const data = existing ? Object.assign({}, existing) : {
    codpro: proj.codpro, tipo: 'accion-accion',
    itemId1Type: 'accion', itemId1: null,
    itemId2Type: 'accion', itemId2: null,
    severidad: 'conflicto', descripcion: ''
  };

  const inTipo = el('select', { onchange: e => {
    data.tipo = e.target.value;
    const [t1, t2] = data.tipo.split('-');
    data.itemId1Type = t1; data.itemId2Type = t2;
    data.itemId1 = null; data.itemId2 = null;
    refreshSelects();
  } });
  for (const ti of TIPOS_INCOMPATIBILIDAD) inTipo.append(el('option', { value: ti.value, selected: data.tipo === ti.value }, ti.label));

  const slot1 = el('div'), slot2 = el('div');

  function refreshSelects() {
    slot1.innerHTML = ''; slot2.innerHTML = '';
    slot1.append(buildItemSelect(data.itemId1Type, data.itemId1, acciones, factores, v => data.itemId1 = v));
    slot2.append(buildItemSelect(data.itemId2Type, data.itemId2, acciones, factores, v => data.itemId2 = v));
  }
  refreshSelects();

  const inSev = el('select', { onchange: e => data.severidad = e.target.value });
  for (const s of SEVERIDAD_INCOMPATIBILIDAD) inSev.append(el('option', { value: s.value, selected: data.severidad === s.value }, s.label));

  const inDesc = el('textarea', { value: data.descripcion, oninput: e => data.descripcion = e.target.value });

  openModal({
    title: existing ? L('Editar incompatibilidad', 'Edit incompatibility') : L('Nueva incompatibilidad', 'New incompatibility'),
    body: el('div', {},
      el('label', { class: 'field' }, el('span', {}, L('Tipo de incompatibilidad', 'Incompatibility type')), inTipo),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Elemento A', 'Element A')), slot1),
        el('label', { class: 'field' }, el('span', {}, L('Elemento B', 'Element B')), slot2)),
      el('label', { class: 'field' }, el('span', {}, L('Severidad', 'Severity')), inSev),
      el('label', { class: 'field' }, el('span', {}, L('Descripción', 'Description')), inDesc)),
    width: '700px',
    actions: [
      { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: t('btn.save'), kind: 'primary', onClick: async ({ close }) => {
        if (!data.itemId1 || !data.itemId2) { toast(L('Seleccione los dos elementos.', 'Select both elements.'), 'error'); return; }
        if (data.itemId1 === data.itemId2 && data.itemId1Type === data.itemId2Type) { toast(L('Los dos elementos deben ser distintos.', 'The two elements must be different.'), 'error'); return; }
        await file.put('incompatibilidades', data);
        close(); onDone();
        toast(L('Incompatibilidad guardada.', 'Incompatibility saved.'));
      } },
    ],
  });
}

function buildItemSelect(type, currentId, acciones, factores, onChange) {
  const sel = el('select', { onchange: e => onChange(Number(e.target.value)) });
  sel.append(el('option', { value: '' }, L('— Seleccione —', '— Select —')));
  const items = type === 'accion' ? acciones : factores;
  for (const it of items) {
    sel.append(el('option', { value: it.id, selected: it.id === currentId }, `${it.codigo || ''} · ${it.nombre}`));
  }
  return sel;
}
