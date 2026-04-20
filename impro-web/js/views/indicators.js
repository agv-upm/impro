// views/indicators.js — Gestión de indicadores y funciones de transformación

import { el, toast, openModal, confirmDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { INDICADORES, getCustomIndicadores, getAllIndicadores, getImpro3Indicadores, loadCustomIndicadoresFromFile, loadIndicadoresImpro3 } from '../methodology.js';
import { setPendingIndicator } from './indicator-editor.js';

export async function renderIndicators(root, { go }) {
  const file = state.getFile();
  if (!file) {
    root.append(el('div', { class: 'panel' },
      el('h2', {}, L('📊 Catálogo de indicadores', '📊 Indicator catalogue')),
      el('p', { class: 'muted' }, L('Abra un fichero primero.', 'Open a file first.'))));
    return;
  }
  await loadCustomIndicadoresFromFile(file);
  await loadIndicadoresImpro3();
  await render(root, file, go);
}

// Estado del filtro persistente entre renders
const filterState = { source: 'all', factor: '', query: '', limit: 100 };

async function render(root, file, go) {
  root.innerHTML = '';
  const custom = getCustomIndicadores();
  const builtIn = INDICADORES;
  const impro3 = getImpro3Indicadores();
  const all = [...custom, ...builtIn, ...impro3];

  // Lista única de factores para el filtro
  const factoresSet = new Set();
  for (const i of all) if (i.factor) factoresSet.add(i.factor);
  const factoresList = Array.from(factoresSet).sort();

  // Cabecera con contadores y botones
  const cabecera = el('div', { class: 'panel' },
    el('h2', {}, t('indic.title')),
    el('p', { class: 'muted small' },
      t('indic.totalHdr', { n: all.length }),
      el('span', { class: 'tag', style: 'background:var(--accent);color:#fff;margin-right:4px' }, '✨ CUSTOM ' + custom.length),
      el('span', { class: 'tag', style: 'margin-right:4px' }, '🔹 BUILT-IN ' + builtIn.length),
      el('span', { class: 'tag', style: 'background:#f3e5c1;color:#5c3a10;margin-right:4px' }, '📦 IMPRO3 ' + impro3.length),
      ' ' + t('indic.custom')),
    el('div', { class: 'toolbar' },
      el('button', { class: 'primary', onclick: () => { setPendingIndicator(null, 'new'); go('indicatorEditor'); } }, t('indic.newBtn'))));

  // Filtros
  const inQuery = el('input', { type: 'text', placeholder: t('indic.search'),
    value: filterState.query, oninput: e => { filterState.query = e.target.value; refreshTable(); } });

  const selSource = el('select', { onchange: e => { filterState.source = e.target.value; refreshTable(); } },
    el('option', { value: 'all', selected: filterState.source === 'all' }, `${t('indic.filter.all')} (${all.length})`),
    el('option', { value: 'custom', selected: filterState.source === 'custom' }, `✨ CUSTOM (${custom.length})`),
    el('option', { value: 'builtin', selected: filterState.source === 'builtin' }, `🔹 BUILT-IN (${builtIn.length})`),
    el('option', { value: 'impro3', selected: filterState.source === 'impro3' }, `📦 IMPRO3 (${impro3.length})`));

  const selFactor = el('select', { onchange: e => { filterState.factor = e.target.value; refreshTable(); } });
  selFactor.append(el('option', { value: '' }, t('indic.filter.anyFactor') + ' (' + factoresList.length + ')'));
  for (const f of factoresList) {
    selFactor.append(el('option', { value: f, selected: filterState.factor === f }, f));
  }

  const filtros = el('div', { class: 'panel' },
    el('h3', { style: 'margin-top:0' }, '🔍 ' + t('indic.filter.header')),
    el('div', { class: 'row' },
      el('label', { class: 'field' }, el('span', {}, t('indic.filter.source')), selSource),
      el('label', { class: 'field' }, el('span', {}, t('indic.filter.factor')), selFactor),
      el('label', { class: 'field', style: 'flex:2' }, el('span', {}, t('indic.filter.search')), inQuery)));

  const tablePanel = el('div', { class: 'panel' });

  function filtrarIndicadores() {
    let items = all;
    if (filterState.source === 'custom') items = custom;
    else if (filterState.source === 'builtin') items = builtIn;
    else if (filterState.source === 'impro3') items = impro3;
    if (filterState.factor) items = items.filter(i => i.factor === filterState.factor);
    if (filterState.query) {
      const words = filterState.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
      items = items.filter(i => {
        const hay = (i.code + ' ' + i.name + ' ' + (i.unit || '') + ' ' + (i.factor || '') + ' ' + (i.description || '')).toLowerCase();
        return words.every(w => hay.includes(w));
      });
    }
    return items;
  }

  function refreshTable() {
    const items = filtrarIndicadores();
    tablePanel.innerHTML = '';

    const stats = el('p', { class: 'small muted', style: 'margin:0 0 10px' },
      L(`Mostrando ${Math.min(items.length, filterState.limit)} de ${items.length} indicadores`,
        `Showing ${Math.min(items.length, filterState.limit)} of ${items.length} indicators`)
      + (items.length > filterState.limit
          ? L('. Use los filtros para acotar, o pulse «Mostrar más» al final.',
              '. Narrow the filters, or press “Show more” at the end.')
          : '.'));
    tablePanel.append(stats);

    const tbody = el('tbody');
    for (let i = 0; i < Math.min(items.length, filterState.limit); i++) {
      const ind = items[i];
      const srcBadge = ind.custom
        ? el('span', { class: 'tag', style: 'background:var(--accent);color:#fff' }, '✨ CUSTOM')
        : ind.source === 'impro3'
          ? el('span', { class: 'tag', style: 'background:#f3e5c1;color:#5c3a10' }, '📦 IMPRO3')
          : el('span', { class: 'tag' }, '🔹 BUILT-IN');
      const tr = el('tr', {},
        el('td', {}, srcBadge),
        el('td', { class: 'small' }, ind.code),
        el('td', {}, ind.name),
        el('td', { class: 'small' }, ind.factor),
        el('td', { class: 'small muted' }, ind.unit),
        el('td', { class: 'small muted' }, `${ind.min} – ${ind.max}`),
        el('td', { class: 'small' }, `${(ind.points || []).length} pts` + (ind.curveType === 'curve' ? ' · curva' : '')),
        el('td', {},
          el('button', { class: 'secondary', onclick: () => { setPendingIndicator(ind, ind.custom ? 'edit' : 'duplicate'); go('indicatorEditor'); } },
            ind.custom ? t('indic.edit') : t('indic.duplicate')),
          ' ',
          ind.custom ? el('button', { class: 'danger', onclick: async () => {
            if (!await confirmDialog(
                  L(`¿Eliminar el indicador «${ind.code}»?`, `Delete indicator “${ind.code}”?`),
                  { danger: true, okLabel: t('btn.delete') })) return;
            await file.del('indicadores', ind.code);
            await loadCustomIndicadoresFromFile(file);
            render(root, file, go);
            toast(L('Indicador eliminado.', 'Indicator deleted.'));
          } }, t('indic.delete')) : ''));
      tbody.append(tr);
    }
    tablePanel.append(el('table', { class: 'grid' },
      el('thead', {}, el('tr', {},
        el('th', {}, t('indic.col.origin')),
        el('th', {}, t('indic.col.code')),
        el('th', {}, t('indic.col.name')),
        el('th', {}, t('indic.col.factor')),
        el('th', {}, t('indic.col.unit')),
        el('th', {}, t('indic.col.range')),
        el('th', {}, t('indic.col.func')),
        el('th', {}, t('indic.col.actions')))),
      tbody));

    if (items.length > filterState.limit) {
      tablePanel.append(el('div', { class: 'toolbar', style: 'justify-content:center;margin-top:10px' },
        el('button', { class: 'secondary', onclick: () => { filterState.limit += 200; refreshTable(); } },
          t('indic.showMore', { n: items.length - filterState.limit }))));
    }
  }

  root.append(cabecera, filtros, tablePanel);
  refreshTable();
}
