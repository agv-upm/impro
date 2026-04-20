// views/indicator-editor.js — Página completa de edición de un indicador
// con gráfica grande, recálculo en vivo, valor de prueba y todos los parámetros visibles.

import { el, toast, confirmDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import {
  getAllIndicadores, getCustomIndicadores, loadCustomIndicadoresFromFile,
  interpolarFuncionTransformacion, generarFormulasFT
} from '../methodology.js';
import { puedeCrear } from '../licensing.js';
import { dialogoLimiteAlcanzado } from './license-dialog.js';

// Estado intermedio para pasar el indicador a editar desde el catálogo
let _pending = null;

// Llamado por views/indicators.js antes de navegar
export function setPendingIndicator(ind, mode = 'edit') {
  _pending = { ind: ind ? JSON.parse(JSON.stringify(ind)) : null, mode };
}

const EMPTY = () => ({
  code: '', name: '', unit: '', factor: '', factorName: '',
  min: 0, max: 100, description: '',
  curveType: 'linear',
  points: [[0, 0], [50, 0.5], [100, 1]],
  custom: true,
});

export async function renderIndicatorEditor(root, { go }) {
  const file = state.getFile();
  if (!file) {
    root.append(el('div', { class: 'panel' },
      el('h2', {}, t('ied.hdrEdit')),
      el('p', { class: 'muted' }, t('ied.openFirst')),
      el('button', { class: 'secondary', onclick: () => go('file') }, t('ied.gotoFile'))));
    return;
  }
  await loadCustomIndicadoresFromFile(file);

  // Cargar indicador (de _pending o vacío)
  const data = (_pending && _pending.ind) ? _pending.ind : EMPTY();
  const mode = _pending ? _pending.mode : 'new';
  if (mode === 'duplicate') { data.code = (data.code || 'IND') + '-COPY'; data.custom = true; }
  if (mode === 'new') data.custom = true;
  if (!data.curveType) data.curveType = 'linear';
  if (!Array.isArray(data.points) || data.points.length < 2) data.points = [[0, 0], [50, 0.5], [100, 1]];
  _pending = null; // consumir

  // ─── Estado de UI ───
  let testValue = (data.min + data.max) / 2;

  // ─── Inputs principales ───
  const inCode = el('input', { type: 'text', value: data.code,
    oninput: e => { data.code = e.target.value.trim().toUpperCase(); },
    disabled: mode === 'edit' });
  const inName = el('input', { type: 'text', value: data.name,
    oninput: e => { data.name = e.target.value; refreshHeader(); } });
  const inFactor = el('input', { type: 'text', value: data.factor, placeholder: L('ej. A.1', 'e.g. A.1'),
    oninput: e => { data.factor = e.target.value.trim(); } });
  const inFactorName = el('input', { type: 'text', value: data.factorName || '',
    oninput: e => { data.factorName = e.target.value; } });
  const inUnit = el('input', { type: 'text', value: data.unit, placeholder: L('ej. dB(A), m³/s, ha…', 'e.g. dB(A), m³/s, ha…'),
    oninput: e => { data.unit = e.target.value; refreshChart(); refreshTest(); } });
  const inMin = el('input', { type: 'number', step: 'any', value: data.min,
    oninput: e => { data.min = Number(e.target.value); clampTestValue(); refreshChart(); refreshTest(); } });
  const inMax = el('input', { type: 'number', step: 'any', value: data.max,
    oninput: e => { data.max = Number(e.target.value); clampTestValue(); refreshChart(); refreshTest(); } });
  const inDesc = el('textarea', { rows: 3, value: data.description || '',
    oninput: e => { data.description = e.target.value; } });
  const selCurve = el('select', { onchange: e => { data.curveType = e.target.value; refreshChart(); refreshTest(); } },
    el('option', { value: 'linear', selected: data.curveType === 'linear' }, t('ied.interp.linear')),
    el('option', { value: 'curve',  selected: data.curveType === 'curve' },  t('ied.interp.curve')));

  // ─── Editor de puntos ───
  const pointsBody = el('tbody');
  function refreshPointsTable() {
    pointsBody.innerHTML = '';
    data.points.forEach((p, i) => {
      const inX = el('input', { type: 'number', step: 'any', value: p[0], style: 'width:100%',
        oninput: e => { data.points[i][0] = Number(e.target.value); refreshChart(); refreshTest(); } });
      const inY = el('input', { type: 'number', step: '0.05', value: p[1], min: 0, max: 1, style: 'width:100%',
        oninput: e => { data.points[i][1] = Math.max(0, Math.min(1, Number(e.target.value))); refreshChart(); refreshTest(); } });
      const btnDel = el('button', { class: 'danger', title: t('ied.tip.delPoint'),
        onclick: () => {
          if (data.points.length <= 2) { toast(t('ied.toast.minPoints'), 'warn'); return; }
          data.points.splice(i, 1);
          refreshPointsTable(); refreshChart(); refreshTest();
        } }, '×');
      pointsBody.append(el('tr', {},
        el('td', { style: 'width:40px' }, '#' + (i + 1)),
        el('td', {}, inX),
        el('td', {}, inY),
        el('td', { style: 'width:48px' }, btnDel)));
    });
  }

  const btnAddPoint = el('button', { class: 'secondary', onclick: () => {
    const last = data.points[data.points.length - 1];
    data.points.push([Number(((last[0] + data.max) / 2).toFixed(2)),
                      Number(((last[1] + 1) / 2).toFixed(3))]);
    data.points.sort((a, b) => a[0] - b[0]);
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.addPoint'));

  const btnSortPoints = el('button', { class: 'ghost', onclick: () => {
    data.points.sort((a, b) => a[0] - b[0]);
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.sortX'));

  const btnPresetCre = el('button', { class: 'ghost', title: L('Curva monótona creciente típica (más es mejor)', 'Typical monotonically increasing curve (more is better)'), onclick: () => {
    data.points = [[data.min, 0], [(data.min + data.max) / 2, 0.5], [data.max, 1]];
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.preset.incr'));
  const btnPresetDec = el('button', { class: 'ghost', title: L('Curva monótona decreciente típica (menos es mejor)', 'Typical monotonically decreasing curve (less is better)'), onclick: () => {
    data.points = [[data.min, 1], [(data.min + data.max) / 2, 0.5], [data.max, 0]];
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.preset.decr'));
  const btnPresetSig = el('button', { class: 'ghost', title: L('Sigmoide (umbral en el medio)', 'Sigmoid (threshold in the middle)'), onclick: () => {
    const m = (data.min + data.max) / 2, span = data.max - data.min;
    data.points = [
      [data.min, 0],
      [m - span * 0.15, 0.1],
      [m, 0.5],
      [m + span * 0.15, 0.9],
      [data.max, 1],
    ];
    data.curveType = 'curve'; selCurve.value = 'curve';
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.preset.sigm'));
  const btnPresetCampana = el('button', { class: 'ghost', title: L('Óptimo en el centro (campana)', 'Optimum in the middle (bell curve)'), onclick: () => {
    const m = (data.min + data.max) / 2, span = data.max - data.min;
    data.points = [[data.min, 0], [m - span * 0.25, 0.5], [m, 1], [m + span * 0.25, 0.5], [data.max, 0]];
    data.curveType = 'curve'; selCurve.value = 'curve';
    refreshPointsTable(); refreshChart(); refreshTest();
  } }, t('ied.preset.bell'));

  refreshPointsTable();

  // ─── Valor de prueba (calidad calculada en vivo) ───
  function clampTestValue() {
    if (testValue < data.min) testValue = data.min;
    if (testValue > data.max) testValue = data.max;
  }
  clampTestValue();
  const inTest = el('input', { type: 'range', min: data.min, max: data.max, step: 'any', value: testValue,
    style: 'width:100%',
    oninput: e => { testValue = Number(e.target.value); refreshTest(); refreshChart(); } });
  const inTestNum = el('input', { type: 'number', step: 'any', value: testValue, style: 'width:130px',
    oninput: e => { testValue = Number(e.target.value); clampTestValue(); inTest.value = testValue; refreshTest(); refreshChart(); } });
  const outTestY = el('span', { class: 'tag', style: 'background:var(--impro-turquesa);color:#fff;font-size:14px;padding:4px 10px' }, '0.000');
  const outTestUnit = el('span', { class: 'small muted' }, '');

  // ─── Canvas grande con HiDPI + interactividad por arrastre ───
  const canvas = el('canvas', {
    style: 'width:100%;height:420px;border:1px solid var(--border);border-radius:8px;'
         + 'background:#fff;display:block;touch-action:none;cursor:default'
  });

  function refreshChart() {
    drawFT(canvas, data, testValue);
    refreshFormulas();
  }

  // ─── Interacción: arrastrar puntos, doble clic para añadir, Alt-clic para borrar ───
  // Estado del arrastre
  let drag = null; // { type:'point'|'test', index?:number, offsetPx?:{dx,dy} }
  const HIT_RADIUS_PX = 12;

  function pointerToData(evt) {
    const rect = canvas.getBoundingClientRect();
    const x = evt.clientX - rect.left;
    const y = evt.clientY - rect.top;
    const g = chartGeom(canvas, data);
    return { x, y, g };
  }

  function hitTest(x, y, g) {
    const pts = data.points;
    let bestI = -1, bestD = HIT_RADIUS_PX;
    for (let i = 0; i < pts.length; i++) {
      const px = g.toX(pts[i][0]), py = g.toY(pts[i][1]);
      const d = Math.hypot(x - px, y - py);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return bestI;
  }

  function hitTestTest(x, y, g) {
    if (testValue == null || data.points.length < 2) return false;
    const pts = data.points.slice().sort((a, b) => a[0] - b[0]);
    const tx = g.toX(testValue);
    const ty = g.toY(Math.max(0, Math.min(1, interpolarFuncionTransformacion(pts, testValue, data.curveType))));
    return Math.hypot(x - tx, y - ty) < HIT_RADIUS_PX;
  }

  canvas.addEventListener('pointermove', (evt) => {
    const { x, y, g } = pointerToData(evt);
    if (drag) {
      // En arrastre: mover el punto / la cruz
      let nx = g.fromX(x);
      let ny = g.fromY(y);
      // Clamp dentro del rango
      if (nx < data.min) nx = data.min;
      if (nx > data.max) nx = data.max;
      if (ny < 0) ny = 0; if (ny > 1) ny = 1;
      if (drag.type === 'point') {
        const i = drag.index;
        // Si es el primer o último punto, fijar X (no se puede mover el extremo en X)
        if (i === 0) nx = data.points[0][0];
        if (i === data.points.length - 1) nx = data.points[data.points.length - 1][0];
        // Evitar superposiciones: limitar X entre vecinos (con un pequeño margen)
        if (i > 0) {
          const prev = data.points[i - 1][0];
          const span = (data.max - data.min) || 1;
          nx = Math.max(nx, prev + span * 0.001);
        }
        if (i < data.points.length - 1) {
          const next = data.points[i + 1][0];
          const span = (data.max - data.min) || 1;
          nx = Math.min(nx, next - span * 0.001);
        }
        data.points[i] = [Number(nx.toFixed(4)), Number(ny.toFixed(4))];
        refreshPointsTable(); refreshChart(); refreshTest();
      } else if (drag.type === 'test') {
        testValue = Number(nx.toFixed(4));
        refreshTest(); refreshChart();
      }
    } else {
      // Sin arrastre: cambiar cursor según lo que hay debajo
      const i = hitTest(x, y, g);
      if (i >= 0) canvas.style.cursor = 'grab';
      else if (hitTestTest(x, y, g)) canvas.style.cursor = 'ew-resize';
      else canvas.style.cursor = 'crosshair';
    }
  });

  canvas.addEventListener('pointerdown', (evt) => {
    const { x, y, g } = pointerToData(evt);
    const i = hitTest(x, y, g);
    if (i >= 0) {
      // Alt-clic borra el punto (si quedan al menos 2)
      if (evt.altKey || evt.button === 2) {
        if (data.points.length <= 2) { toast(t('ied.toast.minPoints'), 'warn'); return; }
        data.points.splice(i, 1);
        refreshPointsTable(); refreshChart(); refreshTest();
        return;
      }
      drag = { type: 'point', index: i };
      canvas.setPointerCapture(evt.pointerId);
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (hitTestTest(x, y, g)) {
      drag = { type: 'test' };
      canvas.setPointerCapture(evt.pointerId);
      canvas.style.cursor = 'grabbing';
    }
  });

  canvas.addEventListener('pointerup', (evt) => {
    if (drag) {
      try { canvas.releasePointerCapture(evt.pointerId); } catch (_) {}
      drag = null;
      canvas.style.cursor = 'default';
    }
  });
  canvas.addEventListener('pointercancel', () => { drag = null; canvas.style.cursor = 'default'; });

  // Doble clic en zona vacía → añadir punto en la curva
  canvas.addEventListener('dblclick', (evt) => {
    const { x, y, g } = pointerToData(evt);
    if (hitTest(x, y, g) >= 0) return; // doble clic sobre punto: ignorar
    const nx = g.fromX(x);
    if (nx <= data.min || nx >= data.max) return;
    // Y interpolada o la del cursor, lo que esté más cerca de la curva
    const pts = data.points.slice().sort((a, b) => a[0] - b[0]);
    const yCurve = Math.max(0, Math.min(1, interpolarFuncionTransformacion(pts, nx, data.curveType)));
    const yMouse = Math.max(0, Math.min(1, g.fromY(y)));
    const ny = Math.abs(yCurve - yMouse) < 0.05 ? yCurve : yMouse;
    data.points.push([Number(nx.toFixed(4)), Number(ny.toFixed(4))]);
    data.points.sort((a, b) => a[0] - b[0]);
    refreshPointsTable(); refreshChart(); refreshTest();
  });

  // Suprimir menú contextual para que clic-derecho borre puntos sin abrir menú
  canvas.addEventListener('contextmenu', (evt) => evt.preventDefault());

  // ─── Panel de fórmulas matemáticas (se actualiza en vivo) ───
  const formulasBody = el('pre', {
    style: 'margin:0;padding:12px;background:#fbfaf6;border:1px solid var(--border);border-radius:6px;'
         + 'font-family:Consolas,Menlo,Monaco,monospace;font-size:13px;line-height:1.55;'
         + 'white-space:pre-wrap;color:#3E4042;max-height:260px;overflow:auto'
  });
  const formulasHelp = el('p', { class: 'small muted', style: 'margin:6px 0 0' }, '');
  function refreshFormulas() {
    const tipo = data.curveType || 'linear';
    const lines = generarFormulasFT(data.points, tipo);
    if (!lines.length) {
      formulasBody.textContent = t('ied.formulaEmpty');
      formulasHelp.textContent = '';
      return;
    }
    formulasBody.textContent = lines.join('\n\n');
    formulasHelp.innerHTML = tipo === 'curve' ? t('ied.formulaHelpCurve') : t('ied.formulaHelpLinear');
  }

  function refreshTest() {
    inTest.min = data.min; inTest.max = data.max;
    if (testValue < data.min) testValue = data.min;
    if (testValue > data.max) testValue = data.max;
    inTest.value = testValue; inTestNum.value = testValue;
    const pts = data.points.slice().sort((a, b) => a[0] - b[0]);
    const y = interpolarFuncionTransformacion(pts, testValue, data.curveType);
    const yc = Math.max(0, Math.min(1, y));
    outTestY.textContent = yc.toFixed(3);
    outTestUnit.textContent = t('ied.test.calc', { v: testValue, unit: data.unit ? ' ' + data.unit : '' });
  }

  // ─── Cabecera dinámica ───
  const header = el('div', { class: 'panel' });
  function refreshHeader() {
    header.innerHTML = '';
    header.append(
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px' },
        el('div', {},
          el('h2', { style: 'margin:0' },
            mode === 'new' ? t('ied.hdrNew')
              : mode === 'duplicate' ? t('ied.hdrDup')
              : t('ied.hdrEdit')),
          el('p', { class: 'muted small', style: 'margin:4px 0 0' },
            data.code ? t('ied.codeLabel', { code: data.code }) : t('ied.noCode'),
            data.name ? ` · ${data.name}` : '')),
        el('div', { class: 'toolbar', style: 'margin:0' },
          el('button', { class: 'secondary', onclick: () => go('indicators') }, t('ied.backCatalog')),
          el('button', { class: 'primary', onclick: guardar }, '💾 ' + t('btn.save')),
          (mode === 'edit' && data.custom) ? el('button', { class: 'danger', onclick: borrar }, '🗑 ' + t('btn.delete')) : null,
        )));
  }
  refreshHeader();

  async function guardar() {
    if (!data.code) { toast(t('ied.toast.codeReq'), 'error'); return; }
    if (!data.name) { toast(t('ied.toast.nameReq'), 'error'); return; }
    // Límite versión free: sólo al crear nuevo (no al actualizar uno existente)
    if (mode === 'new' || mode === 'duplicate') {
      const customs = getCustomIndicadores();
      const yaExiste = customs.some(x => x.code === data.code);
      if (!yaExiste && !puedeCrear('indicadoresCustom', customs.length)) {
        dialogoLimiteAlcanzado('indicadoresCustom'); return;
      }
    }
    if (!data.factor) { toast(t('ied.toast.factorReq'), 'error'); return; }
    if (data.points.length < 2) { toast(t('ied.toast.minPoints'), 'error'); return; }
    if (data.min >= data.max) { toast(t('ied.toast.minLtMax'), 'error'); return; }
    data.points.sort((a, b) => a[0] - b[0]);
    data.custom = true;
    try {
      await file.put('indicadores', data);
      await loadCustomIndicadoresFromFile(file);
      toast(t('ied.toast.saved', { code: data.code }));
      go('indicators');
    } catch (err) { console.error(err); toast(t('ied.toast.saveErr', { msg: err.message }), 'error'); }
  }

  async function borrar() {
    if (!(await confirmDialog(t('ied.confirmDel', { code: data.code }),
                              { danger: true, okLabel: t('btn.delete') }))) return;
    try {
      const customs = getCustomIndicadores();
      const target = customs.find(x => x.code === data.code);
      if (!target || target.id == null) {
        // buscar id por código
        const all = await file.getAll('indicadores');
        const found = all.find(x => x.code === data.code);
        if (found) await file.del('indicadores', found.id);
      } else {
        await file.del('indicadores', target.id);
      }
      await loadCustomIndicadoresFromFile(file);
      toast(t('ied.toast.deleted'));
      go('indicators');
    } catch (err) { console.error(err); toast(t('ied.toast.delErr', { msg: err.message }), 'error'); }
  }

  // ─── Layout: 2 columnas (formulario | gráfica + valor de prueba), tabla de puntos abajo ───
  const formCol = el('div', { class: 'panel' },
    el('h3', { style: 'margin-top:0' }, t('ied.data')),
    el('label', { class: 'field' }, el('span', {}, t('ied.field.code')), inCode),
    el('label', { class: 'field' }, el('span', {}, t('ied.field.name')), inName),
    el('div', { class: 'row' },
      el('label', { class: 'field' }, el('span', {}, t('ied.field.factor')), inFactor),
      el('label', { class: 'field' }, el('span', {}, t('ied.field.factorName')), inFactorName)),
    el('label', { class: 'field' }, el('span', {}, t('ied.field.unit')), inUnit),
    el('div', { class: 'row' },
      el('label', { class: 'field' }, el('span', {}, t('ied.field.min')), inMin),
      el('label', { class: 'field' }, el('span', {}, t('ied.field.max')), inMax)),
    el('label', { class: 'field' }, el('span', {}, t('ied.field.interp')), selCurve),
    el('label', { class: 'field' }, el('span', {}, t('ied.field.desc')), inDesc),
  );

  const chartCol = el('div', { class: 'panel' },
    el('h3', { style: 'margin-top:0;display:flex;justify-content:space-between;align-items:center' },
      el('span', {}, t('ied.ftTitle')),
      el('span', { class: 'small muted' }, t('ied.ftAxes'))),
    canvas,
    el('div', { style: 'margin-top:14px;padding:12px;background:#f8f8f6;border-radius:6px' },
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px' },
        el('strong', {}, t('ied.testValue')),
        el('div', { style: 'display:flex;align-items:center;gap:8px' }, inTestNum, outTestY)),
      inTest,
      el('div', { class: 'small muted', style: 'margin-top:4px' }, outTestUnit)),
    el('div', { class: 'toolbar', style: 'margin-top:10px' },
      el('span', { class: 'small muted', style: 'margin-right:6px' }, t('ied.presets')),
      btnPresetCre, btnPresetDec, btnPresetSig, btnPresetCampana),
  );

  const pointsPanel = el('div', { class: 'panel' },
    el('div', { style: 'display:grid;grid-template-columns:minmax(280px,1fr) minmax(320px,1.4fr);gap:18px;align-items:start' },
      // Columna izquierda: tabla de puntos
      el('div', {},
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px' },
          el('h3', { style: 'margin:0' }, t('ied.pointsTitle')),
          el('div', { class: 'toolbar', style: 'margin:0' }, btnAddPoint, btnSortPoints)),
        el('p', { class: 'small muted' },
          t('ied.pointsHint')),
        el('table', { class: 'grid' },
          el('thead', {}, el('tr', {},
            el('th', {}, '#'),
            el('th', {}, t('ied.col.x')),
            el('th', {}, t('ied.col.y')),
            el('th', {}, ''))),
          pointsBody)),
      // Columna derecha: fórmulas matemáticas
      el('div', {},
        el('h3', { style: 'margin-top:0' }, t('ied.formulaTitle')),
        formulasBody,
        formulasHelp))
  );

  // ─── Montaje ───
  root.innerHTML = '';
  root.append(
    header,
    el('div', { style: 'display:grid;grid-template-columns:minmax(280px,1fr) minmax(420px,1.4fr);gap:14px;align-items:start' },
      formCol,
      chartCol),
    pointsPanel);

  // Render inicial de gráfica
  setTimeout(() => { refreshChart(); refreshTest(); }, 30);

  // Redibujar al redimensionar
  const ro = new ResizeObserver(() => refreshChart());
  ro.observe(canvas);
}

// ─── Geometría compartida (dibujo + hit-tests + arrastre) ───
function chartGeom(canvas, ind) {
  const cssW = canvas.clientWidth || 600;
  const cssH = canvas.clientHeight || 400;
  const pad = { l: 60, r: 18, t: 18, b: 44 };
  const gw = cssW - pad.l - pad.r, gh = cssH - pad.t - pad.b;
  const xRange = ((ind.max ?? 1) - (ind.min ?? 0)) || 1;
  const xMin = ind.min ?? 0;
  return {
    W: cssW, H: cssH, pad, gw, gh, xMin, xRange,
    toX: v => pad.l + ((v - xMin) / xRange) * gw,
    toY: q => pad.t + (1 - q) * gh,
    fromX: px => xMin + ((px - pad.l) / gw) * xRange,
    fromY: py => 1 - (py - pad.t) / gh,
  };
}

// ─── Dibujado del canvas con HiDPI ───
function drawFT(canvas, ind, testValue) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const g = chartGeom(canvas, ind);
  const cssW = g.W, cssH = g.H;
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = cssW, H = cssH;
  const pad = g.pad;
  const gw = g.gw, gh = g.gh;
  ctx.clearRect(0, 0, W, H);
  // Grid menor
  ctx.strokeStyle = '#f1f1ee'; ctx.lineWidth = 1;
  for (let i = 0; i <= 20; i++) {
    const x = pad.l + (gw * i) / 20;
    ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, H - pad.b); ctx.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const y = pad.t + (gh * i) / 10;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
  }
  // Grid mayor
  ctx.strokeStyle = '#dcdcd6'; ctx.lineWidth = 1;
  for (let i = 0; i <= 10; i++) {
    const x = pad.l + (gw * i) / 10;
    ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, H - pad.b); ctx.stroke();
  }
  for (let i = 0; i <= 5; i++) {
    const y = pad.t + (gh * i) / 5;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
  }
  // Ejes
  ctx.strokeStyle = '#3E4042'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();
  // Ticks Y
  ctx.fillStyle = '#3E4042'; ctx.font = '12px Arial, sans-serif';
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let i = 0; i <= 5; i++) {
    const v = i / 5;
    const y = pad.t + (1 - v) * gh;
    ctx.fillText(v.toFixed(1), pad.l - 8, y);
  }
  // Ticks X
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const xRange = (ind.max - ind.min) || 1;
  for (let i = 0; i <= 10; i++) {
    const xv = ind.min + (i / 10) * xRange;
    const x = pad.l + (i / 10) * gw;
    ctx.fillText(formatNum(xv), x, H - pad.b + 6);
  }
  // Etiquetas
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.save(); ctx.translate(16, pad.t + gh / 2); ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(t('ied.axis.quality'), 0, 0); ctx.restore();
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(ind.unit ? t('ied.axis.valueUnit', { unit: ind.unit }) : t('ied.axis.value'), pad.l + gw / 2, H - 6);

  // Curva
  const toX = v => pad.l + ((v - ind.min) / xRange) * gw;
  const toY = q => pad.t + (1 - q) * gh;
  const pts = (ind.points || []).slice().sort((a, b) => a[0] - b[0]);
  const tipo = ind.curveType || 'linear';
  if (pts.length >= 2) {
    // Sombra bajo la curva
    ctx.fillStyle = 'rgba(200, 40, 28, 0.07)';
    ctx.beginPath();
    if (tipo === 'curve' && pts.length >= 3) {
      const n = 200;
      ctx.moveTo(toX(ind.min), toY(0));
      for (let k = 0; k <= n; k++) {
        const xv = ind.min + (k / n) * xRange;
        const yv = Math.max(0, Math.min(1, interpolarFuncionTransformacion(pts, xv, 'curve')));
        ctx.lineTo(toX(xv), toY(yv));
      }
      ctx.lineTo(toX(ind.max), toY(0));
    } else {
      ctx.moveTo(toX(pts[0][0]), toY(0));
      pts.forEach(([x, y]) => ctx.lineTo(toX(x), toY(y)));
      ctx.lineTo(toX(pts[pts.length - 1][0]), toY(0));
    }
    ctx.closePath(); ctx.fill();

    // Línea de la curva
    ctx.strokeStyle = '#009999'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (tipo === 'curve' && pts.length >= 3) {
      const n = 200;
      for (let k = 0; k <= n; k++) {
        const xv = ind.min + (k / n) * xRange;
        const yv = Math.max(0, Math.min(1, interpolarFuncionTransformacion(pts, xv, 'curve')));
        const X = toX(xv), Y = toY(yv);
        k === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
      }
    } else {
      pts.forEach(([x, y], i) => { const X = toX(x), Y = toY(y); i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); });
    }
    ctx.stroke();
  }
  // Puntos
  for (const [x, y] of pts) {
    ctx.fillStyle = '#009999';
    ctx.beginPath(); ctx.arc(toX(x), toY(y), 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(toX(x), toY(y), 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // Marcador de "valor de prueba"
  if (testValue != null && testValue >= ind.min && testValue <= ind.max && pts.length >= 2) {
    const tx = toX(testValue);
    const ty = toY(Math.max(0, Math.min(1, interpolarFuncionTransformacion(pts, testValue, tipo))));
    // Línea vertical
    ctx.strokeStyle = '#3E4042'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(tx, pad.t); ctx.lineTo(tx, H - pad.b); ctx.stroke();
    // Línea horizontal
    ctx.beginPath(); ctx.moveTo(pad.l, ty); ctx.lineTo(W - pad.r, ty); ctx.stroke();
    ctx.setLineDash([]);
    // Punto
    ctx.fillStyle = '#3E4042';
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(tx, ty, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function formatNum(v) {
  const a = Math.abs(v);
  if (a === 0) return '0';
  if (a >= 1000) return v.toFixed(0);
  if (a >= 100) return v.toFixed(0);
  if (a >= 10) return v.toFixed(1);
  if (a >= 1) return v.toFixed(2);
  return v.toFixed(3);
}
