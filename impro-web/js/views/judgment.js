// views/judgment.js — Juicio + medidas correctoras estructuradas

import { el, toast, openModal } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { CATEGORIAS_JUICIO, sugerirJuicio, categoriaJuicio, TIPOS_MEDIDA, EFICACIA_MEDIDA } from '../methodology.js';
import { getDefaults } from './defaults.js';

export async function renderJudgment(root, { go }) {
  const file = state.getFile();
  const proj = state.getProject();
  const alt  = state.getAlt();
  const cfg  = await getDefaults(file);

  const efectos   = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro && e.codalt === alt.codalt);
  const acciones  = await file.getAll('acciones');
  const factores  = await file.getAll('factores');

  if (efectos.length === 0) {
    root.append(el('div', { class: 'panel' },
      el('h2', {}, t('judg.title')),
      el('p', { class: 'muted' }, t('carac.alreadyId') + '. ',
        el('a', { href: '#', onclick: e => { e.preventDefault(); go('caracterization'); } }, t('carac.identify')))));
    return;
  }

  const tbody = el('tbody');

  for (const ef of efectos) {
    const accion = acciones.find(a => a.id === ef.accionId);
    const factor = factores.find(f => f.id === ef.factorId);
    const car = await file.get('caracterizaciones', ef.id);
    let juic = (await file.get('juicios', ef.id)) || { efectoId: ef.id, categoria: null, justificacion: '', medidas: [] };
    // Migración de medidaCorrectora (string) → medidas (array)
    if (juic.medidaCorrectora && (!juic.medidas || juic.medidas.length === 0)) {
      juic.medidas = [{ tipo: 'correctora', descripcion: juic.medidaCorrectora, objetivo: '', coste: '', eficacia: 'media', responsable: '' }];
    }
    if (!juic.medidas) juic.medidas = [];

    const magnitud = car?.magnitud;
    const incidencia = car?.incidencia;
    const importancia = car?.importancia;

    const sugerida = sugerirJuicio(importancia, cfg.umbralesJuicio, car);
    if (!juic.categoria && sugerida) juic.categoria = sugerida;

    const tipoTag = ef.tipoValoracion === 'cuantitativa' ? '📐' : ef.tipoValoracion === 'cualitativa' ? '📊' : '✎';

    const sel = el('select', { onchange: async e => {
      juic.categoria = e.target.value || null;
      await file.put('juicios', juic);
      celCat.innerHTML = ''; celCat.append(badge(juic.categoria));
    } });
    sel.append(el('option', { value: '' }, L('— sin juicio —', '— no judgment —')));
    for (const c of CATEGORIAS_JUICIO) sel.append(el('option', { value: c.value, selected: juic.categoria === c.value }, c.label));

    const celCat = el('td', {}, badge(juic.categoria));

    const fmtNum = (v, dec) => v != null ? (typeof v === 'number' ? v.toFixed(dec) : v) : '—';
    const colorNum = (v) => v != null && typeof v === 'number' ? (v < 0 ? 'color:var(--danger)' : v > 0 ? 'color:var(--positive)' : '') : '';

    const celMedidas = el('td', {});
    function refreshMedidasCell() {
      celMedidas.innerHTML = '';
      const n = juic.medidas.length;
      celMedidas.append(
        el('span', { class: 'small', style: 'margin-right:6px' }, n === 0
          ? el('span', { class: 'muted' }, L('sin medidas', 'no measures'))
          : L(`${n} medida${n>1?'s':''}`, `${n} measure${n>1?'s':''}`)),
        el('button', { class: 'secondary', style: 'padding:2px 8px;font-size:11px',
          onclick: () => abrirEditorMedidas(file, ef, juic, refreshMedidasCell) }, L('✎ Editar', '✎ Edit'))
      );
    }
    refreshMedidasCell();

    const row = el('tr', {},
      el('td', { class: 'small' }, `${tipoTag} ${accion?.codigo || '?'} → ${factor?.codigo || '?'}`),
      el('td', {}, factor?.nombre || ''),
      el('td', { style: `text-align:right;${colorNum(magnitud)}` }, fmtNum(magnitud != null ? magnitud * 100 : null, 1)),
      el('td', { style: 'text-align:right' }, fmtNum(incidencia, 3)),
      el('td', { style: `text-align:right;font-weight:700;${colorNum(importancia)}` }, fmtNum(importancia, 2)),
      el('td', { class: 'small muted' }, sugerida ? CATEGORIAS_JUICIO.find(c => c.value === sugerida)?.label : '—'),
      celCat,
      el('td', {}, sel),
      celMedidas);
    tbody.append(row);

    if (!await file.get('juicios', ef.id) && juic.categoria) {
      await file.put('juicios', juic);
    }
  }

  root.append(el('div', { class: 'panel' },
    el('h2', {}, t('judg.title')),
    el('p', { class: 'small muted' }, t('carac.model')),
    el('div', { class: 'toolbar' },
      el('button', { class: 'secondary', onclick: () => go('caracterization') }, '« ' + t('carac.title').replace(/^.+?\s/, '')),
      el('button', { class: 'primary', onclick: () => go('report') }, t('menu.report').replace(/…/, ' »'))),
    el('table', { class: 'grid' },
      el('thead', {}, el('tr', {},
        el('th', {}, t('judg.col.effect')),
        el('th', {}, t('word.factor')),
        el('th', {}, t('judg.col.magnitude')),
        el('th', {}, t('judg.col.incidence')),
        el('th', {}, t('judg.col.importance')),
        el('th', {}, t('judg.col.suggested')),
        el('th', {}, t('judg.col.assigned')),
        el('th', { style: 'width:110px' }, 'Override'),
        el('th', { style: 'width:170px' }, t('judg.col.measures')))),
      tbody)));
}

function badge(value) {
  const c = categoriaJuicio(value);
  if (!c) return el('span', { class: 'muted small' }, '—');
  return el('span', { class: c.className }, c.label);
}

// ═══════════════════════════════════════════════════════════
// EDITOR DE MEDIDAS CORRECTORAS
// ═══════════════════════════════════════════════════════════
function abrirEditorMedidas(file, ef, juic, onDone) {
  const body = el('div');
  const list = el('div');

  function refreshList() {
    list.innerHTML = '';
    if (juic.medidas.length === 0) {
      list.append(el('p', { class: 'muted small' }, L('No hay medidas. Pulse «➕ Añadir medida».', 'No measures. Press "➕ Add measure".')));
    } else {
      juic.medidas.forEach((m, i) => {
        list.append(renderMedida(m, i));
      });
    }
  }

  function renderMedida(m, idx) {
    const inDesc = el('textarea', { value: m.descripcion || '', oninput: e => m.descripcion = e.target.value, style: 'min-height:50px' });
    const inObj  = el('input', { type: 'text', value: m.objetivo || '', oninput: e => m.objetivo = e.target.value });
    const inCoste = el('input', { type: 'text', value: m.coste || '', placeholder: L('p.ej. 15.000 €', 'e.g. 15,000 €'), oninput: e => m.coste = e.target.value });
    const inResp = el('input', { type: 'text', value: m.responsable || '', placeholder: L('p.ej. Contratista', 'e.g. Contractor'), oninput: e => m.responsable = e.target.value });
    const selTipo = el('select', { onchange: e => m.tipo = e.target.value },
      ...TIPOS_MEDIDA.map(ti => el('option', { value: ti.value, selected: m.tipo === ti.value }, ti.label)));
    const selEf = el('select', { onchange: e => m.eficacia = e.target.value },
      el('option', { value: '' }, L('— sin estimar —', '— not estimated —')),
      ...EFICACIA_MEDIDA.map(ef => el('option', { value: ef.value, selected: m.eficacia === ef.value }, ef.label)));
    const btnDel = el('button', { class: 'danger', style: 'padding:2px 10px',
      onclick: () => { juic.medidas.splice(idx, 1); refreshList(); } }, '×');

    return el('div', { class: 'panel', style: 'margin-bottom:10px;background:var(--panel-2)' },
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px' },
        el('strong', {}, '#' + (idx + 1) + L(' — Medida', ' — Measure')),
        btnDel),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Tipo', 'Type')), selTipo),
        el('label', { class: 'field' }, el('span', {}, L('Eficacia esperada', 'Expected effectiveness')), selEf)),
      el('label', { class: 'field' }, el('span', {}, L('Descripción de la medida *', 'Measure description *')), inDesc),
      el('label', { class: 'field' }, el('span', {}, L('Objetivo', 'Objective')), inObj),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Coste estimado', 'Estimated cost')), inCoste),
        el('label', { class: 'field' }, el('span', {}, L('Responsable de aplicación', 'Responsible for implementation')), inResp)));
  }

  body.append(
    el('div', { class: 'toolbar' },
      el('button', { class: 'primary', onclick: () => {
        juic.medidas.push({ tipo: 'correctora', descripcion: '', objetivo: '', coste: '', eficacia: 'media', responsable: '' });
        refreshList();
      } }, L('➕ Añadir medida', '➕ Add measure')),
      el('button', { class: 'secondary', onclick: () => abrirSugerenciaMedidas(juic, refreshList) }, L('📚 Sugerir medidas tipo…', '📚 Suggest standard measures…'))),
    list);

  refreshList();

  openModal({
    title: L('Medidas correctoras del efecto', 'Mitigation measures for this effect'),
    body,
    width: '700px',
    actions: [
      { label: L('Cancelar', 'Cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: L('Guardar', 'Save'), kind: 'primary', onClick: async ({ close }) => {
        // Limpiar las medidas vacías (sin descripción)
        juic.medidas = juic.medidas.filter(m => (m.descripcion || '').trim() !== '');
        delete juic.medidaCorrectora; // limpiar legacy
        await file.put('juicios', juic);
        toast(L('Medidas guardadas.', 'Measures saved.'));
        close();
        onDone();
      } },
    ],
  });
}

// ═══════════════════════════════════════════════════════════
// BIBLIOTECA DE MEDIDAS CORRECTORAS TIPO
// ═══════════════════════════════════════════════════════════
let MEDIDAS_TIPO_CACHE = null;
async function loadMedidasTipo() {
  if (MEDIDAS_TIPO_CACHE) return MEDIDAS_TIPO_CACHE;
  try { const r = await fetch('data/medidas-tipo.json'); MEDIDAS_TIPO_CACHE = await r.json(); }
  catch (e) { MEDIDAS_TIPO_CACHE = { medidas: [] }; }
  return MEDIDAS_TIPO_CACHE;
}

const TEMAS_MEDIDAS = [
  { value: 'aire', label: '💨 Aire' },
  { value: 'ruido', label: '🔊 Ruido' },
  { value: 'suelo', label: '🟤 Suelo' },
  { value: 'agua', label: '💧 Agua' },
  { value: 'vegetacion', label: '🌿 Vegetación' },
  { value: 'fauna', label: '🦌 Fauna' },
  { value: 'paisaje', label: '🏞️ Paisaje' },
  { value: 'residuos', label: '🗑️ Residuos' },
  { value: 'patrimonio', label: '🏛️ Patrimonio' },
  { value: 'social', label: '👥 Social' },
  { value: 'general', label: '⚙️ General' },
];

async function abrirSugerenciaMedidas(juic, onDone) {
  const data = await loadMedidasTipo();
  const list = el('div', { style: 'max-height:500px;overflow:auto' });
  const filterInput = el('input', { type: 'text', placeholder: L('Filtrar por palabras…', 'Filter by keywords…') });
  let temaFilter = '';
  const temaSel = el('select', { onchange: e => { temaFilter = e.target.value; redraw(); } });
  temaSel.append(el('option', { value: '' }, L('Todos los temas', 'All topics')));
  for (const tm of TEMAS_MEDIDAS) temaSel.append(el('option', { value: tm.value }, tm.label));

  function redraw() {
    list.innerHTML = '';
    const q = filterInput.value.toLowerCase().trim();
    const items = (data.medidas || []).filter(m => {
      if (temaFilter && m.tema !== temaFilter) return false;
      if (!q) return true;
      const s = (m.descripcion + ' ' + m.objetivo + ' ' + m.tema + ' ' + m.tipo + ' ' + (m.responsable || '')).toLowerCase();
      return q.split(/\s+/).every(w => s.includes(w));
    });
    if (items.length === 0) {
      list.append(el('p', { class: 'muted small', style: 'text-align:center;padding:20px' }, L('Ninguna medida coincide con los filtros.', 'No measure matches the current filters.')));
      return;
    }
    for (const m of items) {
      const temaLabel = TEMAS_MEDIDAS.find(x => x.value === m.tema)?.label || m.tema;
      const row = el('div', {
        style: 'padding:10px 12px;border:1px solid var(--border-2);border-radius:6px;margin-bottom:6px;background:var(--panel-2);cursor:pointer',
        onmouseenter: (ev) => ev.currentTarget.style.background = 'var(--impro-turquesa-soft)',
        onmouseleave: (ev) => ev.currentTarget.style.background = 'var(--panel-2)',
        onclick: () => {
          juic.medidas.push(Object.assign({ coste: '', responsable: '' }, m));
          onDone();
          toast(L('Medida añadida: ', 'Measure added: ') + m.descripcion.substring(0, 50) + '…');
        },
      },
        el('div', {},
          el('span', { class: 'tag', style: 'margin-right:6px;font-size:10px' }, temaLabel),
          el('span', { class: 'tag', style: 'margin-right:6px;font-size:10px;background:var(--melissa-gris-soft)' }, m.tipo),
          el('strong', {}, m.descripcion)),
        m.objetivo ? el('div', { class: 'small muted', style: 'margin-top:4px' }, '🎯 ' + m.objetivo) : null,
        el('div', { class: 'small muted', style: 'margin-top:2px' },
          L(`Eficacia: ${m.eficacia || '—'} · Responsable típico: ${m.responsable || '—'}`,
            `Effectiveness: ${m.eficacia || '—'} · Typical responsible party: ${m.responsable || '—'}`)));
      list.append(row);
    }
  }
  filterInput.addEventListener('input', redraw);
  redraw();

  openModal({
    title: L('📚 Biblioteca de medidas correctoras tipo', '📚 Library of standard mitigation measures'),
    body: el('div', {},
      el('p', { class: 'small muted' },
        L('Haga clic en una medida para añadirla al efecto. Podrá editarla después. ' + data.medidas.length + ' medidas disponibles.',
          'Click a measure to add it to the effect. You can edit it afterwards. ' + data.medidas.length + ' measures available.')),
      el('div', { class: 'row', style: 'margin-bottom:12px' },
        el('label', { class: 'field' }, el('span', {}, L('Filtrar por tema', 'Filter by topic')), temaSel),
        el('label', { class: 'field' }, el('span', {}, L('Buscar por palabras', 'Search by keywords')), filterInput)),
      list),
    width: '800px',
    actions: [{ label: L('Cerrar', 'Close'), kind: 'primary', onClick: ({ close }) => close() }],
  });
}
