// views/project.js — elegir/crear/modificar proyecto

import { el, toast, confirmDialog, openModal } from '../ui.js';
import { t, lang } from '../i18n.js';
const L = (es, en) => lang === 'en' ? en : es;
import * as state from '../state.js';
import { renderAttachmentsPanel } from './attachments.js';
import { puedeCrear, esFree, LIMITES_FREE } from '../licensing.js';
import { dialogoLimiteAlcanzado, abrirDialogoLicencia } from './license-dialog.js';

const CAMPOS = [
  { key: 'codpro',     labelKey: 'project.field.codpro',   input: 'text', required: true, max: 20 },
  { key: 'titulo',     labelKey: 'project.field.titulo',   input: 'text' },
  { key: 'promotor',   labelKey: 'project.field.promotor', input: 'text' },
  { key: 'redactor',   labelKey: 'project.field.redactor', input: 'text' },
  { key: 'fecha',      labelKey: 'project.field.fecha',    input: 'date' },
  { key: 'vidaUtil',   labelKey: 'project.field.vida',     input: 'number' },
  { key: 'municipio',  labelKey: 'project.field.muni',     input: 'text' },
  { key: 'provincia',  labelKey: 'project.field.prov',     input: 'text' },
  { key: 'region',     labelKey: 'project.field.region',   input: 'text' },
  { key: 'observaciones', labelKey: 'project.field.obs',   input: 'textarea' },
  { key: 'notas',      labelKey: 'project.field.notas',    input: 'textarea' },
];

export async function renderProject(root, { go }) {
  await render(root, { go });
}

async function render(root, { go }) {
  root.innerHTML = '';
  const file = state.getFile();
  const proyectos = await file.getAll('proyectos');
  const current = state.getProject();

  const tbody = el('tbody');
  if (proyectos.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: 4, class: 'muted', style: { textAlign: 'center', padding: '20px' } },
      t('project.empty'))));
  } else {
    for (const p of proyectos.sort((a, b) => a.codpro.localeCompare(b.codpro))) {
      const isCur = current && current.codpro === p.codpro;
      tbody.append(el('tr', { class: isCur ? 'selected' : '' },
        el('td', {}, isCur ? el('strong', {}, p.codpro) : p.codpro),
        el('td', {}, p.titulo || ''),
        el('td', { class: 'small muted' }, p.promotor || ''),
        el('td', {},
          el('button', { class: 'primary', onclick: async () => {
            state.setProject(p);
            await state.refreshCounts();
            toast(t('project.toast.active', { code: p.codpro }));
            go('alternatives');
          }}, isCur ? t('btn.active') : t('btn.choose')),
          ' ',
          el('button', { class: 'secondary', onclick: () => openEditor(file, p, () => render(root, { go })) }, t('btn.modify')),
          ' ',
          el('button', { class: 'danger', onclick: async () => {
            if (await confirmDialog(t('project.confirmDelete', { code: p.codpro }),
                                    { title: t('project.deleteTitle'), danger: true, okLabel: t('btn.delete') })) {
              await borrarProyecto(file, p.codpro);
              if (isCur) { state.setProject(null); await state.refreshCounts(); }
              toast(t('project.toast.deleted'));
              render(root, { go });
            }
          }}, t('btn.delete')))));
    }
  }

  // Banner de aviso si el fichero contiene más datos de los que permite la versión free
  if (esFree()) {
    const overflow = await contarOverflow(file);
    if (overflow.length > 0) {
      root.append(el('div', {
        class: 'panel',
        style: 'background:#fef3c7;border-left:4px solid #b45309;padding:14px 16px',
      },
        el('div', { style: 'font-weight:600;color:#92400e;margin-bottom:6px' },
          '⚠ Este fichero contiene más datos de los que permite la versión gratuita'),
        el('ul', { class: 'small', style: 'color:#92400e;margin:6px 0;padding-left:20px;line-height:1.7' },
          ...overflow.map(o => el('li', {}, o))),
        el('div', { class: 'small', style: 'color:#92400e;margin-top:6px' },
          'Los datos siguen visibles y no se pierden, pero no podrá añadir nuevos elementos hasta activar Impro Pro. ',
          el('button', {
            class: 'ghost',
            style: 'display:inline;padding:2px 10px;font-size:12px;background:#fff;border:1px solid #b45309;color:#92400e;border-radius:4px;cursor:pointer',
            onclick: () => abrirDialogoLicencia(),
          }, '🔑 Activar Impro Pro'))));
    }
  }

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('project.titleHeader'), ' ', el('span', { class: 'tag' }, file.name)),
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: () => {
          if (!puedeCrear('proyectosPorFichero', proyectos.length)) { dialogoLimiteAlcanzado('proyectosPorFichero'); return; }
          openEditor(file, null, () => render(root, { go }));
        } }, t('project.btn.new')),
        el('button', { class: 'secondary', onclick: () => go('file') }, t('project.changeFile'))),
      el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', { style: { width: '120px' } }, t('project.col.code')),
          el('th', {}, t('project.col.title')),
          el('th', {}, t('project.col.proponent')),
          el('th', { style: { width: '320px' } }, t('project.col.actions')))),
        tbody)));

  // Panel de adjuntos del proyecto activo
  if (current) {
    const attachBox = el('div', { class: 'panel' });
    root.append(attachBox);
    renderAttachmentsPanel('proyecto', current.codpro, attachBox);
  }
}

function openEditor(file, p, onDone) {
  const editing = !!p;
  const data = Object.assign({}, ...CAMPOS.map(c => ({ [c.key]: p?.[c.key] ?? '' })));
  const inputs = {};

  const formEl = el('div');
  for (const c of CAMPOS) {
    const htmlTag = c.input === 'textarea' ? 'textarea' : 'input';
    const attrs = c.input === 'textarea' ? {} : { type: c.input };
    if (c.max) attrs.maxlength = c.max;
    const inp = el(htmlTag, { ...attrs, value: data[c.key], oninput: e => data[c.key] = e.target.value });
    if (editing && c.key === 'codpro') inp.disabled = true;
    inputs[c.key] = inp;
    const label = c.labelKey ? t(c.labelKey) : c.label;
    formEl.append(el('label', { class: 'field' }, el('span', {}, label), inp));
  }

  openModal({
    title: editing ? `${t('project.modifyTitle')} ${p.codpro}` : t('project.newTitle'),
    body: formEl,
    actions: [
      { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: editing ? t('btn.save') : t('alt.create'), kind: 'primary', onClick: async ({ close }) => {
        if (!editing) {
          if (!data.codpro || !data.codpro.trim()) { toast(L('El código es obligatorio.', 'Code is required.'), 'error'); return; }
          data.codpro = data.codpro.trim().toUpperCase();
          const ex = await file.get('proyectos', data.codpro);
          if (ex) { toast(L('Ya existe un proyecto con ese código.', 'A project with that code already exists.'), 'error'); return; }
        }
        await file.put('proyectos', data);
        toast(editing ? t('project.toast.updated') : t('project.toast.created'));
        if (state.getProject() && state.getProject().codpro === data.codpro) state.setProject(data);
        close();
        onDone();
      } },
    ],
  });
}

async function borrarProyecto(file, codpro) {
  // Borrado en cascada manual.
  const stores = ['alternativas', 'acciones', 'factores', 'efectos'];
  for (const st of stores) {
    const rows = await file.getAllByIndex(st, 'by_proj', IDBKeyRange.only(codpro)).catch(() => null)
              ?? (await file.getAll(st)).filter(r => r.codpro === codpro);
    for (const r of rows) await file.del(st, r.id ?? [r.codpro, r.codalt]);
  }
  // Caracterizaciones y juicios cuelgan de efectoId — al borrar efectos no quedan referencias activas, las dejamos huérfanas
  // (no estorban). Limpieza profunda en la fase de pulido si hace falta.
  await file.del('proyectos', codpro);
}

/** Cuenta cuántos elementos del fichero superan los límites de la versión free. */
async function contarOverflow(file) {
  const out = [];
  try {
    const proyectos = await file.getAll('proyectos');
    if (proyectos.length > LIMITES_FREE.proyectosPorFichero) {
      out.push(`${proyectos.length} proyectos (gratis: ${LIMITES_FREE.proyectosPorFichero})`);
    }
    for (const p of proyectos) {
      const alts = (await file.getAll('alternativas')).filter(a => a.codpro === p.codpro);
      if (alts.length > LIMITES_FREE.alternativasPorProyecto) {
        out.push(`Proyecto ${p.codpro}: ${alts.length} alternativas (gratis: ${LIMITES_FREE.alternativasPorProyecto})`);
      }
      const factores = (await file.getAll('factores')).filter(f => f.codpro === p.codpro);
      if (factores.length > LIMITES_FREE.factoresPorProyecto) {
        out.push(`Proyecto ${p.codpro}: ${factores.length} factores (gratis: ${LIMITES_FREE.factoresPorProyecto})`);
      }
      for (const a of alts) {
        const acc = (await file.getAll('acciones')).filter(x => x.codpro === p.codpro && x.codalt === a.codalt);
        if (acc.length > LIMITES_FREE.accionesPorAlternativa) {
          out.push(`Alternativa ${a.codalt} de ${p.codpro}: ${acc.length} acciones (gratis: ${LIMITES_FREE.accionesPorAlternativa})`);
        }
        const ef = (await file.getAll('efectos')).filter(x => x.codpro === p.codpro && x.codalt === a.codalt);
        if (ef.length > LIMITES_FREE.efectosPorAlternativa) {
          out.push(`Alternativa ${a.codalt} de ${p.codpro}: ${ef.length} efectos (gratis: ${LIMITES_FREE.efectosPorAlternativa})`);
        }
      }
    }
    const inds = await file.getAll('indicadores');
    if (inds.length > LIMITES_FREE.indicadoresCustom) {
      out.push(`${inds.length} indicadores personalizados (gratis: ${LIMITES_FREE.indicadoresCustom})`);
    }
  } catch (_) { /* tolerante a errores: no bloquear la UI por un banner */ }
  return out;
}
