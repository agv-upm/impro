// views/health.js — Revisión de consistencia del estudio

import { el } from '../ui.js';
import { t, lang } from '../i18n.js';
import * as state from '../state.js';

const isEN = () => lang === 'en';
const L = (es, en) => isEN() ? en : es;
const SEC = {
  proy: () => L('Proyecto', 'Project'),
  alt:  () => L('Alternativas', 'Alternatives'),
  acc:  () => L('Acciones', 'Actions'),
  fac:  () => L('Factores', 'Factors'),
  ef:   () => L('Efectos', 'Effects'),
  jui:  () => L('Juicios', 'Judgments'),
  med:  () => L('Medidas', 'Measures'),
};

export async function renderHealth(root, { go }) {
  const file = state.getFile();
  const proj = state.getProject();

  const acciones   = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro);
  const factores   = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);
  const efectos    = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro);
  const alternativas = (await file.getAll('alternativas')).filter(a => a.codpro === proj.codpro);
  const caracterizaciones = new Map();
  const juicios = new Map();
  for (const ef of efectos) {
    const c = await file.get('caracterizaciones', ef.id);
    if (c) caracterizaciones.set(ef.id, c);
    const j = await file.get('juicios', ef.id);
    if (j) juicios.set(ef.id, j);
  }

  const checks = [];

  // ── Proyecto ──
  if (!proj.titulo) checks.push({ kind: 'warn', section: SEC.proy(), msg: L('El proyecto no tiene título definido.', 'The project has no title defined.') });
  if (!proj.promotor) checks.push({ kind: 'info', section: SEC.proy(), msg: L('No se ha indicado promotor.', 'No developer specified.') });
  if (!proj.redactor) checks.push({ kind: 'info', section: SEC.proy(), msg: L('No se ha indicado redactor.', 'No author specified.') });

  // ── Alternativas ──
  if (alternativas.length === 0) {
    checks.push({ kind: 'error', section: SEC.alt(), msg: L('El proyecto no tiene alternativas definidas.', 'The project has no alternatives defined.') });
  } else {
    const base = alternativas.filter(a => a.esBase);
    if (base.length === 0) checks.push({ kind: 'warn', section: SEC.alt(), msg: L('Ninguna alternativa está marcada como BASE.', 'No alternative is marked as BASE.') });
    if (base.length > 1)  checks.push({ kind: 'error', section: SEC.alt(), msg: L(`${base.length} alternativas marcadas como BASE (solo puede haber una).`, `${base.length} alternatives marked as BASE (only one is allowed).`) });
    for (const a of alternativas) {
      const efsAlt = efectos.filter(e => e.codalt === a.codalt);
      if (efsAlt.length === 0) checks.push({ kind: 'warn', section: SEC.alt(), msg: L(`La alternativa "${a.nombre}" (${a.codalt}) no tiene efectos identificados.`, `Alternative "${a.nombre}" (${a.codalt}) has no identified effects.`) });
    }
  }

  // ── Acciones ──
  const accionesHoja = acciones.filter(a => !acciones.some(x => x.parentId === a.id));
  if (accionesHoja.length === 0) checks.push({ kind: 'error', section: SEC.acc(), msg: L('No hay acciones hoja. El árbol está vacío.', 'No leaf actions. The tree is empty.') });
  const accionesUsadas = new Set(efectos.map(e => e.accionId));
  const accionesHuerfanas = accionesHoja.filter(a => !accionesUsadas.has(a.id));
  if (accionesHuerfanas.length > 0) {
    const names = accionesHuerfanas.slice(0,3).map(a => a.codigo || a.nombre).join(', ') + (accionesHuerfanas.length > 3 ? '…' : '');
    checks.push({ kind: 'info', section: SEC.acc(),
      msg: L(`${accionesHuerfanas.length} acciones hoja no aparecen en ningún efecto: ${names}`, `${accionesHuerfanas.length} leaf actions do not appear in any effect: ${names}`) });
  }

  // ── Factores ──
  const factoresHoja = factores.filter(f => !factores.some(x => x.parentId === f.id));
  if (factoresHoja.length === 0) checks.push({ kind: 'error', section: SEC.fac(), msg: L('No hay factores hoja definidos.', 'No leaf factors defined.') });
  const sumaUIP = factoresHoja.reduce((s, f) => s + (Number(f.peso) || 0), 0);
  if (sumaUIP === 0) {
    checks.push({ kind: 'warn', section: SEC.fac(), msg: L('La suma de pesos UIP de los factores hoja es 0.', 'The sum of UIP weights of leaf factors is 0.') });
  } else if (Math.abs(sumaUIP - 1000) > 50) {
    checks.push({ kind: 'info', section: SEC.fac(), msg: L(`Suma de UIP = ${sumaUIP} (lo habitual es aproximadamente 1000).`, `UIP sum = ${sumaUIP} (approximately 1000 is customary).`) });
  }
  const factoresSinPeso = factoresHoja.filter(f => !f.peso || f.peso === 0);
  if (factoresSinPeso.length > 0) {
    const names = factoresSinPeso.slice(0,3).map(f => f.codigo || f.nombre).join(', ') + (factoresSinPeso.length > 3 ? '…' : '');
    checks.push({ kind: 'warn', section: SEC.fac(),
      msg: L(`${factoresSinPeso.length} factores hoja sin peso UIP asignado: ${names}`, `${factoresSinPeso.length} leaf factors without assigned UIP weight: ${names}`) });
  }
  const factoresUsados = new Set(efectos.map(e => e.factorId));
  const factoresSinUso = factoresHoja.filter(f => !factoresUsados.has(f.id));
  if (factoresSinUso.length > 0 && factoresSinUso.length < factoresHoja.length) {
    checks.push({ kind: 'info', section: SEC.fac(), msg: L(`${factoresSinUso.length} factores hoja no son afectados por ningún efecto.`, `${factoresSinUso.length} leaf factors are not affected by any effect.`) });
  }

  // ── Efectos ──
  if (efectos.length === 0) {
    checks.push({ kind: 'error', section: SEC.ef(), msg: L('No se ha identificado ningún efecto.', 'No effect has been identified.') });
  }
  const sinCaracterizar = efectos.filter(ef => {
    if (ef.tipoValoracion === 'enjuiciamiento') return false;
    const c = caracterizaciones.get(ef.id);
    if (!c) return true;
    if (ef.tipoValoracion === 'cualitativa') return !c.calidadSinCual || !c.calidadConCual;
    if (ef.tipoValoracion === 'cuantitativa') return !c.indicadorCode || c.valorSin == null || c.valorCon == null;
    return false;
  });
  if (sinCaracterizar.length > 0) {
    checks.push({ kind: 'warn', section: SEC.ef(), msg: L(`${sinCaracterizar.length} efecto(s) sin caracterizar completamente.`, `${sinCaracterizar.length} effect(s) not fully characterised.`) });
  }
  const sinIncidencia = efectos.filter(ef => {
    if (ef.tipoValoracion === 'enjuiciamiento') return false;
    const c = caracterizaciones.get(ef.id);
    if (!c) return true;
    return !c.momento || !c.persistencia || !c.reversibilidad;
  });
  if (sinIncidencia.length > 0) {
    checks.push({ kind: 'warn', section: SEC.ef(), msg: L(`${sinIncidencia.length} efecto(s) con atributos de incidencia incompletos.`, `${sinIncidencia.length} effect(s) with incomplete incidence attributes.`) });
  }

  // ── Juicios ──
  const sinJuicio = efectos.filter(ef => !juicios.get(ef.id)?.categoria);
  if (sinJuicio.length > 0) {
    checks.push({ kind: 'warn', section: SEC.jui(), msg: L(`${sinJuicio.length} efecto(s) sin juicio asignado.`, `${sinJuicio.length} effect(s) without assigned judgment.`) });
  }

  // ── Medidas correctoras ──
  const impactosNegSinMedidas = efectos.filter(ef => {
    const c = caracterizaciones.get(ef.id);
    const j = juicios.get(ef.id);
    if (!c || c.importancia == null || c.importancia >= 0) return false;
    if (!j) return true;
    return !j.medidas || j.medidas.length === 0;
  });
  if (impactosNegSinMedidas.length > 0) {
    checks.push({ kind: 'info', section: SEC.med(),
      msg: L(`${impactosNegSinMedidas.length} impacto(s) negativo(s) sin medidas correctoras propuestas.`, `${impactosNegSinMedidas.length} negative impact(s) without proposed mitigation measures.`) });
  }

  const critSinMedidas = efectos.filter(ef => {
    const j = juicios.get(ef.id);
    if (!j || (j.categoria !== 'critico' && j.categoria !== 'severo')) return false;
    return !j.medidas || j.medidas.length === 0;
  });
  if (critSinMedidas.length > 0) {
    checks.push({ kind: 'warn', section: SEC.med(),
      msg: L(`${critSinMedidas.length} impacto(s) severo(s)/crítico(s) sin medidas correctoras obligatorias.`, `${critSinMedidas.length} severe/critical impact(s) without mandatory mitigation measures.`) });
  }

  // ── Render ──
  const totErr = checks.filter(c => c.kind === 'error').length;
  const totWarn = checks.filter(c => c.kind === 'warn').length;
  const totInfo = checks.filter(c => c.kind === 'info').length;

  const icon = k => k === 'error' ? '🔴' : k === 'warn' ? '🟠' : '🔵';

  const tbody = el('tbody');
  if (checks.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: 3, style: 'text-align:center;padding:20px;color:var(--positive)' },
      L('✅ Estudio completo y coherente. No se han detectado inconsistencias.', '✅ Study complete and consistent. No inconsistencies detected.'))));
  } else {
    // Agrupar por sección
    const bySection = {};
    for (const c of checks) { (bySection[c.section] = bySection[c.section] || []).push(c); }
    for (const [sec, list] of Object.entries(bySection)) {
      tbody.append(el('tr', {}, el('td', { colspan: 3, style: 'background:var(--panel-2);font-weight:600;padding:6px 8px' }, sec)));
      for (const c of list) {
        tbody.append(el('tr', {},
          el('td', { style: 'width:30px;text-align:center;font-size:14px' }, icon(c.kind)),
          el('td', { style: 'width:100px;font-size:11px;color:var(--muted);text-transform:uppercase' }, c.kind),
          el('td', {}, c.msg)));
      }
    }
  }

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('health.title')),
      el('p', { class: 'muted small' },
        L('Revisión automática de consistencia del Estudio de Impacto Ambiental. Detecta huecos, incoherencias y obligaciones pendientes.',
          'Automatic consistency review of the Environmental Impact Study. Detects gaps, inconsistencies and pending obligations.')),
      el('div', { class: 'magnitude-box' },
        el('div', { class: 'mb', style: totErr > 0 ? 'background:#fee2e2;border-color:var(--danger)' : '' },
          el('div', { class: 'lbl' }, t('health.errors')),
          el('div', { class: 'val', style: totErr > 0 ? 'color:var(--danger)' : 'color:var(--muted)' }, totErr)),
        el('div', { class: 'mb', style: totWarn > 0 ? 'background:#fef3c7;border-color:var(--warn)' : '' },
          el('div', { class: 'lbl' }, t('health.warnings')),
          el('div', { class: 'val', style: totWarn > 0 ? 'color:var(--warn)' : 'color:var(--muted)' }, totWarn)),
        el('div', { class: 'mb' },
          el('div', { class: 'lbl' }, t('health.hints')),
          el('div', { class: 'val' }, totInfo)))),
    el('div', { class: 'panel' },
      el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', { style: 'width:40px' }, ''),
          el('th', { style: 'width:100px' }, L('Tipo', 'Type')),
          el('th', {}, L('Mensaje', 'Message')))),
        tbody)));
}
