// views/actions.js — Árbol de acciones del proyecto

import { el, toast, openModal, confirmDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { renderTree, buildTree } from '../components/tree.js';
import { puedeCrear, mensajeLimite } from '../licensing.js';
import { dialogoLimiteAlcanzado } from './license-dialog.js';

let SEED_ACCIONES = null;
async function loadSeedAcciones() {
  if (SEED_ACCIONES) return SEED_ACCIONES;
  try { const r = await fetch('data/acciones-genericas.json'); SEED_ACCIONES = await r.json(); }
  catch (e) { SEED_ACCIONES = { nodos: [] }; toast(L('No se pudo cargar el árbol genérico de acciones.', 'Could not load the generic actions tree.'), 'error'); }
  return SEED_ACCIONES;
}

let PLANTILLAS = null;
async function loadPlantillas() {
  if (PLANTILLAS) return PLANTILLAS;
  try { const r = await fetch('data/plantillas.json'); PLANTILLAS = await r.json(); }
  catch (e) { PLANTILLAS = { plantillas: [] }; toast(L('No se pudieron cargar las plantillas.', 'Could not load templates.'), 'error'); }
  return PLANTILLAS;
}

export async function renderActions(root, { go }) {
  await render(root, { go });
}

async function render(root, { go }) {
  root.innerHTML = '';
  const file = state.getFile();
  const proj = state.getProject();
  const alt  = state.getAlt();

  const all = await file.getAll('acciones');
  const acciones = all.filter(a => a.codpro === proj.codpro && a.codalt === alt.codalt);

  let selected = null;

  const treeBox = el('div', { class: 'panel', style: { minHeight: '400px' } });
  const detail  = el('div', { class: 'panel' });

  function refreshDetail() {
    detail.innerHTML = '';
    detail.append(el('h3', {}, t('actions.detailTitle')));
    if (!selected) {
      detail.append(el('p', { class: 'muted' }, t('actions.detailHint')));
      return;
    }
    detail.append(
      el('p', {}, el('strong', {}, (selected.codigo || '') + ' · '), selected.nombre),
      (selected.descripcion && selected.descripcion !== 'null') ? el('p', { class: 'small muted' }, selected.descripcion) : '',
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: () => editar(selected) }, t('btn.modify')),
        el('button', { class: 'secondary', onclick: () => añadirHijo(selected) }, t('actions.addChild')),
        el('button', { class: 'danger', onclick: () => borrar(selected) }, t('btn.delete'))));
  }

  function refreshTree() {
    treeBox.innerHTML = '';
    treeBox.append(el('h3', {}, t('actions.h2', { alt: alt.nombre })));
    treeBox.append(el('div', { class: 'toolbar' },
      el('button', { class: 'primary', onclick: () => cargarGenericas() }, t('btn.loadGenericActions')),
      el('button', { class: 'secondary', onclick: () => elegirPlantilla() }, t('actions.templateBtn')),
      el('button', { class: 'secondary', onclick: () => añadirHijo(null) }, t('btn.addRoot')),
      el('button', { class: 'secondary', onclick: () => go('factors') }, t('actions.gotoFactors'))));
    treeBox.append(renderTree(acciones, {
      onSelect: (n) => { selected = n; refreshDetail(); },
      selectedId: selected?.id,
      emptyText: t('actions.empty'),
    }));
  }

  async function elegirPlantilla() {
    const data = await loadPlantillas();
    if (!data.plantillas || data.plantillas.length === 0) { toast(L('No hay plantillas disponibles.', 'No templates available.'), 'warn'); return; }

    const list = el('div');
    let cerrar = () => {};
    for (const pl of data.plantillas) {
      const card = el('div', {
        style: 'padding:12px;border:1px solid var(--border);border-radius:6px;margin-bottom:8px;cursor:pointer;background:var(--panel-2)',
        onclick: () => { cerrar(); cargarPlantilla(pl); },
        onmouseenter: (ev) => ev.currentTarget.style.background = 'var(--impro-turquesa-soft)',
        onmouseleave: (ev) => ev.currentTarget.style.background = 'var(--panel-2)',
      },
        el('strong', { style: 'color:var(--impro-turquesa)' }, pl.nombre),
        el('br'),
        el('span', { class: 'small muted' }, pl.descripcion),
        el('br'),
        el('span', { class: 'small' }, `${(pl.acciones||[]).length} ${L('acciones', 'actions')}`));
      list.append(card);
    }

    const m = openModal({
      title: L('📋 Seleccione un tipo de proyecto', '📋 Select a project type'),
      body: list,
      width: '620px',
      actions: [{ label: L('Cancelar', 'Cancel'), kind: 'secondary', onClick: ({ close }) => close() }],
    });
    cerrar = m.close;
  }

  async function cargarPlantilla(pl) {
    if (acciones.length > 0) {
      if (!await confirmDialog(
            L(`Ya existen acciones. Se añadirán las de la plantilla «${pl.nombre}» que no coincidan. ¿Continuar?`,
              `Actions already exist. The template “${pl.nombre}” will add any actions not already present. Continue?`),
            { title: L('Cargar plantilla', 'Load template'), okLabel: L('Continuar', 'Continue') })) return;
    }
    const codeToId = new Map(acciones.map(a => [a.codigo, a.id]));
    let orden = acciones.length * 10;
    let cargadas = 0, omitidasPorLimite = 0;
    for (const n of pl.acciones) {
      if (codeToId.has(n.codigo)) continue;
      if (!puedeCrear('accionesPorAlternativa', acciones.length)) { omitidasPorLimite++; continue; }
      const parentId = n.parentCodigo ? (codeToId.get(n.parentCodigo) ?? null) : null;
      const row = { codpro: proj.codpro, codalt: alt.codalt, parentId, codigo: n.codigo, nombre: n.nombre, descripcion: '', orden: orden += 10 };
      const id = await file.put('acciones', row);
      row.id = id;
      acciones.push(row);
      codeToId.set(n.codigo, id);
      cargadas++;
    }
    await state.refreshCounts();
    refreshTree(); refreshDetail();
    if (omitidasPorLimite > 0) {
      toast(L(`Plantilla parcialmente cargada (${cargadas} de ${pl.acciones.length}). ${mensajeLimite('accionesPorAlternativa')}`,
              `Template partially loaded (${cargadas} of ${pl.acciones.length}).`), 'warn', 6000);
    } else {
      toast(L(`Plantilla «${pl.nombre}» cargada (${cargadas} acciones).`,
              `Template “${pl.nombre}” loaded (${cargadas} actions).`));
    }
  }

  async function cargarGenericas() {
    if (acciones.length > 0) {
      if (!await confirmDialog(
            L('Ya existen acciones. Se añadirán las que falten (no se borran las existentes). ¿Continuar?',
              'Actions already exist. Missing ones will be added; existing ones will be kept. Continue?'),
            { title: L('Cargar acciones genéricas', 'Load generic actions'), okLabel: L('Continuar', 'Continue') })) return;
    }
    const seed = await loadSeedAcciones();
    const codeToId = new Map(acciones.map(a => [a.codigo, a.id]));
    let orden = acciones.length * 10;
    let cargadas = 0, omitidasPorLimite = 0;
    for (const n of seed.nodos) {
      if (codeToId.has(n.codigo)) continue;
      if (!puedeCrear('accionesPorAlternativa', acciones.length)) { omitidasPorLimite++; continue; }
      const parentId = n.parentCodigo ? (codeToId.get(n.parentCodigo) ?? null) : null;
      const row = { codpro: proj.codpro, codalt: alt.codalt, parentId, codigo: n.codigo, nombre: n.nombre, descripcion: '', orden: orden += 10 };
      const id = await file.put('acciones', row);
      row.id = id;
      acciones.push(row);
      codeToId.set(n.codigo, id);
      cargadas++;
    }
    await state.refreshCounts();
    refreshTree(); refreshDetail();
    if (omitidasPorLimite > 0) {
      toast(L(`Acciones parcialmente cargadas (${cargadas}). ${mensajeLimite('accionesPorAlternativa')}`,
              `Actions partially loaded (${cargadas}).`), 'warn', 6000);
    } else {
      toast(L(`Acciones genéricas cargadas (${cargadas}).`,
              `Generic actions loaded (${cargadas}).`));
    }
  }

  function abrirEditor(parentId, existing) {
    const data = {
      codigo:      existing?.codigo ?? sugerirCodigo(parentId),
      nombre:      existing?.nombre ?? '',
      descripcion: existing?.descripcion ?? '',
    };
    const inCod = el('input', { type: 'text', value: data.codigo, oninput: e => data.codigo = e.target.value });
    const inNom = el('input', { type: 'text', value: data.nombre, oninput: e => data.nombre = e.target.value });
    const inDes = el('textarea', { value: data.descripcion, oninput: e => data.descripcion = e.target.value });

    openModal({
      title: existing ? t('actions.editTitle', { code: existing.codigo }) : t('actions.newTitle'),
      body: el('div', {},
        el('label', { class: 'field' }, el('span', {}, t('actions.field.code')), inCod),
        el('label', { class: 'field' }, el('span', {}, t('actions.field.name')), inNom),
        el('label', { class: 'field' }, el('span', {}, t('actions.field.desc')), inDes)),
      actions: [
        { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
        { label: existing ? t('btn.save') : t('alt.create'), kind: 'primary', onClick: async ({ close }) => {
          if (!data.nombre.trim()) { toast(L('El nombre es obligatorio.', 'Name is required.'), 'error'); return; }
          if (!existing && !puedeCrear('accionesPorAlternativa', acciones.length)) {
            dialogoLimiteAlcanzado('accionesPorAlternativa'); return;
          }
          const orden = (acciones.filter(a => a.parentId === (parentId ?? null)).length + 1) * 10;
          const row = existing ?
            { ...existing, codigo: data.codigo, nombre: data.nombre, descripcion: data.descripcion } :
            { codpro: proj.codpro, codalt: alt.codalt, parentId: parentId ?? null,
              codigo: data.codigo, nombre: data.nombre, descripcion: data.descripcion, orden };
          const id = await file.put('acciones', row);
          if (!existing) row.id = id;
          if (existing) {
            const i = acciones.findIndex(a => a.id === existing.id);
            if (i >= 0) acciones[i] = row;
          } else {
            acciones.push(row);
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
    const padre = acciones.find(a => a.id === parentId);
    const hijos = acciones.filter(a => a.parentId === (parentId ?? null));
    const n = hijos.length + 1;
    return padre ? `${padre.codigo || ''}.${n}` : String(n);
  }

  const añadirHijo = (padre) => abrirEditor(padre?.id ?? null, null);
  const editar = (a) => abrirEditor(a.parentId, a);

  async function borrar(a) {
    const tieneHijos = acciones.some(x => x.parentId === a.id);
    if (tieneHijos) {
      if (!await confirmDialog(
            L('Esta acción tiene sub-acciones. Se borrarán todas. ¿Continuar?',
              'This action has sub-actions. All of them will be deleted. Continue?'),
            { title: L('Borrar acción', 'Delete action'), danger: true, okLabel: L('Borrar', 'Delete') })) return;
    } else {
      if (!await confirmDialog(
            L(`¿Borrar la acción «${a.nombre}»?`, `Delete action “${a.nombre}”?`),
            { title: L('Borrar acción', 'Delete action'), danger: true, okLabel: L('Borrar', 'Delete') })) return;
    }
    // Borrar recursivo
    const idsBorrar = new Set(); const stack = [a.id];
    while (stack.length) {
      const id = stack.pop(); idsBorrar.add(id);
      acciones.filter(x => x.parentId === id).forEach(c => stack.push(c.id));
    }
    for (const id of idsBorrar) await file.del('acciones', id);
    // borrar efectos asociados
    const efs = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro && e.codalt === alt.codalt && idsBorrar.has(e.accionId));
    for (const e of efs) {
      await file.del('efectos', e.id);
      await file.del('caracterizaciones', e.id).catch(() => {});
      await file.del('juicios', e.id).catch(() => {});
    }
    for (let i = acciones.length - 1; i >= 0; i--) if (idsBorrar.has(acciones[i].id)) acciones.splice(i, 1);
    selected = null;
    await state.refreshCounts();
    refreshTree(); refreshDetail();
  }

  root.append(el('div', { class: 'row' }, treeBox, detail));
  refreshTree(); refreshDetail();
}
