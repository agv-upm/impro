// views/matrix.js — Vista matriz acción × factor

import { el, toast } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { categoriaJuicio, sugerirJuicio } from '../methodology.js';
import { getDefaults } from './defaults.js';

export async function renderMatrix(root, { go }) {
  const file = state.getFile();
  const proj = state.getProject();
  const alt  = state.getAlt();
  const cfg  = await getDefaults(file);

  const acciones = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro && a.codalt === alt.codalt);
  const factores = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);
  const efectos  = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro && e.codalt === alt.codalt);

  const accionesHoja = acciones.filter(a => !acciones.some(x => x.parentId === a.id));
  const factoresHoja = factores.filter(f => !factores.some(x => x.parentId === f.id));

  if (accionesHoja.length === 0 || factoresHoja.length === 0) {
    root.append(el('div', { class: 'panel' },
      el('h2', {}, t('matrix.title')),
      el('p', { class: 'muted' }, t('carac.emptyInventory'))));
    return;
  }

  // Mapeo efectos por (accionId, factorId)
  const efPorCelda = new Map();
  for (const ef of efectos) efPorCelda.set(ef.accionId + ':' + ef.factorId, ef);
  const carPorEf = new Map();
  for (const ef of efectos) {
    const c = await file.get('caracterizaciones', ef.id);
    if (c) carPorEf.set(ef.id, c);
  }

  // Estadísticas
  let nIdent = efectos.length;
  let nValorados = 0, nPos = 0, nNeg = 0;
  for (const ef of efectos) {
    const c = carPorEf.get(ef.id);
    if (c?.importancia != null) {
      nValorados++;
      if (c.importancia > 0) nPos++; else if (c.importancia < 0) nNeg++;
    }
  }

  // Construir tabla
  const thead = el('thead');
  const headRow = el('tr', {},
    el('th', { style: 'position:sticky;left:0;background:var(--panel-2);z-index:2;min-width:200px' }, t('matrix.header')));
  for (const a of accionesHoja) {
    headRow.append(el('th', { class: 'small', style: 'min-width:60px;writing-mode:vertical-rl;transform:rotate(180deg);max-height:140px;text-align:left' },
      `${a.codigo || ''} · ${a.nombre}`));
  }
  headRow.append(el('th', { style: 'background:var(--accent-soft);min-width:80px' }, 'Σ Factor'));
  thead.append(headRow);

  const tbody = el('tbody');
  // Acumuladores por columna
  const sumPorAccion = new Map();
  for (const a of accionesHoja) sumPorAccion.set(a.id, { sum: 0, count: 0 });

  for (const f of factoresHoja) {
    const tr = el('tr', {},
      el('td', { class: 'small', style: 'position:sticky;left:0;background:#fff;z-index:1;font-weight:500' },
        `${f.codigo || ''} · ${f.nombre}`));
    let sumFila = 0, countFila = 0;
    for (const a of accionesHoja) {
      const ef = efPorCelda.get(a.id + ':' + f.id);
      const cell = el('td', { class: 'small', style: 'text-align:center;padding:2px;cursor:pointer' });
      if (ef) {
        const car = carPorEf.get(ef.id);
        const imp = car?.importancia;
        const tipoTag = ef.tipoValoracion === 'cuantitativa' ? '📐' : ef.tipoValoracion === 'cualitativa' ? '📊' : '✎';
        let cls = '', txt = tipoTag;
        if (imp != null) {
          txt = imp.toFixed(1);
          const sug = sugerirJuicio(imp, cfg.umbralesJuicio, car);
          const cat = categoriaJuicio(sug);
          if (cat) cls = cat.className;
          sumFila += imp; countFila++;
          const acc = sumPorAccion.get(a.id);
          acc.sum += imp; acc.count++;
        } else {
          cls = 'muted';
        }
        cell.className = 'small ' + cls;
        cell.style.background = imp != null ? (imp < 0 ? 'rgba(220,38,38,0.08)' : imp > 0 ? 'rgba(21,128,61,0.08)' : '') : '';
        cell.style.fontWeight = '600';
        cell.title = L(
          `${a.nombre} × ${f.nombre}\nTipo: ${ef.tipoValoracion}\nImportancia: ${imp != null ? imp.toFixed(2) : '—'}\n(click para editar)`,
          `${a.nombre} × ${f.nombre}\nType: ${ef.tipoValoracion}\nImportance: ${imp != null ? imp.toFixed(2) : '—'}\n(click to edit)`);
        cell.append(txt);
      } else {
        cell.append(el('span', { class: 'muted', style: 'opacity:0.3' }, '·'));
        cell.title = L(
          `${a.nombre} × ${f.nombre}\n(click para identificar efecto)`,
          `${a.nombre} × ${f.nombre}\n(click to identify effect)`);
      }
      cell.addEventListener('click', () => irACaracterizacion(a.id, f.id, go));
      tr.append(cell);
    }
    // Suma por fila
    tr.append(el('td', { class: 'small', style: 'background:var(--accent-soft);text-align:right;font-weight:700' },
      countFila > 0 ? sumFila.toFixed(1) : '—'));
    tbody.append(tr);
  }

  // Fila de sumas por columna
  const sumRow = el('tr', { style: 'background:var(--accent-soft);font-weight:700' },
    el('td', { class: 'small', style: 'position:sticky;left:0;background:var(--accent-soft);z-index:1' }, L('Σ Acción', 'Σ Action')));
  let totalGen = 0, countGen = 0;
  for (const a of accionesHoja) {
    const acc = sumPorAccion.get(a.id);
    sumRow.append(el('td', { class: 'small', style: 'text-align:center' },
      acc.count > 0 ? acc.sum.toFixed(1) : '—'));
    totalGen += acc.sum; countGen += acc.count;
  }
  sumRow.append(el('td', { class: 'small', style: 'text-align:right;background:var(--accent);color:#fff' },
    countGen > 0 ? totalGen.toFixed(1) : '—'));
  tbody.append(sumRow);

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('matrix.title')),
      el('p', { class: 'small muted' },
        t('matrix.summary', { na: accionesHoja.length, nf: factoresHoja.length, ne: nIdent }),
        ' ',
        t('matrix.summaryMore', { v: nValorados, p: nPos, n: nNeg })),
      el('p', { class: 'small muted' }, t('matrix.hint'))),
    el('div', { class: 'panel', style: 'overflow:auto;max-width:100%' },
      el('table', { class: 'grid', style: 'font-size:11px;border-collapse:collapse' }, thead, tbody)));
}

function irACaracterizacion(accionId, factorId, go) {
  // Guardar selección y navegar
  window.__matrixGoto = { accionId, factorId };
  go('caracterization');
}
