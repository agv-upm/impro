// views/factors.js — Árbol de factores ambientales (semilla genérica + edición)

import { el, toast, openModal, confirmDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { renderTree } from '../components/tree.js';
import { TIPOS_SOLAPAMIENTO } from '../methodology.js';
import { puedeCrear, mensajeLimite } from '../licensing.js';
import { dialogoLimiteAlcanzado } from './license-dialog.js';

let SEED = null;
async function loadSeed() {
  if (SEED) return SEED;
  try {
    const r = await fetch('data/arbol-generico.json');
    SEED = await r.json();
  } catch (e) {
    SEED = { nodos: [] };
    toast(L('No se pudo cargar el árbol genérico de factores.', 'Could not load the generic factors tree.'), 'error');
  }
  return SEED;
}

export async function renderFactors(root, { go }) {
  await render(root, { go });
}

async function render(root, { go }) {
  root.innerHTML = '';
  const file = state.getFile();
  const proj = state.getProject();

  let factores = (await file.getAll('factores')).filter(f => f.codpro === proj.codpro);

  let selected = null;

  const treeBox = el('div', { class: 'panel', style: { minHeight: '400px' } });
  const detail  = el('div', { class: 'panel' });

  function totalUip() { return factores.filter(f => !factores.some(x => x.parentId === f.id)).reduce((s, f) => s + (Number(f.peso) || 0), 0); }

  function refreshDetail() {
    detail.innerHTML = '';
    detail.append(el('h3', {}, t('factors.detailTitle')));
    if (!selected) {
      detail.append(el('p', { class: 'muted' }, t('factors.detailHint')));
      return;
    }
    const inPeso = el('input', { type: 'number', min: '0', value: selected.peso ?? 0, style: { width: '100px' },
                                  onchange: async e => {
                                    selected.peso = Math.max(0, Number(e.target.value) || 0);
                                    await file.put('factores', selected);
                                    refreshDetail();
                                  } });
    // Selector de solapamiento (cuando varias acciones afectan a este factor)
    const selSol = el('select', { onchange: async e => {
      selected.tipoSolapamiento = e.target.value;
      await file.put('factores', selected);
    } });
    for (const ov of TIPOS_SOLAPAMIENTO) {
      selSol.append(el('option', { value: ov.value, selected: (selected.tipoSolapamiento || 'suma') === ov.value }, ov.label));
    }
    const inPctSol = el('input', { type: 'number', min: '0', max: '100', value: selected.porcentajeSolapamiento ?? 50, style: 'width:80px',
      onchange: async e => { selected.porcentajeSolapamiento = Math.max(0, Math.min(100, Number(e.target.value) || 0)); await file.put('factores', selected); } });

    detail.append(
      el('p', {}, el('strong', {}, (selected.codigo || '') + ' · '), selected.nombre),
      el('label', { class: 'field' }, el('span', {}, t('factors.weightField')), inPeso),
      el('label', { class: 'field' }, el('span', {}, t('factors.overlapField')), selSol),
      el('label', { class: 'field' }, el('span', {}, t('factors.overlapPctField')), inPctSol),
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: () => editar(selected) }, t('btn.modify')),
        el('button', { class: 'secondary', onclick: () => añadirHijo(selected) }, t('actions.addChild')),
        el('button', { class: 'danger', onclick: () => borrar(selected) }, t('btn.delete'))),
      el('p', { class: 'small muted' }, t('factors.sumUip', { n: totalUip() })));
  }

  function refreshTree() {
    treeBox.innerHTML = '';
    treeBox.append(el('h3', {}, t('factors.h2')));
    treeBox.append(el('div', { class: 'toolbar' },
      el('button', { class: 'primary', onclick: () => cargarGenerico() }, t('btn.loadGeneric')),
      el('button', { class: 'secondary', onclick: () => añadirHijo(null) }, t('btn.addRoot')),
      el('button', { class: 'secondary', onclick: () => go('caracterization') }, t('factors.gotoCarac'))));
    treeBox.append(renderTree(factores, {
      onSelect: (n) => { selected = factores.find(f => f.id === n.id); refreshDetail(); },
      selectedId: selected?.id,
      meta: (n) => factores.some(x => x.parentId === n.id) ? '' : t('factors.fullMeta', { n: n.peso ?? 0 }),
      emptyText: t('actions.empty'),
    }));
  }

  async function cargarGenerico() {
    if (factores.length > 0) {
      if (!await confirmDialog(
            L('Ya existen factores en el proyecto. La carga del árbol genérico añadirá los nodos que falten (no borra los existentes). ¿Continuar?',
              'The project already has factors. Loading the generic tree will add missing nodes; existing ones will be kept. Continue?'),
            { title: L('Cargar árbol genérico', 'Load generic tree'), okLabel: L('Continuar', 'Continue') })) return;
    }
    const seed = await loadSeed();
    const codeToId = new Map(factores.map(f => [f.codigo, f.id]));
    let cargados = 0, omitidosPorLimite = 0;
    for (const n of seed.nodos) {
      if (codeToId.has(n.codigo)) continue;
      if (!puedeCrear('factoresPorProyecto', factores.length)) { omitidosPorLimite++; continue; }
      const parentId = n.parentCodigo ? (codeToId.get(n.parentCodigo) ?? null) : null;
      const row = { codpro: proj.codpro, parentId, codigo: n.codigo, nombre: n.nombre, peso: n.peso ?? 0, esGenerico: true };
      const id = await file.put('factores', row);
      row.id = id;
      factores.push(row);
      codeToId.set(n.codigo, id);
      cargados++;
    }
    await state.refreshCounts();
    refreshTree(); refreshDetail();
    if (omitidosPorLimite > 0) {
      toast(L(`Árbol parcialmente cargado (${cargados} factores). ${mensajeLimite('factoresPorProyecto')}`,
              `Tree partially loaded (${cargados} factors).`), 'warn', 6000);
    } else {
      toast(L(`Árbol genérico cargado (${cargados} factores).`,
              `Generic tree loaded (${cargados} factors).`));
    }
  }

  function abrirEditor(parentId, existing) {
    const data = {
      codigo: existing?.codigo ?? sugerirCodigo(parentId),
      nombre: existing?.nombre ?? '',
      peso:   existing?.peso ?? 0,
    };
    const inCod = el('input', { type: 'text', value: data.codigo, oninput: e => data.codigo = e.target.value });
    const inNom = el('input', { type: 'text', value: data.nombre, oninput: e => data.nombre = e.target.value });
    const inPeso = el('input', { type: 'number', min: '0', value: data.peso, oninput: e => data.peso = Math.max(0, Number(e.target.value) || 0) });

    openModal({
      title: existing ? t('factors.editTitle', { code: existing.codigo }) : t('factors.newTitle'),
      body: el('div', {},
        el('label', { class: 'field' }, el('span', {}, t('actions.field.code')), inCod),
        el('label', { class: 'field' }, el('span', {}, t('actions.field.name')), inNom),
        el('label', { class: 'field' }, el('span', {}, t('factors.weightOnlyLeaf')), inPeso)),
      actions: [
        { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
        { label: existing ? t('btn.save') : t('alt.create'), kind: 'primary', onClick: async ({ close }) => {
          if (!data.nombre.trim()) { toast(L('El nombre es obligatorio.', 'Name is required.'), 'error'); return; }
          if (!existing && !puedeCrear('factoresPorProyecto', factores.length)) {
            dialogoLimiteAlcanzado('factoresPorProyecto'); return;
          }
          const row = existing ?
            { ...existing, codigo: data.codigo, nombre: data.nombre, peso: data.peso } :
            { codpro: proj.codpro, parentId: parentId ?? null, codigo: data.codigo, nombre: data.nombre, peso: data.peso, esGenerico: false };
          const id = await file.put('factores', row);
          if (!existing) row.id = id;
          if (existing) {
            const i = factores.findIndex(a => a.id === existing.id);
            if (i >= 0) factores[i] = row;
          } else {
            factores.push(row);
          }
          selected = row;
          await state.refreshCounts();
          refreshTree(); refreshDetail();
          close();
        } },
      ]
    });
  }

  function sugerirCodigo(parentId) {
    const padre = factores.find(a => a.id === parentId);
    const hijos = factores.filter(a => a.parentId === (parentId ?? null));
    const n = hijos.length + 1;
    return padre ? `${padre.codigo || ''}.${n}` : String.fromCharCode(64 + n); // A, B, C…
  }

  const añadirHijo = (padre) => abrirEditor(padre?.id ?? null, null);
  const editar = (f) => abrirEditor(f.parentId, f);

  async function borrar(f) {
    const tieneHijos = factores.some(x => x.parentId === f.id);
    if (tieneHijos) {
      if (!await confirmDialog(
            L('Este factor tiene sub-factores. Se borrarán todos. ¿Continuar?',
              'This factor has sub-factors. All of them will be deleted. Continue?'),
            { danger: true, okLabel: L('Borrar', 'Delete') })) return;
    } else {
      if (!await confirmDialog(
            L(`¿Borrar el factor «${f.nombre}»?`, `Delete factor “${f.nombre}”?`),
            { danger: true, okLabel: L('Borrar', 'Delete') })) return;
    }
    const idsBorrar = new Set(); const stack = [f.id];
    while (stack.length) {
      const id = stack.pop(); idsBorrar.add(id);
      factores.filter(x => x.parentId === id).forEach(c => stack.push(c.id));
    }
    for (const id of idsBorrar) await file.del('factores', id);
    // borrar efectos asociados (todas las alternativas del proyecto)
    const efs = (await file.getAll('efectos')).filter(e => e.codpro === f.codpro && idsBorrar.has(e.factorId));
    for (const e of efs) {
      await file.del('efectos', e.id);
      await file.del('caracterizaciones', e.id).catch(() => {});
      await file.del('juicios', e.id).catch(() => {});
    }
    for (let i = factores.length - 1; i >= 0; i--) if (idsBorrar.has(factores[i].id)) factores.splice(i, 1);
    selected = null;
    await state.refreshCounts();
    refreshTree(); refreshDetail();
  }

  root.append(el('div', { class: 'row' }, treeBox, detail));
  refreshTree(); refreshDetail();
}
