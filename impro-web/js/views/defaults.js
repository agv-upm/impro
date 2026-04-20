// views/defaults.js — Valores por defecto del modelo

import { el, toast } from '../ui.js';
import { t, lang } from '../i18n.js';
import * as state from '../state.js';
import { ATRIBUTOS_INCIDENCIA, FORMULA_INCIDENCIA_DEFAULT, PORCENTAJE_CORRECCION_DEFAULT, UMBRALES_JUICIO_DEFAULT } from '../methodology.js';

const L = (es, en) => lang === 'en' ? en : es;

const CONFIG_KEY = 'defaults';

async function loadCfg(file) {
  const row = await file.get('config', CONFIG_KEY);
  return Object.assign({
    tipoValPorClase: { importante: 'cuantitativa', significativo: 'cualitativa', despreciable: 'enjuiciamiento' },
    formulaIncidencia: { ...FORMULA_INCIDENCIA_DEFAULT },
    porcentajeCorreccion: PORCENTAJE_CORRECCION_DEFAULT,
    umbralesJuicio: { ...UMBRALES_JUICIO_DEFAULT },
    agregacion: 'todos',           // 'todos' | 'importantes' | 'no_despreciables'
    umbralImportante: 50,           // |importancia| ≥ este → importante
    umbralDespreciable: 25,         // |importancia| ≤ este → despreciable
    sensibilidadActiva: false,
    sensibilidadPct: 20,            // % mayoración de impactos negativos
    confianzaActiva: false,
    confianzaPctDefecto: 15,        // % rango por defecto si no se especifica por efecto
    cabeceraInforme: '',
    pieInforme: '',
    consultora: '',
  }, row?.value || {});
}

async function saveCfg(file, value) {
  await file.put('config', { key: CONFIG_KEY, value });
}

export async function getDefaults(file) { return loadCfg(file); }

export async function renderDefaults(root) {
  const file = state.getFile();
  const cfg  = await loadCfg(file);

  const claseLabels = {
    importante: L('Efectos importantes', 'Important effects'),
    significativo: L('Efectos significativos', 'Significant effects'),
    despreciable: L('Efectos despreciables', 'Negligible effects'),
  };
  const tipoForCada = (clase) =>
    el('label', { class: 'field' },
      el('span', {}, claseLabels[clase] || clase),
      el('select', { value: cfg.tipoValPorClase[clase], onchange: (e) => cfg.tipoValPorClase[clase] = e.target.value },
        el('option', { value: 'cuantitativa', selected: cfg.tipoValPorClase[clase] === 'cuantitativa' }, L('Cuantitativa (indicador)', 'Quantitative (indicator)')),
        el('option', { value: 'cualitativa', selected: cfg.tipoValPorClase[clase] === 'cualitativa' }, L('Cualitativa (estimación)', 'Qualitative (estimate)')),
        el('option', { value: 'enjuiciamiento', selected: cfg.tipoValPorClase[clase] === 'enjuiciamiento' }, L('Simple enjuiciamiento', 'Simple judgment')))
    );

  const filas = Object.keys(FORMULA_INCIDENCIA_DEFAULT).map(attr => {
    const conf = cfg.formulaIncidencia[attr] || { included: false, peso: 1 };
    cfg.formulaIncidencia[attr] = conf;
    const cb = el('input', { type: 'checkbox', checked: conf.included, onchange: e => conf.included = e.target.checked });
    const peso = el('input', { type: 'number', min: '1', max: '5', value: conf.peso, style: { width: '60px' },
                                onchange: e => conf.peso = Math.max(1, Number(e.target.value) || 1) });
    return el('tr', {},
      el('td', {}, cb),
      el('td', {}, ATRIBUTOS_INCIDENCIA[attr]?.label || attr),
      el('td', {}, peso));
  });

  const tablaFormula = el('table', { class: 'grid' },
    el('thead', {}, el('tr', {}, el('th', {}, L('Incluir','Include')), el('th', {}, L('Atributo','Attribute')), el('th', {}, L('Peso','Weight')))),
    el('tbody', {}, ...filas));

  const inputPct = el('input', { type: 'number', min: '0', max: '50', value: cfg.porcentajeCorreccion, style: { width: '80px' },
                                  onchange: e => cfg.porcentajeCorreccion = Math.max(0, Number(e.target.value) || 0) });

  const setU = (k) => el('input', { type: 'number', min: '0', value: cfg.umbralesJuicio[k], style: { width: '80px' },
                                     onchange: e => cfg.umbralesJuicio[k] = Math.max(0, Number(e.target.value) || 0) });

  const guardar = el('button', { class: 'primary', onclick: async () => {
    await saveCfg(file, cfg);
    toast(L('Valores por defecto guardados.', 'Default settings saved.'));
  }}, t('btn.save'));

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('def.title')),
      el('p', { class: 'muted' }, L('Personalice la metodología IMPRO3-EIA: tipo de valoración, fórmula de incidencia y umbrales de juicio.',
                                     'Customise the IMPRO3-EIA methodology: valuation type, incidence formula and judgment thresholds.'))),
    el('div', { class: 'panel' },
      el('h3', {}, L('Tipo de valoración por clase de efecto', 'Valuation type per effect class')),
      el('div', { class: 'row' }, tipoForCada('importante'), tipoForCada('significativo'), tipoForCada('despreciable'))),
    el('div', { class: 'panel' },
      el('h3', {}, t('def.formulaLabel')),
      el('p', { class: 'small muted' }, L('Atributos que corrigen la magnitud. El factor resultante oscila en el rango ±%.',
                                           'Attributes that correct magnitude. The resulting factor varies in the ±% range.')),
      tablaFormula,
      el('div', { style: { marginTop: '10px' } },
        el('label', { class: 'field' }, el('span', {}, t('def.correction')), inputPct))),
    el('div', { class: 'panel' },
      el('h3', {}, t('def.thresholds')),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('≤ Compatible', '≤ Compatible')), setU('compatible')),
        el('label', { class: 'field' }, el('span', {}, L('≤ Moderado', '≤ Moderate')), setU('moderado')),
        el('label', { class: 'field' }, el('span', {}, L('≤ Severo (más → Crítico)', '≤ Severe (higher → Critical)')), setU('severo')))),

    // ── Agregación ──
    el('div', { class: 'panel' },
      el('h3', {}, t('def.aggregation')),
      el('p', { class: 'small muted' }, L('Qué efectos incluir al sumar la importancia total y por factor en el informe.',
                                           'Which effects to include when summing total and per-factor importance in the report.')),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Agregar', 'Aggregate')),
          el('select', { onchange: e => cfg.agregacion = e.target.value },
            el('option', { value: 'todos', selected: cfg.agregacion === 'todos' }, L('Todos los efectos', 'All effects')),
            el('option', { value: 'no_despreciables', selected: cfg.agregacion === 'no_despreciables' }, L('Importantes + significativos (excluir despreciables)', 'Important + significant (exclude negligible)')),
            el('option', { value: 'importantes', selected: cfg.agregacion === 'importantes' }, L('Sólo los importantes', 'Only important ones')))),
        el('label', { class: 'field' }, el('span', {}, L('Umbral importante  (|imp| ≥)', 'Important threshold  (|imp| ≥)')),
          el('input', { type: 'number', min: '0', value: cfg.umbralImportante, style: 'width:80px',
            onchange: e => cfg.umbralImportante = Math.max(0, Number(e.target.value) || 0) })),
        el('label', { class: 'field' }, el('span', {}, L('Umbral despreciable  (|imp| ≤)', 'Negligible threshold  (|imp| ≤)')),
          el('input', { type: 'number', min: '0', value: cfg.umbralDespreciable, style: 'width:80px',
            onchange: e => cfg.umbralDespreciable = Math.max(0, Number(e.target.value) || 0) })))),

    // ── Análisis de incertidumbre ──
    el('div', { class: 'panel' },
      el('h3', {}, L('Análisis de incertidumbre', 'Uncertainty analysis')),
      el('p', { class: 'small muted' }, L('Aplican escenarios alternativos al informe para acotar la incertidumbre del estudio.',
                                           'Apply alternative scenarios to the report to bound the study\u2019s uncertainty.')),
      el('label', { class: 'field', style: 'display:flex;align-items:center;gap:8px' },
        el('input', { type: 'checkbox', checked: cfg.sensibilidadActiva, onchange: e => cfg.sensibilidadActiva = e.target.checked }),
        el('span', { style: 'margin:0' }, L('Análisis de SENSIBILIDAD (escenario conservador: aumentar negativos un %)',
                                              'SENSITIVITY analysis (conservative scenario: increase negatives by %)'))),
      el('label', { class: 'field' }, el('span', {}, L('Mayoración de impactos negativos (%)', 'Negative-impact uplift (%)')),
        el('input', { type: 'number', min: '0', max: '100', value: cfg.sensibilidadPct, style: 'width:100px',
          onchange: e => cfg.sensibilidadPct = Math.max(0, Number(e.target.value) || 0) })),
      el('label', { class: 'field', style: 'display:flex;align-items:center;gap:8px;margin-top:14px' },
        el('input', { type: 'checkbox', checked: cfg.confianzaActiva, onchange: e => cfg.confianzaActiva = e.target.checked }),
        el('span', { style: 'margin:0' }, L('Análisis de CONFIANZA (mostrar rango ± por efecto)',
                                              'CONFIDENCE analysis (show ± range per effect)'))),
      el('label', { class: 'field' }, el('span', {}, L('% de confianza por defecto', 'Default confidence %')),
        el('input', { type: 'number', min: '0', max: '100', value: cfg.confianzaPctDefecto, style: 'width:100px',
          onchange: e => cfg.confianzaPctDefecto = Math.max(0, Number(e.target.value) || 0) }))),

    // ── Cabecera del informe ──
    el('div', { class: 'panel' },
      el('h3', {}, L('Cabecera y pie del informe', 'Report header and footer')),
      el('label', { class: 'field' }, el('span', {}, L('Consultora / autor', 'Consultancy / author')),
        el('input', { type: 'text', value: cfg.consultora, oninput: e => cfg.consultora = e.target.value, placeholder: 'e.g. Acme Ltd.' })),
      el('label', { class: 'field' }, el('span', {}, L('Cabecera personalizada (texto que aparece arriba)',
                                                        'Custom header (text shown at top)')),
        el('textarea', { value: cfg.cabeceraInforme, oninput: e => cfg.cabeceraInforme = e.target.value,
          placeholder: L('p.ej. Estudio de Impacto Ambiental — Anexo III', 'e.g. Environmental Impact Study — Annex III'), style: 'min-height:50px' })),
      el('label', { class: 'field' }, el('span', {}, L('Pie del informe (firma, fecha, etc.)', 'Report footer (signature, date, etc.)')),
        el('textarea', { value: cfg.pieInforme, oninput: e => cfg.pieInforme = e.target.value,
          placeholder: L('Firmado: ____________  Fecha: ____________', 'Signed: ____________  Date: ____________'), style: 'min-height:50px' }))),

    el('div', { class: 'toolbar' }, guardar));
}
