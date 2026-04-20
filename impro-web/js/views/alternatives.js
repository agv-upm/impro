// views/alternatives.js — gestión de alternativas

import { el, toast, confirmDialog, openModal } from '../ui.js';
import { t, lang } from '../i18n.js';
import * as state from '../state.js';
import { clonarAlternativa } from '../methodology.js';
import { puedeCrear } from '../licensing.js';
import { dialogoLimiteAlcanzado } from './license-dialog.js';

const L = (es, en) => lang === 'en' ? en : es;

export async function renderAlternatives(root, { go }) {
  await render(root, { go });
}

async function render(root, { go }) {
  root.innerHTML = '';
  const file = state.getFile();
  const proj = state.getProject();
  const cur = state.getAlt();

  const all = await file.getAll('alternativas');
  const lst = all.filter(a => a.codpro === proj.codpro).sort((a, b) => a.codalt - b.codalt);

  // Contar acciones y efectos por alternativa para diagnóstico
  const allAcciones = (await file.getAll('acciones')).filter(a => a.codpro === proj.codpro);
  const allEfectos  = (await file.getAll('efectos')).filter(e => e.codpro === proj.codpro);
  const countAcc = (codalt) => allAcciones.filter(a => a.codalt === codalt).length;
  const countEf  = (codalt) => allEfectos.filter(e => e.codalt === codalt).length;
  // Alternativa base (o primera) como origen candidata para reparación
  const altBase = lst.find(a => a.esBase) || lst[0];

  const tbody = el('tbody');
  if (lst.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: 5, class: 'muted', style: { textAlign: 'center', padding: '20px' } },
      t('alt.empty'))));
  } else {
    for (const a of lst) {
      const isCur = cur && cur.id === a.id;
      const nAcc = countAcc(a.codalt);
      const nEf  = countEf(a.codalt);
      const necesitaReparar = altBase && a.id !== altBase.id && nAcc === 0 && countAcc(altBase.codalt) > 0;

      tbody.append(el('tr', { class: isCur ? 'selected' : '' },
        el('td', {}, a.codalt),
        el('td', {}, a.nombre, a.esBase ? el('span', { class: 'tag', style: { marginLeft: '8px' } }, t('word.base')) : null),
        el('td', { class: 'small muted' }, a.descripcion || ''),
        el('td', { class: 'small', style: necesitaReparar ? 'color:var(--impro-turquesa);font-weight:600' : '' },
          t('alt.counts', { a: nAcc, e: nEf }),
          necesitaReparar ? el('div', { class: 'small', style: 'color:var(--impro-turquesa)' }, t('alt.empty.bad')) : null),
        el('td', {},
          el('button', { class: 'primary', onclick: async () => {
            state.setAlt(a); await state.refreshCounts();
            toast(t('alt.activeToast', { name: a.nombre }));
            go('actions');
          } }, isCur ? t('btn.active') : t('btn.choose')),
          ' ',
          el('button', { class: 'secondary', onclick: () => openEditor(file, proj, a, () => render(root, { go })) }, t('btn.modify')),
          ' ',
          necesitaReparar ? el('button', {
            class: 'secondary',
            style: 'background:#e6fafa;border-color:var(--impro-turquesa);color:var(--impro-turquesa)',
            onclick: async () => {
              const msg = L(
                `¿Clonar el contenido de la alternativa base «${altBase.nombre}» hacia «${a.nombre}»?`,
                `Clone contents of base alternative “${altBase.nombre}” into “${a.nombre}”?`);
              if (!(await confirmDialog(msg, { okLabel: t('alt.repair') }))) return;
              try {
                const res = await clonarAlternativa(file, {
                  codpro: proj.codpro,
                  codaltOrigen: altBase.codalt,
                  codaltDestino: a.codalt,
                });
                toast(L(
                  `${res.acciones.size} acc., ${res.efectos.size} ef.`,
                  `${res.acciones.size} act., ${res.efectos.size} eff.`));
                render(root, { go });
              } catch (err) { console.error(err); toast(err.message, 'error'); }
            }
          }, t('alt.repair')) : null,
          necesitaReparar ? ' ' : null,
          el('button', { class: 'danger', onclick: async () => {
            const msg = L(`¿Eliminar la alternativa «${a.nombre}»?`, `Delete alternative “${a.nombre}”?`);
            if (await confirmDialog(msg, { danger: true, okLabel: t('btn.delete') })) {
              await borrar(file, a);
              if (isCur) { state.setAlt(null); await state.refreshCounts(); }
              render(root, { go });
            }
          } }, t('btn.delete')),
        )));
    }
  }

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('alt.title.h2', { code: proj.codpro })),
      el('p', { class: 'muted' }, t('alt.intro')),
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: () => {
          if (!puedeCrear('alternativasPorProyecto', lst.length)) { dialogoLimiteAlcanzado('alternativasPorProyecto'); return; }
          openEditor(file, proj, null, () => render(root, { go }));
        } }, t('alt.new')),
        el('button', { class: 'secondary', onclick: () => abrirCopiaEfectos(file, proj, lst, () => render(root, { go })) }, t('alt.copyEffects')),
        el('button', { class: 'secondary', onclick: () => go('project') }, t('alt.backToProjects'))),
      el('table', { class: 'grid' },
        el('thead', {}, el('tr', {},
          el('th', { style: { width: '70px' } }, t('alt.col.code')),
          el('th', {}, t('alt.col.name')),
          el('th', {}, t('alt.col.desc')),
          el('th', { style: { width: '110px' } }, t('alt.col.content')),
          el('th', { style: { width: '380px' } }, t('alt.col.actions')))),
        tbody)));
}

function openEditor(file, proj, a, onDone) {
  const editing = !!a;
  const data = {
    codalt: a?.codalt ?? '',
    nombre: a?.nombre ?? '',
    descripcion: a?.descripcion ?? '',
    esBase: a?.esBase ?? false,
  };
  const inCod = el('input', { type: 'number', min: '1', value: data.codalt, oninput: e => data.codalt = Number(e.target.value) });
  const inNom = el('input', { type: 'text', value: data.nombre, oninput: e => data.nombre = e.target.value });
  const inDes = el('textarea', { value: data.descripcion, oninput: e => data.descripcion = e.target.value });
  const inBase = el('input', { type: 'checkbox', checked: data.esBase, onchange: e => data.esBase = e.target.checked });

  openModal({
    title: editing ? t('alt.editTitle', { n: a.codalt }) : t('alt.newTitle'),
    body: el('div', {},
      el('label', { class: 'field' }, el('span', {}, t('alt.field.code')), inCod),
      el('label', { class: 'field' }, el('span', {}, t('alt.field.name')), inNom),
      el('label', { class: 'field' }, el('span', {}, t('alt.field.desc')), inDes),
      el('label', { class: 'field', style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        inBase, el('span', { style: { margin: 0 } }, t('alt.field.isBase')))),
    actions: [
      { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: editing ? t('btn.save') : t('alt.create'), kind: 'primary', onClick: async ({ close }) => {
        if (!data.codalt || !data.nombre) {
          toast(L('Código y nombre son obligatorios.', 'Code and name are required.'), 'error'); return;
        }
        data.codpro = proj.codpro;
        if (editing) {
          data.id = a.id;
        } else {
          const all = (await file.getAll('alternativas')).filter(x => x.codpro === proj.codpro);
          if (all.some(x => x.codalt === data.codalt)) {
            toast(L('Ya existe una alternativa con ese código.', 'An alternative with that code already exists.'), 'error'); return;
          }
        }
        if (data.esBase) {
          const all = (await file.getAll('alternativas')).filter(x => x.codpro === proj.codpro);
          for (const x of all) if (x.esBase && x.id !== data.id) { x.esBase = false; await file.put('alternativas', x); }
        }
        const id = await file.put('alternativas', data);
        if (!editing) data.id = id;
        if (state.getAlt() && state.getAlt().id === data.id) state.setAlt(data);
        toast(editing
          ? L('Alternativa actualizada.', 'Alternative updated.')
          : L('Alternativa creada.',      'Alternative created.'));
        close(); onDone();
      } },
    ],
  });
}

async function borrar(file, a) {
  // Borrado en cascada simplificado de efectos (caracterizaciones/juicios quedan huérfanas, sin impacto)
  const efectos = (await file.getAll('efectos')).filter(e => e.codpro === a.codpro && e.codalt === a.codalt);
  for (const e of efectos) {
    await file.del('efectos', e.id);
    await file.del('caracterizaciones', e.id).catch(() => {});
    await file.del('juicios', e.id).catch(() => {});
  }
  // borrar acciones de la alternativa
  const acc = (await file.getAll('acciones')).filter(x => x.codpro === a.codpro && x.codalt === a.codalt);
  for (const x of acc) await file.del('acciones', x.id);
  await file.del('alternativas', a.id);
  toast(L('Alternativa eliminada.', 'Alternative deleted.'));
}

// ═══════════════════════════════════════════════════════════
// COPIAR EFECTOS ENTRE ALTERNATIVAS
// ═══════════════════════════════════════════════════════════
function abrirCopiaEfectos(file, proj, alternativas, onDone) {
  if (alternativas.length < 2) {
    toast(L('Necesita al menos 2 alternativas.', 'You need at least 2 alternatives.'), 'warn'); return;
  }

  let origenId = alternativas[0].id, destinoId = alternativas[1].id;
  let copiarJuicios = true;

  const selOrigen = el('select', { onchange: e => origenId = Number(e.target.value) },
    ...alternativas.map(a => el('option', { value: a.id, selected: a.id === origenId }, `${a.codalt} · ${a.nombre}${a.esBase ? ' (BASE)' : ''}`)));
  const selDestino = el('select', { onchange: e => destinoId = Number(e.target.value) },
    ...alternativas.map(a => el('option', { value: a.id, selected: a.id === destinoId }, `${a.codalt} · ${a.nombre}${a.esBase ? ' (BASE)' : ''}`)));
  const cbJuic = el('input', { type: 'checkbox', checked: copiarJuicios, onchange: e => copiarJuicios = e.target.checked });

  openModal({
    title: L('Copiar efectos entre alternativas', 'Copy effects between alternatives'),
    body: el('div', {},
      el('p', { class: 'small muted' }, L(
        'Copia todos los efectos identificados (con su caracterización) de la alternativa origen a la alternativa destino. Si el destino ya contiene efectos, los nuevos se añaden sin sobreescribir los existentes (mismo cruce acción×factor se omite).',
        'Copies every identified effect (with its characterisation) from the source alternative to the target alternative. If the target already contains effects, new ones are appended without overwriting existing ones (same action×factor crossing is skipped).')),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, el('span', {}, L('Alternativa ORIGEN', 'SOURCE alternative')), selOrigen),
        el('label', { class: 'field' }, el('span', {}, L('Alternativa DESTINO', 'TARGET alternative')), selDestino)),
      el('label', { class: 'field', style: 'display:flex;align-items:center;gap:8px' },
        cbJuic,
        el('span', { style: 'margin:0' }, L('Copiar también juicios y medidas correctoras', 'Also copy judgments and mitigation measures')))),
    actions: [
      { label: t('btn.cancel'), kind: 'secondary', onClick: ({ close }) => close() },
      { label: L('Copiar', 'Copy'), kind: 'primary', onClick: async ({ close }) => {
        if (origenId === destinoId) {
          toast(L('Origen y destino deben ser distintas.', 'Source and target must differ.'), 'error'); return;
        }
        const orig = alternativas.find(a => a.id === origenId);
        const dest = alternativas.find(a => a.id === destinoId);
        try {
          const n = await copiarEfectos(file, proj, orig, dest, copiarJuicios);
          toast(L(
            `${n} efecto(s) copiados de «${orig.nombre}» a «${dest.nombre}».`,
            `${n} effect(s) copied from “${orig.nombre}” to “${dest.nombre}”.`));
          close(); onDone();
        } catch (e) { toast('Error: ' + e.message, 'error'); }
      } },
    ],
  });
}

async function copiarEfectos(file, proj, alternativaOrigen, alternativaDestino, copiarJuicios) {
  // Origen
  const efOrig = (await file.getAll('efectos')).filter(e =>
    e.codpro === proj.codpro && e.codalt === alternativaOrigen.codalt);
  // Destino actual (para evitar duplicados)
  const efDest = (await file.getAll('efectos')).filter(e =>
    e.codpro === proj.codpro && e.codalt === alternativaDestino.codalt);
  const cruceExistente = new Set(efDest.map(e => e.accionId + ':' + e.factorId));

  let copiados = 0;
  for (const ef of efOrig) {
    const key = ef.accionId + ':' + ef.factorId;
    if (cruceExistente.has(key)) continue; // ya existe en destino, no sobrescribir

    const carOrig = await file.get('caracterizaciones', ef.id);
    const juicOrig = copiarJuicios ? await file.get('juicios', ef.id) : null;

    // Crear nuevo efecto en destino
    const newEf = Object.assign({}, ef);
    delete newEf.id;
    newEf.codalt = alternativaDestino.codalt;
    const newId = await file.put('efectos', newEf);

    // Caracterización
    if (carOrig) {
      const newCar = Object.assign({}, carOrig, { efectoId: newId });
      await file.put('caracterizaciones', newCar);
    }
    // Juicio
    if (juicOrig) {
      const newJuic = Object.assign({}, juicOrig, { efectoId: newId });
      await file.put('juicios', newJuic);
    }
    copiados++;
  }
  await state.refreshCounts();
  return copiados;
}

