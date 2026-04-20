// views/caracterization.js — Identificar y caracterizar efectos.
// Modelo IMPRO3: Magnitud (cualitativa o cuantitativa) × Incidencia = Importancia.

import { el, toast, confirmDialog, openModal } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import {
  ATRIBUTOS_INCIDENCIA, ESCALA_CALIDAD,
  emptyCaracterizacion, calcularIncidencia,
  magnitudCualitativa, calcularImportancia,
  calcularResultadosCualitativo, calcularResultadosCuantitativo,
  calcularMagnitudCuantitativa, interpolarFuncionTransformacion,
  indicadoresPorFactor, getIndicador, getAllIndicadores, buscarIndicadores,
  loadCustomIndicadoresFromFile,
  FASES_PROYECTO, EVOLUCION_TEMPORAL, SIGNOS,
} from '../methodology.js';
import { getDefaults } from './defaults.js';
import { puedeCrear } from '../licensing.js';
import { dialogoLimiteAlcanzado } from './license-dialog.js';

export async function renderCaracterization(root, { go }) {
  const file = state.getFile();
  const proj = state.getProject();
  const alt  = state.getAlt();
  const cfg  = await getDefaults(file);

  const acciones  = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro && a.codalt === alt.codalt);
  const factores  = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);
  const efectos   = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro && e.codalt === alt.codalt);

  if (acciones.length === 0 || factores.length === 0) {
    root.append(el('div', { class: 'panel' },
      el('h2', {}, t('carac.title')),
      el('p', { class: 'muted' },
        t('carac.emptyInventory') + ' ',
        el('a', { href: '#', onclick: e => { e.preventDefault(); go('actions'); } }, t('carac.actions')),
        ' · ',
        el('a', { href: '#', onclick: e => { e.preventDefault(); go('factors'); } }, t('carac.factors')))));
    return;
  }

  const factoresHoja = factores.filter(f => !factores.some(x => x.parentId === f.id));
  const accionesHoja = acciones.filter(a => !acciones.some(x => x.parentId === a.id));

  let selectedAccionId = accionesHoja[0]?.id ?? null;
  let selectedFactorId = factoresHoja[0]?.id ?? null;
  let selectedEfectoId = null;
  // Si veníamos de la matriz con un cruce concreto
  if (window.__matrixGoto) {
    if (accionesHoja.find(a => a.id === window.__matrixGoto.accionId)) selectedAccionId = window.__matrixGoto.accionId;
    if (factoresHoja.find(f => f.id === window.__matrixGoto.factorId)) selectedFactorId = window.__matrixGoto.factorId;
    delete window.__matrixGoto;
  }

  const accSel = el('select', { size: 12, onchange: e => { selectedAccionId = Number(e.target.value); refreshDetail(); } });
  const facSel = el('select', { size: 12, onchange: e => { selectedFactorId = Number(e.target.value); refreshDetail(); } });
  const efectoList = el('select', { size: 12, onchange: e => { selectedEfectoId = Number(e.target.value); cargarEfecto(Number(e.target.value)); } });
  const detail = el('div', { class: 'panel', style: { gridColumn: '1 / -1' } });

  function refreshLists() {
    accSel.innerHTML = '';
    for (const a of accionesHoja) accSel.append(el('option', { value: a.id, selected: a.id === selectedAccionId }, `${a.codigo || ''} · ${a.nombre}`));
    facSel.innerHTML = '';
    for (const f of factoresHoja) facSel.append(el('option', { value: f.id, selected: f.id === selectedFactorId }, `${f.codigo || ''} · ${f.nombre}`));
    efectoList.innerHTML = '';
    for (const ef of efectos) {
      const a = acciones.find(x => x.id === ef.accionId);
      const f = factores.find(x => x.id === ef.factorId);
      const tag = ef.tipoValoracion === 'cuantitativa' ? '📐' : ef.tipoValoracion === 'cualitativa' ? '📊' : '✎';
      efectoList.append(el('option', { value: ef.id, selected: ef.id === selectedEfectoId },
        `${tag} ${a?.codigo || '?'} → ${f?.codigo || '?'} · ${f?.nombre || ''}`));
    }
  }

  function refreshDetail() {
    const accion = acciones.find(a => a.id === selectedAccionId);
    const factor = factores.find(f => f.id === selectedFactorId);
    if (!accion || !factor) {
      detail.innerHTML = '';
      detail.append(el('p', { class: 'muted' }, t('carac.selectAct')));
      return;
    }
    const ya = efectos.find(e => e.accionId === selectedAccionId && e.factorId === selectedFactorId);
    if (ya) {
      // Effect already identified → load it straight into the editor.
      selectedEfectoId = ya.id;
      cargarEfecto(ya.id);
      return;
    }
    detail.innerHTML = '';
    detail.append(el('h3', {}, `${accion.codigo || ''} “${accion.nombre}”  ✕  ${factor.codigo || ''} “${factor.nombre}”`));
    detail.append(el('button', { class: 'primary', onclick: () => crearEfecto(accion, factor) }, t('carac.identify')));
  }

  async function crearEfecto(accion, factor) {
    if (!puedeCrear('efectosPorAlternativa', efectos.length)) {
      dialogoLimiteAlcanzado('efectosPorAlternativa');
      return;
    }
    const ef = {
      codpro: proj.codpro, codalt: alt.codalt,
      accionId: accion.id, factorId: factor.id,
      claseEfecto: 'significativo',
      tipoValoracion: cfg.tipoValPorClase?.significativo || 'cualitativa',
      descripcion: '',
    };
    const id = await file.put('efectos', ef); ef.id = id;
    efectos.push(ef);
    await file.put('caracterizaciones', { efectoId: id, ...emptyCaracterizacion() });
    selectedEfectoId = id;
    await state.refreshCounts();
    refreshLists();
    cargarEfecto(id);
  }

  async function cargarEfecto(id) {
    const ef = efectos.find(e => e.id === id);
    if (!ef) return;
    selectedAccionId = ef.accionId; selectedFactorId = ef.factorId;
    refreshLists();
    const car = (await file.get('caracterizaciones', id)) || { efectoId: id, ...emptyCaracterizacion() };
    renderEditor(ef, car);
  }

  // ═══════════════════════════════════════════════════════════
  // EDITOR PRINCIPAL
  // ═══════════════════════════════════════════════════════════
  function renderEditor(ef, car) {
    detail.innerHTML = '';
    const accion = acciones.find(a => a.id === ef.accionId);
    const factor = factores.find(f => f.id === ef.factorId);
    detail.append(el('h3', {},
      L(`Efecto: ${accion?.codigo} «${accion?.nombre}» ✕ ${factor?.codigo} «${factor?.nombre}»`,
        `Effect: ${accion?.codigo} “${accion?.nombre}” ✕ ${factor?.codigo} “${factor?.nombre}”`)));

    // -- Clase, tipo, descripción --
    const inDesc = el('textarea', { value: ef.descripcion || '', oninput: e => ef.descripcion = e.target.value });
    const claseLabels = {
      importante:    L('Importante',    'Important'),
      significativo: L('Significativo', 'Significant'),
      despreciable:  L('Despreciable',  'Negligible'),
    };
    const inClase = el('select', { onchange: e => { ef.claseEfecto = e.target.value; ef.tipoValoracion = cfg.tipoValPorClase?.[ef.claseEfecto] || ef.tipoValoracion; renderEditor(ef, car); } },
      ['importante','significativo','despreciable'].map(c => el('option', { value: c, selected: ef.claseEfecto === c }, claseLabels[c])));
    const inTipo = el('select', { onchange: e => { ef.tipoValoracion = e.target.value; renderEditor(ef, car); } },
      [['cualitativa', L('Cualitativa', 'Qualitative')],
       ['cuantitativa', L('Cuantitativa', 'Quantitative')],
       ['enjuiciamiento', L('Simple enjuiciamiento', 'Simple judgment')]]
        .map(([v,l]) => el('option', { value: v, selected: ef.tipoValoracion === v }, l)));
    // Selector de SIGNO del impacto
    const inSigno = el('select', { onchange: e => {
      car.signoManual = e.target.value || null;
      if (detail._recalcTotal) detail._recalcTotal();
      if (detail._recalcMagnitud) detail._recalcMagnitud();
    } });
    inSigno.append(el('option', { value: '' }, L('— automático (según magnitud) —', '— automatic (from magnitude) —')));
    for (const s of SIGNOS) inSigno.append(el('option', { value: s.value, selected: car.signoManual === s.value }, s.label));

    detail.append(el('div', { class: 'row' },
      el('label', { class: 'field' }, el('span', {}, L('Clase de efecto', 'Effect class')), inClase),
      el('label', { class: 'field' }, el('span', {}, L('Tipo de valoración', 'Valuation type')), inTipo),
      el('label', { class: 'field' }, el('span', {
        title: L('Si lo deja en automático, el signo se deduce del cambio de calidad (CON-SIN). Si marca negativo o positivo, se fuerza ese signo.',
                 'If left automatic, the sign follows the change in quality (WITH - WITHOUT). Selecting negative or positive forces that sign.')
      }, L('Signo del impacto', 'Impact sign')), inSigno)));
    detail.append(el('label', { class: 'field' }, el('span', {}, L('Descripción del efecto', 'Effect description')), inDesc));

    // ══ PANEL DE MAGNITUD ══
    if (ef.tipoValoracion === 'cualitativa') renderMagnitudCualitativa(detail, ef, car, factor);
    else if (ef.tipoValoracion === 'cuantitativa') renderMagnitudCuantitativa(detail, ef, car, factor);
    else detail.append(el('p', { class: 'muted', style: { fontStyle: 'italic', marginTop: '12px' } },
      L('Simple enjuiciamiento: el juicio se emitirá directamente sin valoración numérica.',
        'Simple judgment: the judgment is issued directly, with no numerical valuation.')));

    // ══ PANEL DE INCIDENCIA (común a cualitativa y cuantitativa) ══
    if (ef.tipoValoracion !== 'enjuiciamiento') {
      renderIncidencia(detail, car, ef, factor);
    }

    // ══ PANEL TEMPORAL ══
    renderTemporal(detail, car, ef);

    // -- Botones --
    detail.append(el('div', { class: 'toolbar', style: { marginTop: '14px' } },
      el('button', { class: 'primary', onclick: () => guardar(ef, car, factor) }, L('Guardar', 'Save')),
      el('button', { class: 'secondary', onclick: () => go('judgment') }, L('Ir a Juicio »', 'Go to Judgment »')),
      el('button', { class: 'danger', onclick: () => eliminar(ef) }, L('Eliminar efecto', 'Delete effect'))));
  }

  // ═══════════════════════════════════════════════════════════
  // ANÁLISIS TEMPORAL: cuándo se manifiesta el efecto
  // ═══════════════════════════════════════════════════════════
  function renderTemporal(container, car, ef) {
    container.append(el('h3', { style: 'margin-top:16px;border-top:1px solid var(--border-2);padding-top:12px' },
      L('⏱️ Análisis temporal', '⏱️ Time-course analysis')));
    container.append(el('p', { class: 'small muted' },
      L('Define cuándo y cómo se manifiesta este efecto a lo largo de la vida del proyecto. La fase predefinida ajusta inicio y duración.',
        'Define when and how this effect unfolds across the project’s life. The preset phase sets start and duration.')));

    const inFase = el('select', { onchange: e => {
      car.fase = e.target.value;
      const f = FASES_PROYECTO.find(x => x.value === car.fase);
      if (f) { car.mesInicio = f.defaultStart; car.mesFin = f.defaultStart + f.defaultDuration; renderTemporal2(); }
    } });
    inFase.append(el('option', { value: '' }, L('— Sin asignar —', '— Unassigned —')));
    for (const f of FASES_PROYECTO) inFase.append(el('option', { value: f.value, selected: car.fase === f.value }, f.label));

    const inEvol = el('select', { onchange: e => car.evolucionTemporal = e.target.value });
    inEvol.append(el('option', { value: '' }, L('— Sin especificar —', '— Unspecified —')));
    for (const e of EVOLUCION_TEMPORAL) inEvol.append(el('option', { value: e.value, selected: car.evolucionTemporal === e.value }, e.label));

    const inIni = el('input', { type: 'number', min: '0', value: car.mesInicio ?? '', placeholder: '0',
      style: 'width:80px', oninput: e => car.mesInicio = e.target.value === '' ? null : Number(e.target.value) });
    const inFin = el('input', { type: 'number', min: '0', value: car.mesFin ?? '', placeholder: '240',
      style: 'width:80px', oninput: e => car.mesFin = e.target.value === '' ? null : Number(e.target.value) });

    const tempCtrls = el('div');
    function renderTemporal2() {
      tempCtrls.innerHTML = '';
      tempCtrls.append(
        el('div', { class: 'row' },
          el('label', { class: 'field' }, el('span', {}, L('Fase del proyecto', 'Project phase')), inFase),
          el('label', { class: 'field' }, el('span', {}, L('Patrón de evolución', 'Evolution pattern')), inEvol)),
        el('div', { class: 'row' },
          el('label', { class: 'field' }, el('span', {}, L('Mes inicio (desde inicio del proyecto)', 'Start month (from project start)')), inIni),
          el('label', { class: 'field' }, el('span', {}, L('Mes fin', 'End month')), inFin),
          el('div', { class: 'field' },
            el('span', {}, L('Duración', 'Duration')),
            el('div', { style: 'padding:6px;background:var(--panel-2);border-radius:4px' },
              (car.mesInicio != null && car.mesFin != null) ? L(`${Math.max(0, car.mesFin - car.mesInicio)} meses`, `${Math.max(0, car.mesFin - car.mesInicio)} months`) : '—'))));
      // Refresh inputs current values
      inIni.value = car.mesInicio ?? '';
      inFin.value = car.mesFin ?? '';
    }
    container.append(tempCtrls);
    renderTemporal2();
  }

  // ═══════════════════════════════════════════════════════════
  // MAGNITUD CUALITATIVA: Calidad SIN / CON (escala 1-5)
  // ═══════════════════════════════════════════════════════════
  function renderMagnitudCualitativa(container, ef, car, factor) {
    container.append(el('h3', { style: { marginTop: '16px', borderTop: '1px solid var(--border-2)', paddingTop: '12px' } },
      L('📊 Magnitud — Valoración cualitativa', '📊 Magnitude — Qualitative valuation')));
    container.append(el('p', { class: 'small muted' },
      L('Estime la calidad ambiental del factor SIN y CON el proyecto. La magnitud es la diferencia.',
        'Estimate environmental quality of the factor WITHOUT and WITH the project. Magnitude is the difference.')));

    const mkSel = (val, onChange) => {
      const s = el('select', { onchange: e => onChange(Number(e.target.value)) });
      s.append(el('option', { value: '' }, L('— Seleccione —', '— Select —')));
      for (const e of ESCALA_CALIDAD) s.append(el('option', { value: e.value, selected: val === e.value }, `${e.value}. ${e.label} (${(e.normalized*100).toFixed(0)}%)`));
      return s;
    };
    const selSin = mkSel(car.calidadSinCual, v => { car.calidadSinCual = v || null; recalcCual(); });
    const selCon = mkSel(car.calidadConCual, v => { car.calidadConCual = v || null; recalcCual(); });

    const mbMag = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('Magnitud', 'Magnitude')), el('div', { class: 'val' }, '—'));

    container.append(el('div', { class: 'row' },
      el('label', { class: 'field' }, el('span', {}, L('Calidad SIN proyecto', 'Quality WITHOUT project')), selSin),
      el('label', { class: 'field' }, el('span', {}, L('Calidad CON proyecto', 'Quality WITH project')), selCon),
      el('div', { style: { flex: '0 0 140px' } }, mbMag)));

    function recalcCual() {
      const m = magnitudCualitativa(car.calidadSinCual, car.calidadConCual);
      mbMag.querySelector('.val').textContent = m != null ? (m * 100).toFixed(1) : '—';
      mbMag.querySelector('.val').style.color = m != null ? (m < 0 ? 'var(--danger)' : m > 0 ? 'var(--positive)' : '') : '';
      // Trigger recalc total si el panel de incidencia tiene recalc
      if (container._recalcTotal) container._recalcTotal();
    }
    container._recalcMagnitud = recalcCual;
    recalcCual();
  }

  // ═══════════════════════════════════════════════════════════
  // MAGNITUD CUANTITATIVA: Indicador + Función de Transformación
  // ═══════════════════════════════════════════════════════════
  function renderMagnitudCuantitativa(container, ef, car, factor) {
    const factorCode = factor?.codigo || '';
    const indicDisp = indicadoresPorFactor(factorCode);

    container.append(el('h3', { style: { marginTop: '16px', borderTop: '1px solid var(--border-2)', paddingTop: '12px' } },
      L('📐 Magnitud — Valoración cuantitativa', '📐 Magnitude — Quantitative valuation')));

    // Selector de indicador — primero los del factor si hay
    const selInd = el('select', { onchange: () => { car.indicadorCode = selInd.value || null; renderIndPanel(); } });
    function poblarSelector() {
      selInd.innerHTML = '';
      selInd.append(el('option', { value: '' }, L('— Seleccione un indicador —', '— Select an indicator —')));
      const items = indicadoresPorFactor(factorCode);
      if (items.length > 0) {
        const grp = el('optgroup', { label: L(`Indicadores del factor ${factorCode} (${items.length})`,
                                              `Indicators for factor ${factorCode} (${items.length})`) });
        for (const ind of items) grp.append(el('option', { value: ind.code, selected: car.indicadorCode === ind.code }, `${ind.code} · ${ind.name}${ind.unit ? ' (' + ind.unit + ')' : ''}`));
        selInd.append(grp);
      }
      // Si el indicador seleccionado no está entre los del factor, añadirlo como opción extra
      if (car.indicadorCode) {
        const sel = getIndicador(car.indicadorCode);
        if (sel && !items.some(i => i.code === car.indicadorCode)) {
          const grp2 = el('optgroup', { label: L('Indicador seleccionado (de otro factor)', 'Selected indicator (from another factor)') });
          grp2.append(el('option', { value: sel.code, selected: true }, `${sel.code} · ${sel.name}${sel.unit ? ' (' + sel.unit + ')' : ''}`));
          selInd.append(grp2);
        }
      }
    }
    poblarSelector();

    const btnBuscar = el('button', { class: 'secondary', style: 'margin-left:8px',
      onclick: () => abrirBuscadorIndicadores(factorCode, (ind) => {
        car.indicadorCode = ind.code;
        poblarSelector();
        renderIndPanel();
      })}, L('🔍 Buscar en todos los indicadores…', '🔍 Search across all indicators…'));

    container.append(el('label', { class: 'field' },
      el('span', {}, L('Indicador de impacto', 'Impact indicator')),
      el('div', { style: 'display:flex;gap:8px;align-items:center' },
        el('div', { style: 'flex:1' }, selInd),
        btnBuscar)));

    if (indicDisp.length === 0) {
      container.append(el('p', { class: 'small muted' },
        L(`⚠ No hay indicadores predefinidos para el factor «${factorCode}». Use el botón «Buscar en todos los indicadores» para elegir uno adecuado del catálogo general o créelo en el módulo Indicadores.`,
          `⚠ No predefined indicators for factor “${factorCode}”. Use "Search across all indicators" to pick one from the general catalogue, or create one in the Indicators module.`)));
    }

    const indPanel = el('div');
    container.append(indPanel);

    function renderIndPanel() {
      indPanel.innerHTML = '';
      const ind = car.indicadorCode ? getIndicador(car.indicadorCode) : null;
      if (!ind) { indPanel.append(el('p', { class: 'muted small' }, L('Seleccione un indicador.', 'Select an indicator.'))); return; }

      indPanel.append(el('p', { class: 'small muted' }, ind.description));

      // Canvas función de transformación (tamaño mayor; se redimensiona al ancho disponible)
      const canvas = el('canvas', { width: 540, height: 260,
        style: { border: '1px solid var(--border)', borderRadius: '4px', background: '#fff', display: 'block', width: '100%', height: 'auto', maxHeight: '300px' } });

      // Inputs valor SIN / CON
      const inSin = el('input', { type: 'number', step: 'any', value: car.valorSin ?? '', placeholder: `${ind.min} – ${ind.max}`,
        oninput: e => { car.valorSin = e.target.value !== '' ? Number(e.target.value) : null; recalcCuant(); } });
      const inCon = el('input', { type: 'number', step: 'any', value: car.valorCon ?? '', placeholder: `${ind.min} – ${ind.max}`,
        oninput: e => { car.valorCon = e.target.value !== '' ? Number(e.target.value) : null; recalcCuant(); } });

      const mbCalSin = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('Calidad SIN', 'Quality WITHOUT')), el('div', { class: 'val' }, '—'));
      const mbCalCon = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('Calidad CON', 'Quality WITH')), el('div', { class: 'val' }, '—'));
      const mbMag    = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('Magnitud', 'Magnitude')), el('div', { class: 'val' }, '—'));

      // Layout en 2 columnas: izquierda la gráfica, derecha inputs + cajas de resultados
      const columnaIzq = el('div', {},
        el('h4', { style: { margin: '0 0 4px', color: 'var(--melissa-gris-2)' } }, L('📈 Función de transformación', '📈 Transformation function')),
        el('p', { class: 'small muted', style: { margin: '0 0 6px' } },
          L(`Rango: ${ind.min} – ${ind.max} ${ind.unit}  |  ${ind.points.length} puntos  |  ${ind.curveType === 'curve' ? 'spline cúbico' : 'lineal'}`,
            `Range: ${ind.min} – ${ind.max} ${ind.unit}  |  ${ind.points.length} points  |  ${ind.curveType === 'curve' ? 'cubic spline' : 'linear'}`)),
        canvas);

      const columnaDer = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
        el('label', { class: 'field', style: { margin: 0 } }, el('span', {}, L(`Valor SIN proyecto (${ind.unit})`, `Value WITHOUT project (${ind.unit})`)), inSin),
        el('label', { class: 'field', style: { margin: 0 } }, el('span', {}, L(`Valor CON proyecto (${ind.unit})`, `Value WITH project (${ind.unit})`)), inCon),
        el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' } }, mbCalSin, mbCalCon, mbMag));

      indPanel.append(el('div', {
        class: 'panel',
        style: { background: 'var(--panel-2)', display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '16px', alignItems: 'start' }
      }, columnaIzq, columnaDer));

      function recalcCuant() {
        const mc = calcularMagnitudCuantitativa(ind, car.valorSin, car.valorCon);
        drawFT(canvas, ind, car.valorSin, car.valorCon);
        if (mc) {
          mbCalSin.querySelector('.val').textContent = (mc.calidadSin * 100).toFixed(1) + '%';
          mbCalCon.querySelector('.val').textContent = (mc.calidadCon * 100).toFixed(1) + '%';
          mbMag.querySelector('.val').textContent = (mc.magnitud * 100).toFixed(1);
          mbMag.querySelector('.val').style.color = mc.magnitud < 0 ? 'var(--danger)' : mc.magnitud > 0 ? 'var(--positive)' : '';
          car.calidadSin = mc.calidadSin;
          car.calidadCon = mc.calidadCon;
          car.magnitud = mc.magnitud;
        } else {
          mbCalSin.querySelector('.val').textContent = '—';
          mbCalCon.querySelector('.val').textContent = '—';
          mbMag.querySelector('.val').textContent = '—';
          car.magnitud = null;
        }
        if (container._recalcTotal) container._recalcTotal();
      }
      container._recalcMagnitud = recalcCuant;
      recalcCuant();
      drawFT(canvas, ind, car.valorSin, car.valorCon);
    }
    renderIndPanel();
  }

  // ═══════════════════════════════════════════════════════════
  // INCIDENCIA + RESULTADOS (común a cualitativa y cuantitativa)
  // ═══════════════════════════════════════════════════════════
  function renderIncidencia(container, car, ef, factor) {
    container.append(el('h3', { style: { marginTop: '16px', borderTop: '1px solid var(--border-2)', paddingTop: '12px' } },
      L('🔧 Incidencia — Atributos correctores', '🔧 Incidence — Correction attributes')));
    container.append(el('p', { class: 'small muted' },
      L('Estos atributos corrigen la magnitud (±15% por defecto). El resultado es la IMPORTANCIA del impacto.',
        'These attributes correct the magnitude (±15% by default). The result is the IMPORTANCE of the impact.')));

    const attrGrid = el('div', { class: 'attr-grid' });
    for (const [attr, def] of Object.entries(ATRIBUTOS_INCIDENCIA)) {
      const fs = el('fieldset');
      fs.append(el('legend', {}, def.label));
      for (const opt of def.options) {
        const rid = `r-${attr}-${opt.value}`;
        const r = el('input', { type: 'radio', name: attr, id: rid, value: opt.value, checked: car[attr] === opt.value,
                                onchange: () => { car[attr] = opt.value; recalcTotal(); } });
        fs.append(el('label', { for: rid }, r, opt.label));
      }
      attrGrid.append(fs);
    }
    container.append(attrGrid);

    // Resultados finales
    const mbInc = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('Incidencia', 'Incidence')), el('div', { class: 'val' }, '—'));
    const mbImp = el('div', { class: 'mb' }, el('div', { class: 'lbl' }, L('IMPORTANCIA', 'IMPORTANCE')), el('div', { class: 'val', style: { fontSize: '26px' } }, '—'));
    container.append(el('div', { class: 'magnitude-box', style: { gridTemplateColumns: '1fr 1fr' } }, mbInc, mbImp));

    function recalcTotal() {
      const inc = calcularIncidencia(car, cfg.formulaIncidencia, cfg.porcentajeCorreccion);
      mbInc.querySelector('.val').textContent = inc != null ? inc.toFixed(3) : '—';

      // Obtener magnitud según tipo
      let mag = null;
      if (ef.tipoValoracion === 'cualitativa') {
        mag = magnitudCualitativa(car.calidadSinCual, car.calidadConCual);
      } else if (ef.tipoValoracion === 'cuantitativa') {
        mag = car.magnitud;
      }
      const imp = calcularImportancia(mag, inc, car);
      mbImp.querySelector('.val').textContent = imp != null ? imp.toFixed(2) : '—';
      mbImp.querySelector('.val').style.color = imp != null ? (imp < 0 ? 'var(--danger)' : imp > 0 ? 'var(--positive)' : '') : '';

      car.incidencia = inc;
      car.importancia = imp;
    }
    container._recalcTotal = recalcTotal;
    recalcTotal();
  }

  // ═══════════════════════════════════════════════════════════
  // GUARDAR / ELIMINAR
  // ═══════════════════════════════════════════════════════════
  async function guardar(ef, car, factor) {
    // Recalcular resultados finales
    if (ef.tipoValoracion === 'cualitativa') {
      const res = calcularResultadosCualitativo(car, cfg.formulaIncidencia, cfg.porcentajeCorreccion);
      Object.assign(car, res);
    } else if (ef.tipoValoracion === 'cuantitativa') {
      const ind = car.indicadorCode ? getIndicador(car.indicadorCode) : null;
      if (ind) {
        const res = calcularResultadosCuantitativo(car, ind, cfg.formulaIncidencia, cfg.porcentajeCorreccion);
        Object.assign(car, res);
      }
    }
    await file.put('caracterizaciones', car);
    await file.put('efectos', ef);
    toast(L('Caracterización guardada.', 'Characterisation saved.'));
  }

  async function eliminar(ef) {
    if (!await confirmDialog(
          L('¿Eliminar este efecto y su caracterización/juicio?', 'Delete this effect together with its characterisation and judgment?'),
          { danger: true, okLabel: L('Eliminar', 'Delete') })) return;
    await file.del('efectos', ef.id);
    await file.del('caracterizaciones', ef.id).catch(() => {});
    await file.del('juicios', ef.id).catch(() => {});
    const i = efectos.findIndex(x => x.id === ef.id);
    if (i >= 0) efectos.splice(i, 1);
    selectedEfectoId = null;
    await state.refreshCounts();
    refreshLists(); refreshDetail();
  }

  // ═══════════════════════════════════════════════════════════
  // MOUNT
  // ═══════════════════════════════════════════════════════════
  const grid = el('div', { class: 'carac-grid' },
    el('div', { class: 'panel' }, el('h3', {}, t('carac.actions')), accSel),
    el('div', { class: 'panel' }, el('h3', {}, t('carac.factors')), facSel),
    el('div', { class: 'panel' }, el('h3', {}, t('carac.identified')), efectoList),
    detail);
  root.append(el('div', { class: 'panel' },
    el('h2', {}, t('carac.title')),
    el('p', { class: 'muted small' }, t('carac.model'))),
    grid);
  refreshLists(); refreshDetail();
}

/** Dibuja la función de transformación en un mini canvas (con soporte de splines). */
function drawFT(canvas, ind, valorSin, valorCon) {
  // HiDPI: escalar el canvas interno para pantallas retina
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width > 0 && canvas.width !== Math.round(rect.width * dpr)) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round((rect.height || 260) * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = canvas.width / dpr, H = canvas.height / dpr;
  const pad = { l: 46, r: 14, t: 12, b: 32 };
  const gw = W - pad.l - pad.r, gh = H - pad.t - pad.b;
  ctx.clearRect(0, 0, W, H);
  // grid suave
  ctx.strokeStyle = '#f0f0f0'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    const y = pad.t + (gh * i) / 10;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
    const x = pad.l + (gw * i) / 10;
    ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, H - pad.b); ctx.stroke();
  }
  ctx.strokeStyle = '#888'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();
  ctx.fillStyle = '#555'; ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(ind.min), pad.l, H - 8);
  ctx.fillText(String(((ind.min + ind.max) / 2).toFixed(ind.max - ind.min >= 10 ? 0 : 1)), pad.l + (W - pad.l - pad.r) / 2, H - 8);
  ctx.fillText(String(ind.max), W - pad.r, H - 8);
  ctx.textAlign = 'right';
  ctx.fillText('100%', pad.l - 5, pad.t + 10);
  ctx.fillText('50%',  pad.l - 5, pad.t + (H - pad.t - pad.b) / 2 + 4);
  ctx.fillText('0%',   pad.l - 5, H - pad.b);
  // Etiqueta del eje X
  ctx.textAlign = 'center';
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#777';
  ctx.fillText(ind.unit || 'valor', pad.l + (W - pad.l - pad.r) / 2, H - 2);
  const pts = ind.points, xRange = ind.max - ind.min || 1;
  const toX = v => pad.l + ((v - ind.min) / xRange) * (W - pad.l - pad.r);
  const toY = q => pad.t + (1 - q) * (H - pad.t - pad.b);
  const tipo = ind.curveType || 'linear';
  ctx.strokeStyle = '#009999'; ctx.lineWidth = 2.5; ctx.beginPath();
  if (tipo === 'curve' && pts.length >= 3) {
    const n = 120;
    for (let k = 0; k <= n; k++) {
      const xv = ind.min + (k / n) * xRange;
      const yv = interpolarFuncionTransformacion(pts, xv, 'curve');
      const x = toX(xv), y = toY(Math.max(0, Math.min(1, yv)));
      k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
  } else {
    for (let i = 0; i < pts.length; i++) { const x = toX(pts[i][0]), y = toY(pts[i][1]); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  }
  ctx.stroke();
  ctx.fillStyle = '#009999';
  for (const [px, py] of pts) { ctx.beginPath(); ctx.arc(toX(px), toY(py), 3.5, 0, Math.PI * 2); ctx.fill(); }
  const drawMark = (val, color, label) => {
    if (val == null) return;
    const q = interpolarFuncionTransformacion(pts, val, tipo);
    const x = toX(val), y = toY(q);
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(x, H - pad.b); ctx.lineTo(x, y); ctx.lineTo(pad.l, y); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center';
    // Fondo blanco para la etiqueta
    const lblW = ctx.measureText(label).width + 6;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x - lblW / 2, H - pad.b + 14, lblW, 14);
    ctx.fillStyle = color;
    ctx.fillText(label, x, H - pad.b + 24);
  };
  drawMark(valorSin, '#1d4ed8', L('SIN', 'WITHOUT')); drawMark(valorCon, '#dc2626', L('CON', 'WITH'));
}

// ═══════════════════════════════════════════════════════════
// BUSCADOR GLOBAL DE INDICADORES
// ═══════════════════════════════════════════════════════════
function abrirBuscadorIndicadores(factorCodeRecomendado, onSelect) {
  const body = el('div', { style: 'display:flex;flex-direction:column;gap:10px;min-height:400px' });
  const inQ = el('input', { type: 'text',
    placeholder: L('Buscar por palabras (p. ej. ruido, agua, fauna, SO2, dB, hectáreas…)',
                   'Search by keywords (e.g. noise, water, fauna, SO2, dB, hectares…)'),
    autofocus: true });
  const stats = el('div', { class: 'small muted' });
  const listBox = el('div', { style: 'flex:1;overflow:auto;max-height:480px;border:1px solid var(--border);border-radius:6px;background:#fff' });

  let cerrar = () => {};
  let resultados = [];

  function renderLista() {
    listBox.innerHTML = '';
    const q = inQ.value;
    resultados = buscarIndicadores(q);
    // Ordenar: primero los del factor recomendado, luego los demás
    if (factorCodeRecomendado) {
      resultados.sort((a, b) => {
        const aF = (a.factor === factorCodeRecomendado) ? 0 : 1;
        const bF = (b.factor === factorCodeRecomendado) ? 0 : 1;
        if (aF !== bF) return aF - bF;
        return a.code.localeCompare(b.code);
      });
    }
    stats.textContent = L(
      `${resultados.length} indicador(es) ${q ? 'que contienen «' + q + '»' : 'en el catálogo'}${factorCodeRecomendado ? ' — los del factor ' + factorCodeRecomendado + ' aparecen primero' : ''}`,
      `${resultados.length} indicator(s) ${q ? 'matching "' + q + '"' : 'in the catalogue'}${factorCodeRecomendado ? ' — those for factor ' + factorCodeRecomendado + ' appear first' : ''}`);

    const limit = 200;
    for (let i = 0; i < Math.min(resultados.length, limit); i++) {
      const ind = resultados[i];
      const destacado = factorCodeRecomendado && ind.factor === factorCodeRecomendado;
      const badge = ind.source === 'impro3' ? '📦 IMPRO3' : (ind.custom ? '✨ CUSTOM' : '🔹 built-in');
      const row = el('div', {
        style: `padding:8px 12px;border-bottom:1px solid var(--border-2);cursor:pointer;display:flex;gap:10px;align-items:center;${destacado ? 'background:var(--impro-turquesa-soft)' : ''}`,
        onmouseenter: (ev) => ev.currentTarget.style.background = 'var(--accent-soft)',
        onmouseleave: (ev) => ev.currentTarget.style.background = destacado ? 'var(--impro-turquesa-soft)' : '',
      },
        el('div', { style: 'flex:1;min-width:0' },
          el('div', { style: 'font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' },
            el('span', { class: 'tag', style: 'margin-right:6px;font-size:10px' }, badge),
            ind.code + ' · ',
            el('span', { style: 'color:var(--melissa-gris-2)' }, ind.name)),
          el('div', { class: 'small muted' },
            L(`Factor: ${ind.factor || '—'}${ind.unit ? ' · Unidad: ' + ind.unit : ''} · Rango: ${ind.min} – ${ind.max}`,
              `Factor: ${ind.factor || '—'}${ind.unit ? ' · Unit: ' + ind.unit : ''} · Range: ${ind.min} – ${ind.max}`))),
        el('button', { class: 'secondary', style: 'padding:4px 10px',
          onclick: (ev) => { ev.stopPropagation(); abrirEditorRapido(ind, (editado) => { cerrar(); onSelect(editado); }); }}, L('✎ Editar y usar', '✎ Edit and use')),
        el('button', { class: 'primary', style: 'padding:4px 10px',
          onclick: (ev) => { ev.stopPropagation(); cerrar(); onSelect(ind); }}, L('Usar', 'Use')));
      listBox.append(row);
    }
    if (resultados.length > limit) {
      listBox.append(el('div', { class: 'small muted', style: 'padding:8px;text-align:center' },
        L(`Mostrando los primeros ${limit} de ${resultados.length} resultados. Afine la búsqueda para ver más.`,
          `Showing the first ${limit} of ${resultados.length} results. Refine the search to see more.`)));
    }
    if (resultados.length === 0) {
      listBox.append(el('div', { class: 'small muted', style: 'padding:20px;text-align:center' }, L('Ningún indicador coincide con la búsqueda.', 'No indicator matches the search.')));
    }
  }

  let searchDebounce = null;
  inQ.addEventListener('input', () => { clearTimeout(searchDebounce); searchDebounce = setTimeout(renderLista, 150); });

  body.append(
    el('div', { class: 'row' },
      el('label', { class: 'field', style: 'flex:1;margin:0' },
        el('span', {}, L('Buscar', 'Search')),
        inQ)),
    stats,
    listBox);

  const m = openModal({
    title: L('🔍 Seleccione un indicador del catálogo', '🔍 Select an indicator from the catalogue'),
    body,
    width: '900px',
    actions: [{ label: L('Cancelar', 'Cancel'), kind: 'secondary', onClick: ({ close }) => close() }],
  });
  cerrar = m.close;
  renderLista();
  setTimeout(() => inQ.focus(), 100);
}

/** Editor rápido del indicador seleccionado antes de aplicarlo.
 * Crea una copia custom editable del indicador (sin modificar el original).
 */
async function abrirEditorRapido(base, onDone) {
  const copia = JSON.parse(JSON.stringify(base));
  copia.code = base.source === 'impro3' || base.custom ? base.code + '-ED' : 'CUST-' + base.code;
  copia.custom = true;
  delete copia.source;

  const inName = el('input', { type: 'text', value: copia.name, oninput: e => copia.name = e.target.value });
  const inUnit = el('input', { type: 'text', value: copia.unit || '', oninput: e => copia.unit = e.target.value });
  const inFactor = el('input', { type: 'text', value: copia.factor || '', oninput: e => copia.factor = e.target.value });
  const inMin = el('input', { type: 'number', step: 'any', value: copia.min, oninput: e => copia.min = Number(e.target.value) });
  const inMax = el('input', { type: 'number', step: 'any', value: copia.max, oninput: e => copia.max = Number(e.target.value) });
  const selCurve = el('select', { onchange: e => copia.curveType = e.target.value },
    el('option', { value: 'linear', selected: copia.curveType === 'linear' }, L('Lineal', 'Linear')),
    el('option', { value: 'curve', selected: copia.curveType === 'curve' }, L('Curva (spline)', 'Curve (spline)')));

  // Tabla de puntos editable
  const pointsBody = el('tbody');
  function redrawPoints() {
    pointsBody.innerHTML = '';
    copia.points.forEach((p, i) => {
      pointsBody.append(el('tr', {},
        el('td', {}, '#' + (i + 1)),
        el('td', {}, el('input', { type: 'number', step: 'any', value: p[0], style: 'width:90px',
          oninput: e => copia.points[i][0] = Number(e.target.value) })),
        el('td', {}, el('input', { type: 'number', step: 'any', value: p[1], min: 0, max: 1, style: 'width:90px',
          oninput: e => copia.points[i][1] = Math.max(0, Math.min(1, Number(e.target.value))) })),
        el('td', {}, el('button', { class: 'danger', style: 'padding:2px 8px',
          onclick: () => { if (copia.points.length > 2) { copia.points.splice(i, 1); redrawPoints(); } }}, '×'))));
    });
  }
  redrawPoints();

  const m = openModal({
    title: L(`✎ Editar indicador «${base.code}» antes de aplicar`, `✎ Edit indicator “${base.code}” before applying`),
    body: el('div', {},
      el('p', { class: 'small muted' },
        L('Se creará una copia editable de este indicador. El original del catálogo no se modificará.',
          'An editable copy of this indicator will be created. The catalogue original will not be modified.')),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Nombre', 'Name')), inName),
        el('label', { class: 'field' }, el('span', {}, L('Unidad', 'Unit')), inUnit),
        el('label', { class: 'field' }, el('span', {}, L('Factor', 'Factor')), inFactor)),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Mínimo', 'Minimum')), inMin),
        el('label', { class: 'field' }, el('span', {}, L('Máximo', 'Maximum')), inMax),
        el('label', { class: 'field' }, el('span', {}, L('Interpolación', 'Interpolation')), selCurve)),
      el('h4', { style: 'margin-top:10px' }, L('Puntos de la función de transformación', 'Transformation function points')),
      el('table', { class: 'grid' },
        el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, 'X'), el('th', {}, 'Y (0-1)'), el('th', {}, ''))),
        pointsBody),
      el('button', { class: 'secondary', style: 'margin-top:8px', onclick: () => {
        copia.points.push([copia.max, 0]); redrawPoints();
      }}, L('+ Añadir punto', '+ Add point'))),
    width: '800px',
    actions: [
      { label: L('Cancelar', 'Cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: L('Guardar y aplicar', 'Save and apply'), kind: 'primary', onClick: async ({ close }) => {
        // Guardar en IndexedDB como indicador custom
        const file = state.getFile();
        if (file) {
          try { await file.put('indicadores', copia); }
          catch (e) { toast(L('Error guardando: ', 'Save error: ') + e.message, 'error'); return; }
          await loadCustomIndicadoresFromFile(file);
        }
        close(); onDone(copia);
      }},
    ],
  });
}
