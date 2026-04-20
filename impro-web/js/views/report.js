// views/report.js — Informe HTML imprimible + comparación de alternativas
// + análisis de sensibilidad + análisis de confianza + cabeceras personalizables + export TXT

import { el, toast, svgNS } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import { esFree, textoMarcaAgua } from '../licensing.js';
import { guardarComo } from '../filesystem.js';
import * as state from '../state.js';
import {
  CATEGORIAS_JUICIO, categoriaJuicio,
  agregarConSolapamiento, TIPOS_SOLAPAMIENTO,
  TIPOS_MEDIDA,
  clasificarEfecto, filtrarPorAgregacion, aplicarSensibilidad,
  sugerirJuicio,
  FASES_PROYECTO, SEVERIDAD_INCOMPATIBILIDAD,
} from '../methodology.js';
import { getDefaults } from './defaults.js';

export async function renderReport(root, { go }) {
  const file = state.getFile();
  const proj = state.getProject();
  const cfg  = await getDefaults(file);

  const alternativas = (await file.getAll('alternativas')).filter(a => a.codpro === proj.codpro);
  const acciones     = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro);
  const factores     = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);
  const efectosAll   = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro);

  const factoresHoja = factores.filter(f => !factores.some(x => x.parentId === f.id));

  // Toolbar
  const sec = el('section', { class: 'panel', style: { background: '#fff' } });
  // Selector de formato de informe
  const formatoSel = el('select', { style: 'padding:6px 10px;border:1px solid var(--border);border-radius:6px',
    onchange: async (e) => {
      const nuevoFormato = e.target.value;
      window.__reportFormato = nuevoFormato;
      root.innerHTML = '';
      renderReport(root, { go });
    } },
    el('option', { value: 'completo',  selected: (window.__reportFormato || 'completo') === 'completo' },  L('📄 Completo (todas las secciones)', '📄 Full (all sections)')),
    el('option', { value: 'ejecutivo', selected: window.__reportFormato === 'ejecutivo' }, L('📊 Resumido ejecutivo', '📊 Executive summary')),
    el('option', { value: 'alternativa', selected: window.__reportFormato === 'alternativa' }, L('🔀 Por alternativa (una por página)', '🔀 By alternative (one per page)')));

  const formatoActual = window.__reportFormato || 'completo';

  const isEN = (typeof IMPRO5_LANG !== 'undefined' && IMPRO5_LANG === 'en');

  sec.append(el('div', { class: 'toolbar no-print' },
    el('label', { class: 'small muted', style: 'align-self:center;margin-right:4px' }, t('report.format')),
    formatoSel,
    el('button', { class: 'primary', onclick: () => window.print() }, t('btn.print')),
    el('button', { class: 'secondary', onclick: () => exportToWord(sec, proj) }, t('btn.exportWord')),
    el('button', { class: 'secondary', onclick: () => go('judgment') }, isEN ? '« Back to judgment' : '« Volver a juicio')));

  // Neutral academic header for the EN open-access build.
  const neutralHeader = el('div', { style: 'border-bottom:3px solid var(--impro-turquesa);padding-bottom:12px;margin-bottom:18px' });
  neutralHeader.append(el('div', { style: 'font-weight:700;letter-spacing:.5px;color:var(--melissa-gris-2);font-size:16px' }, 'Environmental Impact Study'));
  neutralHeader.append(el('div', { class: 'small muted', style: 'margin-top:2px' }, 'Report generated with Impro — academic review build'));
  if (cfg.consultora) {
    neutralHeader.append(el('div', { class: 'small muted', style: 'text-align:right;margin-top:4px' }, cfg.consultora));
  }
  sec.append(neutralHeader);

  // ── Cabecera personalizada adicional ──
  if (cfg.cabeceraInforme) {
    sec.append(el('div', { class: 'small', style: 'border-bottom:1px solid #ccc;padding:8px 0;margin-bottom:14px;white-space:pre-wrap' }, cfg.cabeceraInforme));
  }

  // Report header
  sec.append(el('h1', {}, L(`Estudio de Impacto Ambiental — ${proj.codpro}`, `Environmental Impact Study — ${proj.codpro}`)));
  if (proj.titulo) sec.append(el('h2', {}, proj.titulo));

  // ── Ficha ──
  const ficha = el('table', { class: 'grid' });
  const fr = (k, v) => v ? ficha.append(el('tr', {}, el('th', { style: { width: '180px' } }, k), el('td', {}, v))) : null;
  fr(L('Promotor', 'Developer'), proj.promotor);
  fr(L('Redactor', 'Author'), proj.redactor);
  fr(L('Fecha', 'Date'), proj.fecha);
  fr(L('Vida útil (años)', 'Service life (years)'), proj.vidaUtil);
  fr(L('Localización', 'Location'), [proj.municipio, proj.provincia, proj.region].filter(Boolean).join(', '));
  fr(L('Observaciones', 'Remarks'), proj.observaciones);
  sec.append(el('h3', {}, L('Ficha del proyecto', 'Project summary')), ficha);

  // ── Configuración del análisis (omitir en ejecutivo) ──
  if (formatoActual !== 'ejecutivo') {
    const cfgList = el('ul', { class: 'small muted', style: 'margin:6px 0 14px 18px' });
    cfgList.append(el('li', {}, L(`Modo de agregación: ${labelAgregacion(cfg.agregacion)}`,
                                   `Aggregation mode: ${labelAgregacion(cfg.agregacion)}`)));
    if (cfg.sensibilidadActiva) cfgList.append(el('li', {}, L(
      `📈 Análisis de sensibilidad activo: mayoración +${cfg.sensibilidadPct}% sobre impactos negativos`,
      `📈 Sensitivity analysis active: +${cfg.sensibilidadPct}% uplift on negative impacts`)));
    if (cfg.confianzaActiva) cfgList.append(el('li', {}, L(
      `📊 Análisis de confianza activo: rango ±${cfg.confianzaPctDefecto}% por defecto`,
      `📊 Confidence analysis active: default ±${cfg.confianzaPctDefecto}% range`)));
    cfgList.append(el('li', {}, L(
      `Umbrales: importante ≥${cfg.umbralImportante}, despreciable ≤${cfg.umbralDespreciable}, juicio compatible≤${cfg.umbralesJuicio.compatible}, moderado≤${cfg.umbralesJuicio.moderado}, severo≤${cfg.umbralesJuicio.severo}`,
      `Thresholds: important ≥${cfg.umbralImportante}, negligible ≤${cfg.umbralDespreciable}, judgment compatible≤${cfg.umbralesJuicio.compatible}, moderate≤${cfg.umbralesJuicio.moderado}, severe≤${cfg.umbralesJuicio.severo}`)));
    sec.append(el('h3', {}, L('Configuración del análisis', 'Analysis configuration')), cfgList);
  }

  // ── Notas del proyecto (si hay) ──
  if (proj.notas && proj.notas.trim()) {
    sec.append(el('h3', {}, L('📝 Notas del equipo redactor', '📝 Authoring team notes')));
    sec.append(el('div', { style: 'padding:10px;background:var(--panel-2);border-left:3px solid var(--impro-turquesa);border-radius:4px;white-space:pre-wrap;font-size:12pt' }, proj.notas));
  }

  // Pre-cargar caracterizaciones y juicios para todas las alternativas
  const carPorEf = new Map();
  const juicPorEf = new Map();
  for (const ef of efectosAll) {
    const c = await file.get('caracterizaciones', ef.id); if (c) carPorEf.set(ef.id, c);
    const j = await file.get('juicios', ef.id);          if (j) juicPorEf.set(ef.id, j);
  }

  // ── SÍNTESIS VISUAL ──
  sec.append(el('h2', { style: 'margin-top:24px;border-top:2px solid var(--impro-turquesa);padding-top:12px' },
    L('📊 Síntesis visual de impactos', '📊 Visual synthesis of impacts')));
  sec.append(renderSintesisVisual(alternativas, efectosAll, factoresHoja, carPorEf, juicPorEf, cfg));

  // ── Sección por alternativa ──
  for (let altIdx = 0; altIdx < alternativas.length; altIdx++) {
    const alt = alternativas[altIdx];
    const efectos = efectosAll.filter(e => e.codalt === alt.codalt);
    // En modo "por alternativa" cada una en página propia
    const style = formatoActual === 'alternativa' && altIdx > 0
      ? 'margin-top:24px;border-top:2px solid var(--impro-turquesa);padding-top:12px;page-break-before:always'
      : 'margin-top:24px;border-top:2px solid var(--impro-turquesa);padding-top:12px';
    sec.append(el('h2', { style },
      L(`Alternativa ${alt.codalt} · ${alt.nombre} ${alt.esBase ? '(BASE)' : ''}`,
        `Alternative ${alt.codalt} · ${alt.nombre} ${alt.esBase ? '(BASE)' : ''}`)));
    if (alt.descripcion) sec.append(el('p', { class: 'small' }, alt.descripcion));

    if (efectos.length === 0) { sec.append(el('p', { class: 'muted' }, L('Sin efectos identificados.', 'No effects identified.'))); continue; }

    // Importancia ajustada por sensibilidad
    const efWithImp = efectos.map(ef => {
      const car = carPorEf.get(ef.id);
      const importancia = car?.importancia;
      const importanciaSens = cfg.sensibilidadActiva ? aplicarSensibilidad(importancia, cfg.sensibilidadPct) : importancia;
      return { ef, car, importancia, importanciaSens, juic: juicPorEf.get(ef.id) };
    });

    // Filtrar según modo de agregación
    const efAgreg = filtrarPorAgregacion(efWithImp, cfg.agregacion, cfg.umbralImportante, cfg.umbralDespreciable);

    // ── Listado de efectos ──
    const tb = el('tbody');
    for (const it of efWithImp.sort((a, b) => Math.abs(b.importanciaSens ?? 0) - Math.abs(a.importanciaSens ?? 0))) {
      const accion = acciones.find(a => a.id === it.ef.accionId);
      const factor = factores.find(f => f.id === it.ef.factorId);
      const cat = it.juic && categoriaJuicio(it.juic.categoria);
      const clase = clasificarEfecto(it.importancia, cfg.umbralImportante, cfg.umbralDespreciable);
      const incluido = efAgreg.some(x => x.ef.id === it.ef.id);
      const conf = cfg.confianzaActiva && it.importancia != null
        ? ` ± ${(Math.abs(it.importancia) * cfg.confianzaPctDefecto / 100).toFixed(2)}` : '';
      const sensDelta = (cfg.sensibilidadActiva && it.importancia != null && it.importanciaSens !== it.importancia)
        ? L(` (sens ${it.importanciaSens.toFixed(2)})`, ` (sens. ${it.importanciaSens.toFixed(2)})`) : '';
      tb.append(el('tr', { style: incluido ? '' : 'opacity:0.55' },
        el('td', { class: 'small' }, `${accion?.codigo} → ${factor?.codigo}`),
        el('td', {}, factor?.nombre || ''),
        el('td', {}, accion?.nombre || ''),
        el('td', { class: 'small muted' }, clase[0].toUpperCase()),
        el('td', { style: 'text-align:right' }, it.importancia != null ? it.importancia.toFixed(2) + conf + sensDelta : '—'),
        el('td', {}, cat ? el('span', { class: cat.className }, cat.label) : '—'),
        el('td', { class: 'small' }, juicMedidasResumen(it.juic))));
    }
    // Listado completo de efectos: se omite en formato ejecutivo
    if (formatoActual !== 'ejecutivo') {
      sec.append(el('h3', {}, L('Efectos identificados, valorados y enjuiciados', 'Effects identified, assessed and judged')));
      sec.append(el('p', { class: 'small muted' },
        L(`Mostrando los ${efectos.length} efectos. Los ${efectos.length - efAgreg.length} no incluidos en la agregación se muestran atenuados. Clase: I=Importante, S=Significativo, D=Despreciable.`,
          `Showing ${efectos.length} effects. The ${efectos.length - efAgreg.length} excluded from aggregation are dimmed. Class: I=Important, S=Significant, D=Negligible.`)));
      sec.append(el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', {}, L('Cód.', 'Code')),
          el('th', {}, L('Factor', 'Factor')),
          el('th', {}, L('Acción', 'Action')),
          el('th', {}, L('Cl', 'Cl')),
          el('th', {}, L('Importancia', 'Importance')),
          el('th', {}, L('Juicio', 'Judgment')),
          el('th', {}, L('Medidas correctoras', 'Mitigation measures')))),
        tb));
    } else {
      // En ejecutivo solo los TOP 5 impactos más relevantes por alternativa
      sec.append(el('h3', {}, L('Impactos más relevantes', 'Most relevant impacts')));
      const top = efWithImp.slice(0, 5);
      const tbTop = el('tbody');
      for (const it of top) {
        const accion = acciones.find(a => a.id === it.ef.accionId);
        const factor = factores.find(f => f.id === it.ef.factorId);
        const cat = it.juic && categoriaJuicio(it.juic.categoria);
        tbTop.append(el('tr', {},
          el('td', { class: 'small' }, `${accion?.codigo || ''} → ${factor?.codigo || ''}`),
          el('td', {}, factor?.nombre || ''),
          el('td', { style: 'text-align:right;font-weight:600' }, it.importancia != null ? it.importancia.toFixed(2) : '—'),
          el('td', {}, cat ? el('span', { class: cat.className }, cat.label) : '—')));
      }
      sec.append(el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', {}, L('Cód.', 'Code')),
          el('th', {}, L('Factor', 'Factor')),
          el('th', {}, L('Importancia', 'Importance')),
          el('th', {}, L('Juicio', 'Judgment')))),
        tbTop));
    }

    // ── Detalle de medidas correctoras (solo completo y por alternativa) ──
    const efectosConMedidas = formatoActual === 'ejecutivo' ? [] : efectos.filter(ef => {
      const j = juicPorEf.get(ef.id);
      return j && j.medidas && j.medidas.length > 0;
    });
    if (efectosConMedidas.length > 0) {
      sec.append(el('h3', {}, L('Detalle de medidas correctoras', 'Mitigation measures detail')));
      const tbMed = el('tbody');
      for (const ef of efectosConMedidas) {
        const j = juicPorEf.get(ef.id);
        const accion = acciones.find(a => a.id === ef.accionId);
        const factor = factores.find(f => f.id === ef.factorId);
        for (const m of j.medidas) {
          const tipoLabel = TIPOS_MEDIDA.find(ti => ti.value === m.tipo)?.label || m.tipo;
          tbMed.append(el('tr', {},
            el('td', { class: 'small' }, `${accion?.codigo} → ${factor?.codigo}`),
            el('td', { class: 'small' }, factor?.nombre || ''),
            el('td', { class: 'small' }, tipoLabel),
            el('td', {}, m.descripcion || ''),
            el('td', { class: 'small' }, m.objetivo || ''),
            el('td', { class: 'small' }, m.coste || ''),
            el('td', { class: 'small' }, m.eficacia || ''),
            el('td', { class: 'small' }, m.responsable || '')));
        }
      }
      sec.append(el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', {}, L('Cód.', 'Code')),
          el('th', {}, L('Factor', 'Factor')),
          el('th', {}, L('Tipo', 'Type')),
          el('th', {}, L('Medida', 'Measure')),
          el('th', {}, L('Objetivo', 'Objective')),
          el('th', {}, L('Coste', 'Cost')),
          el('th', {}, L('Eficacia', 'Effectiveness')),
          el('th', {}, L('Responsable', 'Responsible')))),
        tbMed));
    }

    // ── Resumen por categoría ──
    const counts = Object.fromEntries(CATEGORIAS_JUICIO.map(c => [c.value, 0]));
    for (const it of efAgreg) {
      const c = it.juic?.categoria;
      if (c && counts[c] != null) counts[c]++;
    }
    sec.append(el('h3', {}, L('Resumen por categoría de juicio', 'Summary by judgment category')));
    sec.append(el('table', { class: 'grid' },
      el('thead', {}, el('tr', {}, ...CATEGORIAS_JUICIO.map(c => el('th', { class: c.className }, c.label)))),
      el('tbody', {}, el('tr', {}, ...CATEGORIAS_JUICIO.map(c => el('td', { style: 'text-align:center' }, counts[c.value]))))));

    // ── Agregación por factor (con solapamientos) ──
    sec.append(el('h3', {}, L('Agregación por factor ambiental (con solapamientos)', 'Aggregation by environmental factor (with overlaps)')));
    const aggF = el('tbody');
    let totalImp = 0, totalUip = 0;
    for (const f of factoresHoja) {
      const itemsF = efAgreg.filter(it => it.ef.factorId === f.id);
      if (itemsF.length === 0) continue;
      const importancias = itemsF.map(it => it.importanciaSens ?? 0).filter(v => v != null);
      const tipoSol = f.tipoSolapamiento || 'suma';
      const sumImp = agregarConSolapamiento(importancias, tipoSol, { porcentaje: f.porcentajeSolapamiento || 50 });
      const uip = Number(f.peso) || 0;
      const ponderada = sumImp * uip;
      totalImp += ponderada; totalUip += uip;
      const tipoLabel = TIPOS_SOLAPAMIENTO.find(ov => ov.value === tipoSol)?.label || tipoSol;
      aggF.append(el('tr', {},
        el('td', {}, `${f.codigo} · ${f.nombre}`),
        el('td', { class: 'small muted' }, itemsF.length === 1 ? '—' : tipoLabel),
        el('td', { style: 'text-align:right' }, itemsF.length),
        el('td', { style: 'text-align:right' }, sumImp.toFixed(2)),
        el('td', { style: 'text-align:right' }, uip),
        el('td', { style: 'text-align:right' }, ponderada.toFixed(2))));
    }
    aggF.append(el('tr', { style: 'font-weight:600' },
      el('td', {}, L('TOTAL alternativa', 'ALTERNATIVE TOTAL')),
      el('td', {}, ''),
      el('td', {}, ''),
      el('td', {}, ''),
      el('td', { style: 'text-align:right' }, totalUip),
      el('td', { style: 'text-align:right' }, totalImp.toFixed(2))));
    sec.append(el('table', { class: 'grid' },
      el('thead', {}, el('tr', {},
        el('th', {}, L('Factor', 'Factor')),
        el('th', {}, L('Solapamiento', 'Overlap')),
        el('th', {}, L('# Efectos', '# Effects')),
        el('th', {}, L('Importancia agregada', 'Aggregated importance')),
        el('th', {}, 'UIP'),
        el('th', {}, 'Σ × UIP'))),
      aggF));
  }

  // ── DIAGRAMA TEMPORAL (si hay efectos con datos temporales) ──
  for (const alt of alternativas) {
    const efectosAlt = efectosAll.filter(e => e.codalt === alt.codalt);
    const efTemp = efectosAlt.filter(ef => {
      const c = carPorEf.get(ef.id);
      return c && c.mesInicio != null && c.mesFin != null;
    });
    if (efTemp.length > 0) {
      sec.append(el('h3', { style: 'margin-top:24px' },
        L(`⏱️ Diagrama temporal — Alternativa ${alt.codalt} · ${alt.nombre}`,
          `⏱️ Time-course diagram — Alternative ${alt.codalt} · ${alt.nombre}`)));
      sec.append(renderGantt(efTemp, carPorEf, factores, acciones));
    }
  }

  // ── INCOMPATIBILIDADES detectadas ──
  const incomps = (await file.getAll('incompatibilidades')).filter(i => i.codpro === proj.codpro);
  if (incomps.length > 0) {
    sec.append(el('h2', { style: 'margin-top:30px;border-top:2px solid #b45309;padding-top:14px' },
      L('⚠️ Incompatibilidades detectadas', '⚠️ Detected incompatibilities')));
    sec.append(el('p', { class: 'small muted' },
      L('El sistema verifica si los pares incompatibles definidos coexisten en alguna alternativa.',
        'The system checks whether defined incompatible pairs coexist in any alternative.')));
    const tbInc = el('tbody');
    for (const ic of incomps) {
      const sev = SEVERIDAD_INCOMPATIBILIDAD.find(s => s.value === ic.severidad);
      const a = resolveItem(ic.itemId1Type, ic.itemId1, acciones, factores);
      const b = resolveItem(ic.itemId2Type, ic.itemId2, acciones, factores);
      // Verificar si aplica en alguna alternativa
      const detectadaEn = [];
      for (const alt of alternativas) {
        if (verificarIncompatibilidad(ic, alt, efectosAll, acciones, factores)) {
          detectadaEn.push(L(`Alt ${alt.codalt}`, `Alt ${alt.codalt}`));
        }
      }
      tbInc.append(el('tr', {},
        el('td', { class: 'small' }, a),
        el('td', { class: 'small' }, b),
        el('td', { style: `color:${sev?.color || '#888'};font-weight:600` }, sev?.label || ic.severidad),
        el('td', {}, detectadaEn.length > 0 ? el('span', { style: 'color:var(--danger);font-weight:600' }, '⚠️ ' + detectadaEn.join(', ')) : el('span', { class: 'muted' }, '— OK —')),
        el('td', { class: 'small' }, ic.descripcion || '')));
    }
    sec.append(el('table', { class: 'grid' },
      el('thead', {}, el('tr', {},
        el('th', {}, L('Elemento A', 'Element A')),
        el('th', {}, L('Elemento B', 'Element B')),
        el('th', {}, L('Severidad', 'Severity')),
        el('th', {}, L('Detectada en', 'Detected in')),
        el('th', {}, L('Descripción', 'Description')))),
      tbInc));
  }

  // ── COMPARACIÓN DE ALTERNATIVAS (si hay más de una) ──
  if (alternativas.length > 1) {
    sec.append(el('h2', { style: 'margin-top:30px;border-top:3px double #245530;padding-top:14px' },
      L('⚖️ Comparación de alternativas', '⚖️ Alternatives comparison')));
    sec.append(el('p', { class: 'small muted' },
      L('Tabla cruzada de importancia ponderada (Σ × UIP) por factor y alternativa. La alternativa con menor impacto absoluto total es la preferible ambientalmente.',
        'Cross-table of weighted importance (Σ × UIP) by factor and alternative. The alternative with the lowest absolute total impact is environmentally preferable.')));

    // Por factor × alternativa
    const tbCmp = el('tbody');
    const totalesPorAlt = {};
    for (const alt of alternativas) totalesPorAlt[alt.codalt] = 0;

    for (const f of factoresHoja) {
      const tr = el('tr', {}, el('td', { class: 'small' }, `${f.codigo} · ${f.nombre}`));
      for (const alt of alternativas) {
        const ef = efectosAll.filter(e => e.codalt === alt.codalt && e.factorId === f.id);
        const importancias = ef.map(e => {
          const c = carPorEf.get(e.id);
          let imp = c?.importancia ?? null;
          if (imp != null && cfg.sensibilidadActiva) imp = aplicarSensibilidad(imp, cfg.sensibilidadPct);
          return imp;
        }).filter(v => v != null);
        const itemsForAgg = importancias.map(imp => ({ importancia: imp, importanciaSens: imp }));
        // aplicar agregación de modo
        const filtered = filtrarPorAgregacion(itemsForAgg, cfg.agregacion, cfg.umbralImportante, cfg.umbralDespreciable);
        const tipoSol = f.tipoSolapamiento || 'suma';
        const agg = filtered.length === 0 ? 0 : agregarConSolapamiento(filtered.map(x => x.importancia), tipoSol, { porcentaje: f.porcentajeSolapamiento || 50 });
        const ponderada = agg * (Number(f.peso) || 0);
        totalesPorAlt[alt.codalt] += ponderada;
        const txt = filtered.length === 0 ? '—' : ponderada.toFixed(1);
        const cls = ponderada < 0 ? 'color:var(--danger)' : ponderada > 0 ? 'color:var(--positive)' : 'color:var(--muted)';
        tr.append(el('td', { style: `text-align:right;${cls}` }, txt));
      }
      tbCmp.append(tr);
    }
    // Fila de totales
    const trTot = el('tr', { style: 'font-weight:700;background:var(--accent-soft)' },
      el('td', {}, L('TOTAL', 'TOTAL')));
    let mejorAlt = null, mejorVal = -Infinity;
    for (const alt of alternativas) {
      const v = totalesPorAlt[alt.codalt];
      if (v > mejorVal) { mejorVal = v; mejorAlt = alt; }
      const cls = v < 0 ? 'color:var(--danger)' : v > 0 ? 'color:var(--positive)' : '';
      trTot.append(el('td', { style: `text-align:right;${cls}` }, v.toFixed(1)));
    }
    tbCmp.append(trTot);

    const headCmp = el('tr', {}, el('th', {}, L('Factor', 'Factor')));
    for (const alt of alternativas) headCmp.append(el('th', {}, L(`Alt ${alt.codalt} · ${alt.nombre}`, `Alt ${alt.codalt} · ${alt.nombre}`)));

    sec.append(el('table', { class: 'grid' }, el('thead', {}, headCmp), tbCmp));

    // Conclusión
    if (mejorAlt) {
      sec.append(el('p', { style: 'margin-top:12px;padding:10px;background:var(--accent-soft);border-left:4px solid var(--accent);border-radius:4px' },
        el('strong', {}, L('✓ Recomendación ambiental: ', '✓ Environmental recommendation: ')),
        L(`La alternativa con mejor balance ambiental es la `, `The alternative with the best environmental balance is `),
        el('strong', {}, `«${mejorAlt.nombre}»`),
        L(` con importancia total ponderada de ${mejorVal.toFixed(2)}.`,
          `, with a total weighted importance of ${mejorVal.toFixed(2)}.`)));
    }
  }

  // ── Pie del informe ──
  if (cfg.pieInforme) {
    sec.append(el('div', { class: 'small', style: 'border-top:1px solid #ccc;padding:14px 0;margin-top:24px;white-space:pre-wrap' }, cfg.pieInforme));
  }

  root.append(sec);
}

function juicMedidasResumen(j) {
  if (!j) return '';
  if (j.medidas && j.medidas.length > 0) {
    if (j.medidas.length === 1) return j.medidas[0].descripcion || L('(medida sin descripción)', '(measure without description)');
    const head = j.medidas.slice(0, 2).map(m => (m.descripcion || '').substring(0, 40)).join(' / ');
    return L(j.medidas.length + ' medidas: ' + head, j.medidas.length + ' measures: ' + head) + (j.medidas.length > 2 ? ' …' : '');
  }
  return j.medidaCorrectora || '';
}

function labelAgregacion(modo) {
  if (modo === 'importantes') return L('Sólo impactos importantes', 'Only important impacts');
  if (modo === 'no_despreciables') return L('Importantes + significativos (excluir despreciables)', 'Important + significant (exclude negligible)');
  return L('Todos los efectos', 'All effects');
}

// ═══════════════════════════════════════════════════════════
// DIAGRAMA DE GANTT TEMPORAL (SVG)
// ═══════════════════════════════════════════════════════════
function renderGantt(efTemp, carPorEf, factores, acciones) {
  // Calcular rango temporal
  let mesMin = Infinity, mesMax = -Infinity;
  for (const ef of efTemp) {
    const c = carPorEf.get(ef.id);
    mesMin = Math.min(mesMin, c.mesInicio);
    mesMax = Math.max(mesMax, c.mesFin);
  }
  if (mesMin === Infinity) return el('p', { class: 'muted' }, L('Sin datos temporales.', 'No temporal data.'));
  // Snap a múltiplos de 12 (años)
  const yMin = Math.floor(mesMin / 12) * 12;
  const yMax = Math.ceil(mesMax / 12) * 12;
  const range = yMax - yMin;

  const W = 760, rowH = 22, padL = 280, padR = 20, padT = 30, padB = 26;
  const H = padT + efTemp.length * rowH + padB;
  const gw = W - padL - padR;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('style', 'background:#fff;border:1px solid var(--border);border-radius:6px;font-family:sans-serif;font-size:11px');

  // Eje X: ticks anuales
  const yearTicks = Math.ceil(range / 12) + 1;
  for (let i = 0; i < yearTicks; i++) {
    const m = yMin + i * 12;
    const x = padL + ((m - yMin) / range) * gw;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x); line.setAttribute('x2', x);
    line.setAttribute('y1', padT - 4); line.setAttribute('y2', H - padB);
    line.setAttribute('stroke', '#eee');
    svg.appendChild(line);
    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    txt.setAttribute('x', x); txt.setAttribute('y', padT - 8); txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#666');
    txt.textContent = L(`Mes ${m}` + (m % 12 === 0 ? ` (Año ${m / 12})` : ''),
                         `Month ${m}` + (m % 12 === 0 ? ` (Year ${m / 12})` : ''));
    svg.appendChild(txt);
  }

  // Filas
  efTemp.forEach((ef, i) => {
    const c = carPorEf.get(ef.id);
    const accion = acciones.find(a => a.id === ef.accionId);
    const factor = factores.find(f => f.id === ef.factorId);
    const y = padT + i * rowH + 4;
    // Etiqueta
    const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    lbl.setAttribute('x', 4); lbl.setAttribute('y', y + rowH * 0.6);
    lbl.setAttribute('fill', '#333');
    lbl.textContent = `${accion?.codigo} → ${factor?.codigo} ${(factor?.nombre || '').substring(0, 30)}`;
    svg.appendChild(lbl);
    // Barra
    const x1 = padL + ((c.mesInicio - yMin) / range) * gw;
    const x2 = padL + ((c.mesFin - yMin) / range) * gw;
    const fase = FASES_PROYECTO.find(f => f.value === c.fase);
    const importancia = c.importancia ?? 0;
    const color = importancia < 0 ? '#dc2626' : importancia > 0 ? '#15803d' : (fase?.color || '#94a3b8');
    const opacity = Math.min(1, 0.3 + Math.abs(importancia) / 100);
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', x1); rect.setAttribute('y', y);
    rect.setAttribute('width', Math.max(2, x2 - x1)); rect.setAttribute('height', rowH - 6);
    rect.setAttribute('fill', color); rect.setAttribute('fill-opacity', opacity);
    rect.setAttribute('stroke', color); rect.setAttribute('rx', 2);
    svg.appendChild(rect);
    // Importancia dentro de la barra
    if (x2 - x1 > 30 && importancia != null) {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', (x1 + x2) / 2); t.setAttribute('y', y + rowH * 0.6);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('fill', '#fff');
      t.setAttribute('font-weight', '600');
      t.textContent = importancia.toFixed(1);
      svg.appendChild(t);
    }
  });

  // Wrapper y leyenda
  const legend = el('div', { class: 'small muted', style: 'margin-top:8px' },
    L('Color: 🟢 positivo / 🔴 negativo. Opacidad ∝ |importancia|. Fases: ',
      'Colour: 🟢 positive / 🔴 negative. Opacity ∝ |importance|. Phases: '),
    ...FASES_PROYECTO.flatMap(f => [
      el('span', { style: `display:inline-block;width:10px;height:10px;background:${f.color};margin:0 4px 0 8px;border-radius:2px;vertical-align:middle` }),
      f.label,
    ]));

  return el('div', {}, svg, legend);
}

// ═══════════════════════════════════════════════════════════
// VERIFICACIÓN DE INCOMPATIBILIDADES
// ═══════════════════════════════════════════════════════════
function verificarIncompatibilidad(ic, alt, efectos, acciones, factores) {
  const efAlt = efectos.filter(e => e.codalt === alt.codalt);
  const accionesUsadas = new Set(efAlt.map(e => e.accionId));
  const factoresUsados = new Set(efAlt.map(e => e.factorId));
  const has = (type, id) => {
    if (type === 'accion') return accionesUsadas.has(id);
    if (type === 'factor') return factoresUsados.has(id);
    return false;
  };
  return has(ic.itemId1Type, ic.itemId1) && has(ic.itemId2Type, ic.itemId2);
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


// ═══════════════════════════════════════════════════════════
// EXPORTACIÓN A WORD (.doc) — HTML con MIME MS Word
// ═══════════════════════════════════════════════════════════
async function exportToWord(sectionElement, proj) {
  try {
    // Clonar la sección del informe y limpiar elementos no imprimibles
    const clone = sectionElement.cloneNode(true);
    clone.querySelectorAll('.no-print').forEach(n => n.remove());
    clone.querySelectorAll('button').forEach(n => n.remove());

    // Inyectar estilos inline básicos para que Word los respete
    const style = `
      body { font-family: 'Arial', sans-serif; font-size: 11pt; color: #1f2937; }
      h1 { color: #3E4042; font-size: 18pt; border-bottom: 3px solid #009999; padding-bottom: 4pt; }
      h2 { color: #009999; font-size: 14pt; margin-top: 14pt; }
      h3 { color: #575A5D; font-size: 12pt; margin-top: 10pt; }
      table { border-collapse: collapse; width: 100%; margin: 6pt 0; }
      table, th, td { border: 1px solid #cccccc; }
      th, td { padding: 4pt 6pt; font-size: 10pt; text-align: left; }
      th { background-color: #eef0f2; font-weight: bold; }
      .small { font-size: 9pt; }
      .muted { color: #6b7280; }
      .j-positivo { color: #15803d; font-weight: bold; }
      .j-compatible { color: #65a30d; font-weight: bold; }
      .j-moderado { color: #ca8a04; font-weight: bold; }
      .j-severo { color: #dc2626; font-weight: bold; }
      .j-critico { color: #7f1d1d; font-weight: bold; }
    `;

    // Generar HTML con MIME type de MS Word
    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>EsIA ${proj.codpro}</title>
        <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
        <style>${style}</style>
      </head>
      <body>
        ${clone.innerHTML}
      </body>
    </html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const nombre = `EIS_${proj.codpro}_${new Date().toISOString().slice(0, 10)}.doc`;
    const ruta = await guardarComo(nombre, blob, {
      mime: 'application/msword',
      descripcionFiltro: L('Documento Word', 'Word document'),
      extensiones: ['.doc'],
    });
    if (ruta) toast(L(`Informe guardado: ${ruta}`, `Report saved: ${ruta}`));
  } catch (e) { console.error(e); toast(L('Error al exportar a Word: ', 'Word export error: ') + e.message, 'error'); }
}


// ═══════════════════════════════════════════════════════════
// SÍNTESIS VISUAL DE IMPACTOS (gráficos SVG)
// ═══════════════════════════════════════════════════════════
const COLORES_ALT = ['#009999', '#1d4ed8', '#16a34a', '#ca8a04', '#7c3aed', '#0891b2', '#db2777'];

function renderSintesisVisual(alternativas, efectosAll, factoresHoja, carPorEf, juicPorEf, cfg) {
  const container = el('div', { style: 'display:grid;grid-template-columns:1fr;gap:18px;margin-top:8px' });

  // Cálculo de importancias ponderadas por factor y alternativa (|I × UIP|)
  const data = {}; // { factorId: { alt0: valor, alt1: valor, ... } }
  const totalPorAlt = {}; // totales absolutos por alternativa
  const positivosPorAlt = {}, negativosPorAlt = {};
  for (const alt of alternativas) {
    totalPorAlt[alt.codalt] = 0;
    positivosPorAlt[alt.codalt] = 0;
    negativosPorAlt[alt.codalt] = 0;
  }

  for (const f of factoresHoja) {
    data[f.id] = { factor: f, valores: {} };
    for (const alt of alternativas) {
      const efs = efectosAll.filter(e => e.codalt === alt.codalt && e.factorId === f.id);
      const imps = efs.map(e => carPorEf.get(e.id)?.importancia).filter(v => typeof v === 'number');
      const sum = imps.reduce((s, v) => s + v, 0);
      const ponderada = sum * (Number(f.peso) || 0);
      data[f.id].valores[alt.codalt] = ponderada;
      totalPorAlt[alt.codalt] += ponderada;
      if (ponderada > 0) positivosPorAlt[alt.codalt] += ponderada;
      else negativosPorAlt[alt.codalt] += Math.abs(ponderada);
    }
  }

  // ═══ 1. GRÁFICO DE RADAR ═══
  // Tomamos los 8-10 factores con mayor impacto absoluto promedio
  const factoresOrd = factoresHoja
    .map(f => {
      const vals = Object.values(data[f.id].valores);
      const absPromedio = vals.reduce((s, v) => s + Math.abs(v), 0) / (vals.length || 1);
      return { factor: f, absPromedio };
    })
    .filter(x => x.absPromedio > 0)
    .sort((a, b) => b.absPromedio - a.absPromedio)
    .slice(0, 10);

  if (factoresOrd.length >= 3) {
    const radarPanel = el('div', { class: 'panel' },
      el('h3', { style: 'margin-top:0' }, L('🧭 Gráfico de radar — Impacto ponderado por factor (|I × UIP|)',
                                              '🧭 Radar chart — Weighted impact by factor (|I × UIP|)')),
      el('p', { class: 'small muted' },
        L('Cada eje es un factor ambiental (top ' + factoresOrd.length + ' por magnitud). Cuanto más alejado del centro, mayor es la afección. Comparación entre alternativas.',
          'Each axis is an environmental factor (top ' + factoresOrd.length + ' by magnitude). The further from the centre, the greater the impact. Alternatives are overlaid for comparison.')),
      renderRadar(factoresOrd, alternativas, data));
    container.append(radarPanel);
  }

  // ═══ 2. BARRAS HORIZONTALES POR FACTOR ═══
  const barPanel = el('div', { class: 'panel' },
    el('h3', { style: 'margin-top:0' }, L('📊 Impacto ponderado por factor ambiental', '📊 Weighted impact by environmental factor')),
    el('p', { class: 'small muted' },
      L('Importancia ponderada (I × UIP) de cada factor para cada alternativa. Verde = positivo, rojo = negativo. Ordenado por magnitud absoluta.',
        'Weighted importance (I × UIP) per factor and alternative. Green = positive, red = negative. Sorted by absolute magnitude.')),
    renderBarrasFactor(factoresHoja, alternativas, data));
  container.append(barPanel);

  // ═══ 3. BALANCE POR ALTERNATIVA (barras verticales apiladas) ═══
  if (alternativas.length >= 1) {
    const balancePanel = el('div', { class: 'panel' },
      el('h3', { style: 'margin-top:0' }, L('⚖️ Balance general por alternativa', '⚖️ Overall balance per alternative')),
      el('p', { class: 'small muted' },
        L('Suma de impactos positivos y negativos ponderados por alternativa, con el balance neto destacado.',
          'Sum of positive and negative weighted impacts per alternative, with the net balance highlighted.')),
      renderBalanceAlt(alternativas, totalPorAlt, positivosPorAlt, negativosPorAlt));
    container.append(balancePanel);
  }

  // ═══ 4. DISTRIBUCIÓN DE CATEGORÍAS DE JUICIO ═══
  if (alternativas.length >= 1) {
    const categPanel = el('div', { class: 'panel' },
      el('h3', { style: 'margin-top:0' }, L('🥧 Distribución de impactos por categoría de juicio', '🥧 Distribution of impacts by judgment category')),
      el('p', { class: 'small muted' },
        L('Número de impactos de cada categoría (positivo / compatible / moderado / severo / crítico) por alternativa.',
          'Number of impacts per category (positive / compatible / moderate / severe / critical), per alternative.')),
      renderCategorias(alternativas, efectosAll, juicPorEf));
    container.append(categPanel);
  }

  return container;
}

// ── Gráfico de radar SVG ──
function renderRadar(factoresOrd, alternativas, data) {
  const W = 640, H = 460, CX = W / 2, CY = H / 2 - 10, R = 155;
  const svg = svgNS('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', style: 'max-height:500px;background:#fff;border:1px solid var(--border);border-radius:6px' });
  const n = factoresOrd.length;
  // Escala: radio máximo = max absoluto entre todos los factores/alternativas
  let maxAbs = 0;
  for (const { factor } of factoresOrd) {
    for (const alt of alternativas) {
      maxAbs = Math.max(maxAbs, Math.abs(data[factor.id].valores[alt.codalt] || 0));
    }
  }
  if (maxAbs === 0) maxAbs = 1;

  // Círculos concéntricos (grid)
  for (let k = 1; k <= 4; k++) {
    svg.append(svgNS('circle', { cx: CX, cy: CY, r: R * k / 4, fill: 'none', stroke: '#eee', 'stroke-width': 1 }));
  }
  // Ejes radiales + etiquetas
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
    const ex = CX + Math.cos(ang) * R, ey = CY + Math.sin(ang) * R;
    svg.append(svgNS('line', { x1: CX, y1: CY, x2: ex, y2: ey, stroke: '#ccc', 'stroke-width': 1 }));
    // Etiqueta
    const lx = CX + Math.cos(ang) * (R + 22), ly = CY + Math.sin(ang) * (R + 22);
    const textAnchor = Math.cos(ang) > 0.3 ? 'start' : Math.cos(ang) < -0.3 ? 'end' : 'middle';
    const lbl = svgNS('text', { x: lx, y: ly, 'text-anchor': textAnchor, 'dominant-baseline': 'middle',
      'font-size': '10', 'font-family': 'Arial, sans-serif', fill: '#555' });
    const label = (factoresOrd[i].factor.codigo || '') + ' ' + (factoresOrd[i].factor.nombre || '');
    lbl.textContent = label.length > 22 ? label.substring(0, 22) + '…' : label;
    svg.append(lbl);
  }

  // Polígono por alternativa
  alternativas.forEach((alt, idxAlt) => {
    const color = COLORES_ALT[idxAlt % COLORES_ALT.length];
    const pts = factoresOrd.map(({ factor }, i) => {
      const val = Math.abs(data[factor.id].valores[alt.codalt] || 0);
      const r = (val / maxAbs) * R;
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      return [CX + Math.cos(ang) * r, CY + Math.sin(ang) * r];
    });
    svg.append(svgNS('polygon', {
      points: pts.map(p => p.join(',')).join(' '),
      fill: color, 'fill-opacity': 0.18, stroke: color, 'stroke-width': 2
    }));
    // Puntos
    for (const [x, y] of pts) svg.append(svgNS('circle', { cx: x, cy: y, r: 3, fill: color }));
  });

  // Leyenda
  const leg = svgNS('g', { transform: `translate(12, ${H - 18 * alternativas.length - 4})` });
  alternativas.forEach((alt, i) => {
    const color = COLORES_ALT[i % COLORES_ALT.length];
    leg.append(svgNS('rect', { x: 0, y: i * 18, width: 14, height: 12, fill: color, 'fill-opacity': 0.4, stroke: color }));
    const lbl = svgNS('text', { x: 20, y: i * 18 + 10, 'font-size': '11', 'font-family': 'Arial, sans-serif', fill: '#333' });
    lbl.textContent = L(`Alt ${alt.codalt} · ${alt.nombre}`, `Alt ${alt.codalt} · ${alt.nombre}`);
    leg.append(lbl);
  });
  svg.append(leg);

  return svg;
}

// ── Barras horizontales por factor ──
function renderBarrasFactor(factoresHoja, alternativas, data) {
  // Ordenar por magnitud absoluta máxima
  const factoresOrd = factoresHoja
    .map(f => ({ factor: f, absMax: Math.max(...alternativas.map(a => Math.abs(data[f.id].valores[a.codalt] || 0))) }))
    .filter(x => x.absMax > 0)
    .sort((a, b) => b.absMax - a.absMax);

  if (factoresOrd.length === 0) return el('p', { class: 'muted small' }, L('No hay datos ponderados suficientes.', 'Not enough weighted data.'));

  const rowH = 22 * alternativas.length + 6;
  const labelW = 230;
  const totalW = 760;
  const barArea = totalW - labelW - 50;
  const H = 40 + factoresOrd.length * rowH;

  // Escala: el máximo absoluto para normalizar
  const maxAbs = Math.max(...factoresOrd.map(x => x.absMax));
  const scale = barArea / 2 / (maxAbs || 1);
  const CX = labelW + barArea / 2;

  const svg = svgNS('svg', { viewBox: `0 0 ${totalW} ${H}`, width: '100%', style: 'background:#fff;border:1px solid var(--border);border-radius:6px;max-height:' + Math.min(H, 600) + 'px' });

  // Eje central (cero)
  svg.append(svgNS('line', { x1: CX, y1: 30, x2: CX, y2: H - 6, stroke: '#888', 'stroke-width': 1 }));
  // Cabecera
  svg.append(svgNS('text', { x: labelW - 8, y: 20, 'text-anchor': 'end', 'font-size': '11', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: '#555' }, L('Factor', 'Factor')));  svg.append(svgNS('text', { x: CX, y: 20, 'text-anchor': 'middle', 'font-size': '11', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: '#555' }, L('Importancia ponderada (I × UIP)', 'Weighted importance (I × UIP)')));  // Escalas
  svg.append(svgNS('text', { x: labelW, y: 20, 'text-anchor': 'start', 'font-size': '10', 'font-family': 'Arial, sans-serif', fill: 'var(--danger)' }, L('← negativo', '← negative')));
  svg.append(svgNS('text', { x: totalW - 10, y: 20, 'text-anchor': 'end', 'font-size': '10', 'font-family': 'Arial, sans-serif', fill: 'var(--positive)' }, L('positivo →', 'positive →')));

  factoresOrd.forEach((entry, i) => {
    const y0 = 30 + i * rowH;
    // Etiqueta
    svg.append(svgNS('text', { x: labelW - 8, y: y0 + rowH / 2 + 3, 'text-anchor': 'end',
      'font-size': '10.5', 'font-family': 'Arial, sans-serif', fill: '#333' },
      (entry.factor.codigo || '') + ' ' + (entry.factor.nombre || '').substring(0, 30)));
    // Línea de separación suave
    if (i > 0) svg.append(svgNS('line', { x1: 10, y1: y0, x2: totalW - 10, y2: y0, stroke: '#f0f0f0', 'stroke-width': 1 }));
    // Una barra por alternativa
    alternativas.forEach((alt, idxAlt) => {
      const val = data[entry.factor.id].valores[alt.codalt] || 0;
      const color = val < 0 ? 'var(--danger)' : val > 0 ? 'var(--positive)' : '#888';
      const altColor = COLORES_ALT[idxAlt % COLORES_ALT.length];
      const w = Math.abs(val) * scale;
      const x = val < 0 ? CX - w : CX;
      const y = y0 + idxAlt * 20 + 2;
      // Barra
      svg.append(svgNS('rect', { x, y, width: w, height: 16, fill: color, 'fill-opacity': 0.85 }));
      // Marca de alternativa (colorline a la izquierda)
      svg.append(svgNS('rect', { x: labelW + 2, y, width: 3, height: 16, fill: altColor }));
      // Valor numérico
      if (w > 30) {
        svg.append(svgNS('text', { x: val < 0 ? x + 4 : x + w - 4, y: y + 12,
          'text-anchor': val < 0 ? 'start' : 'end', 'font-size': '9.5', 'font-weight': '600',
          'font-family': 'Arial, sans-serif', fill: '#fff' }, val.toFixed(0)));      } else if (val !== 0) {
        svg.append(svgNS('text', { x: val < 0 ? x - 2 : x + w + 2, y: y + 12,
          'text-anchor': val < 0 ? 'end' : 'start', 'font-size': '9.5',
          'font-family': 'Arial, sans-serif', fill: color }, val.toFixed(1)));      }
    });
  });

  return svg;
}

// ── Balance general por alternativa (barras apiladas) ──
function renderBalanceAlt(alternativas, totales, positivos, negativos) {
  const W = 640, H = 280, pad = { t: 30, r: 20, b: 50, l: 60 };
  const gw = W - pad.l - pad.r, gh = H - pad.t - pad.b;
  const barW = Math.min(80, (gw - 20 * alternativas.length) / alternativas.length);
  const gap = (gw - barW * alternativas.length) / (alternativas.length + 1);
  // Escala
  let maxV = 0;
  for (const alt of alternativas) {
    maxV = Math.max(maxV, Math.abs(positivos[alt.codalt]), Math.abs(negativos[alt.codalt]));
  }
  if (maxV === 0) maxV = 1;
  const CY = pad.t + gh / 2; // cero en el medio
  const scaleY = gh / 2 / maxV;

  const svg = svgNS('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', style: 'background:#fff;border:1px solid var(--border);border-radius:6px;max-height:320px' });

  // Eje cero
  svg.append(svgNS('line', { x1: pad.l, y1: CY, x2: W - pad.r, y2: CY, stroke: '#888', 'stroke-width': 1 }));
  // Etiquetas del eje Y
  const ticks = [maxV, maxV / 2, 0, -maxV / 2, -maxV];
  for (const v of ticks) {
    const y = CY - v * scaleY;
    svg.append(svgNS('line', { x1: pad.l - 4, y1: y, x2: pad.l, y2: y, stroke: '#888' }));
    svg.append(svgNS('line', { x1: pad.l, y1: y, x2: W - pad.r, y2: y, stroke: '#f0f0f0' }));
    svg.append(svgNS('text', { x: pad.l - 8, y: y + 3, 'text-anchor': 'end',
      'font-size': '10', 'font-family': 'Arial, sans-serif', fill: '#666' }, v.toFixed(0)));  }

  alternativas.forEach((alt, i) => {
    const x = pad.l + gap + i * (barW + gap);
    const pos = positivos[alt.codalt] || 0;
    const neg = negativos[alt.codalt] || 0;
    const net = totales[alt.codalt] || 0;
    // Barra positiva (arriba del cero)
    if (pos > 0) {
      const h = pos * scaleY;
      svg.append(svgNS('rect', { x, y: CY - h, width: barW, height: h, fill: 'var(--positive)', 'fill-opacity': 0.8 }));
      svg.append(svgNS('text', { x: x + barW / 2, y: CY - h - 4, 'text-anchor': 'middle',
        'font-size': '10', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: 'var(--positive)' }, '+' + pos.toFixed(0)));    }
    // Barra negativa (abajo del cero)
    if (neg > 0) {
      const h = neg * scaleY;
      svg.append(svgNS('rect', { x, y: CY, width: barW, height: h, fill: 'var(--danger)', 'fill-opacity': 0.8 }));
      svg.append(svgNS('text', { x: x + barW / 2, y: CY + h + 12, 'text-anchor': 'middle',
        'font-size': '10', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: 'var(--danger)' }, '−' + neg.toFixed(0)));    }
    // Línea de balance neto
    const yNet = CY - net * scaleY;
    svg.append(svgNS('line', { x1: x - 4, y1: yNet, x2: x + barW + 4, y2: yNet,
      stroke: '#1f2937', 'stroke-width': 2.5, 'stroke-dasharray': '4,2' }));
    // Etiqueta nombre alt
    const tLabel = svgNS('text', { x: x + barW / 2, y: H - 18, 'text-anchor': 'middle',
      'font-size': '10.5', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: '#333' });
    tLabel.textContent = 'Alt ' + alt.codalt;
    svg.append(tLabel);
    const tDesc = svgNS('text', { x: x + barW / 2, y: H - 6, 'text-anchor': 'middle',
      'font-size': '9', 'font-family': 'Arial, sans-serif', fill: '#666' });
    tDesc.textContent = (alt.nombre || '').substring(0, 18);
    svg.append(tDesc);
    // Balance neto numérico al lado
    const tNet = svgNS('text', { x: x + barW + 6, y: yNet + 3, 'text-anchor': 'start',
      'font-size': '10', 'font-weight': '700', 'font-family': 'Arial, sans-serif',
      fill: net < 0 ? 'var(--danger)' : net > 0 ? 'var(--positive)' : '#333' });
    tNet.textContent = L('neto ', 'net ') + (net >= 0 ? '+' : '') + net.toFixed(0);
    svg.append(tNet);
  });

  return svg;
}

// ── Tarta/barras por categoría de juicio ──
function renderCategorias(alternativas, efectosAll, juicPorEf) {
  const categorias = CATEGORIAS_JUICIO;
  const counts = {};
  for (const alt of alternativas) {
    counts[alt.codalt] = Object.fromEntries(categorias.map(c => [c.value, 0]));
    const efs = efectosAll.filter(e => e.codalt === alt.codalt);
    for (const ef of efs) {
      const cat = juicPorEf.get(ef.id)?.categoria;
      if (cat && counts[alt.codalt][cat] != null) counts[alt.codalt][cat]++;
    }
  }

  // Colores fijos por categoría
  const colorCat = {
    positivo: '#15803d', compatible: '#65a30d', moderado: '#ca8a04',
    severo: '#dc2626', critico: '#7f1d1d'
  };

  // Barras apiladas horizontales por alternativa
  const rowH = 38;
  const H = 50 + alternativas.length * rowH;
  const W = 760, labelW = 160;
  const barArea = W - labelW - 20;

  const svg = svgNS('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', style: 'background:#fff;border:1px solid var(--border);border-radius:6px;max-height:' + H + 'px' });

  // Leyenda arriba
  let lx = labelW;
  for (const c of categorias) {
    svg.append(svgNS('rect', { x: lx, y: 10, width: 14, height: 12, fill: colorCat[c.value] }));
    const lbl = svgNS('text', { x: lx + 18, y: 20, 'font-size': '10.5', 'font-family': 'Arial, sans-serif', fill: '#333' });
    lbl.textContent = c.label;
    svg.append(lbl);
    lx += 130;
  }

  alternativas.forEach((alt, i) => {
    const y = 40 + i * rowH;
    // Etiqueta alt
    svg.append(svgNS('text', { x: labelW - 8, y: y + 18, 'text-anchor': 'end',
      'font-size': '11', 'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: '#333' }, 'Alt ' + alt.codalt + ' · ' + (alt.nombre || '').substring(0, 14)));    // Total
    const total = categorias.reduce((s, c) => s + counts[alt.codalt][c.value], 0);
    if (total === 0) {
      svg.append(svgNS('text', { x: labelW + 10, y: y + 18, 'font-size': '10.5',
        'font-style': 'italic', 'font-family': 'Arial, sans-serif', fill: '#999' }, L('sin efectos', 'no effects')));      return;
    }
    let xCur = labelW + 10;
    for (const c of categorias) {
      const n = counts[alt.codalt][c.value];
      if (n === 0) continue;
      const w = (n / total) * (barArea - 10);
      svg.append(svgNS('rect', { x: xCur, y: y + 4, width: w, height: 28, fill: colorCat[c.value] }));
      if (w > 22) {
        svg.append(svgNS('text', { x: xCur + w / 2, y: y + 22, 'text-anchor': 'middle',
          'font-size': '11', 'font-weight': '700', 'font-family': 'Arial, sans-serif', fill: '#fff' }, n));      }
      xCur += w;
    }
    // Total a la derecha
    svg.append(svgNS('text', { x: xCur + 6, y: y + 22, 'font-size': '10.5',
      'font-weight': '600', 'font-family': 'Arial, sans-serif', fill: '#333' }, 'Σ ' + total));  });

  return svg;
}

// svgNS ahora viene de '../ui.js' (helper central)
