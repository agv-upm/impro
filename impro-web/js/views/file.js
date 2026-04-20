// views/file.js — gestión de ficheros (.IM3 virtuales)

import { el, toast, openModal, confirmDialog, promptDialog } from '../ui.js';
import { t, lang } from '../i18n.js';
import * as state from '../state.js';
import * as db from '../db.js';
import * as methodology from '../methodology.js';
import * as filesystem from '../filesystem.js';

export async function renderFile(root, { go }) {
  await renderInside(root, { go });
}

async function renderInside(root, { go }) {
  root.innerHTML = '';
  const files = await db.listFiles();
  const current = state.getFile();

  const tbody = el('tbody');
  if (files.length === 0) {
    tbody.append(el('tr', {}, el('td', { colspan: 4, class: 'muted', style: { textAlign: 'center', padding: '20px' } },
      t('file.empty'))));
  } else {
    for (const f of files) {
      const isCurrent = current && current.name === f.name;
      const tr = el('tr', { class: isCurrent ? 'selected' : '' },
        el('td', {}, isCurrent ? el('strong', {}, f.name + ' · ' + t('btn.active').toLowerCase()) : f.name),
        el('td', { class: 'small muted' }, new Date(f.created || 0).toLocaleString()),
        el('td', { class: 'small muted' }, new Date(f.lastUsed || 0).toLocaleString()),
        el('td', {},
          el('button', { class: 'primary', onclick: async () => {
            const handle = await db.openFile(f.name);
            state.setFile(handle);
            toast(t('file.loadedToast', { name: f.name }));
            go('project');
          }}, isCurrent ? t('file.reopen') : t('file.open')),
          ' ',
          (filesystem.isSupported() && lang !== 'en')
            ? el('button', { class: 'secondary', onclick: () => guardarEnDisco(f.name) }, t('btn.saveDisk'))
            : null,
          ' ',
          lang !== 'en'
            ? el('button', { class: 'secondary', onclick: () => exportToJson(f.name) }, t('btn.exportJson'))
            : null,
          ' ',
          el('button', { class: 'danger', onclick: async () => {
            const msg = lang === 'en'
              ? `Delete file “${f.name}” and all its projects?`
              : `¿Borrar el fichero «${f.name}» y todos sus proyectos?`;
            const title = lang === 'en' ? 'Delete file' : 'Borrar fichero';
            if (await confirmDialog(msg, { title, danger: true, okLabel: t('btn.delete') })) {
              try {
                state.setFile(null);
                await new Promise(r => setTimeout(r, 100));
                await db.deleteFile(f.name);
                toast(lang === 'en' ? `File “${f.name}” deleted.` : `Fichero «${f.name}» borrado.`);
                renderInside(root, { go });
              } catch (e) { toast(e.message, 'error'); }
            }
          }}, t('btn.delete')),
        ));
      tbody.append(tr);
    }
  }

  const grid = el('table', { class: 'grid' },
    el('thead', {}, el('tr', {},
      el('th', {}, t('file.col.name')),
      el('th', {}, t('file.col.created')),
      el('th', {}, t('file.col.lastUsed')),
      el('th', { style: { width: '320px' } }, t('file.col.actions')))),
    tbody);

  root.append(
    el('div', { class: 'panel' },
      el('h2', {}, t('file.title')),
      el('p', { class: 'muted' }, t('file.intro')),
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: async () => {
          const prompt = lang === 'en' ? 'Name of the new file (no extension)' : 'Nombre del nuevo fichero (sin extensión)';
          const name = await promptDialog(prompt, '', { title: t('btn.newFile') });
          if (!name) return;
          if (files.some(f => f.name.toLowerCase() === name.toLowerCase())) {
            toast(lang === 'en' ? 'A file with that name already exists.' : 'Ya existe un fichero con ese nombre.', 'error');
            return;
          }
          const handle = await db.openFile(name);
          state.setFile(handle);
          toast(lang === 'en' ? `File “${name}” created.` : `Fichero «${name}» creado.`);
          go('project');
        }}, t('btn.newFile')),
        (filesystem.isSupported() && lang !== 'en')
          ? el('button', { class: 'primary', onclick: () => abrirDesdeDisco(go) }, t('btn.openFromDisk'))
          : null,
        lang !== 'en'
          ? el('button', { class: 'secondary', onclick: () => importFromJson(go) }, t('btn.importFromJson'))
          : null,
        el('button', { class: 'secondary', onclick: () => cargarEjemplo(go) }, t('btn.loadExample')),
        lang !== 'en'
          ? el('button', { class: 'danger', style: 'margin-left:auto', onclick: () => resetEmergencia(go) }, t('file.resetAll'))
          : null),
      grid));
}

async function exportToJson(name) {
  try {
    const handle = await db.openFile(name);
    const dump = await db.exportFile(handle);
    handle.close();
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: `${name}.impro.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exportado «${name}.impro.json».`);
  } catch (e) { toast(e.message, 'error'); }
}

async function resetEmergencia(go) {
  const ok = await confirmDialog(
    'Esto borrará TODOS los ficheros y proyectos almacenados en este equipo para Impro. NO afecta a JSONs exportados que tengas guardados. ¿Continuar?',
    { title: '⚠️ Resetear todo (emergencia)', danger: true, okLabel: 'Borrar todo' }
  );
  if (!ok) return;
  try {
    state.setFile(null);
    await new Promise(r => setTimeout(r, 200));
    const results = await db.resetAllDatabases();
    const failed = results.filter(r => !r.ok);
    if (failed.length > 0) {
      toast(`Borradas ${results.length - failed.length} bases. ${failed.length} bloqueadas — pulse F5 y reintente.`, 'warn');
    } else {
      toast(`Reset completado (${results.length} bases borradas).`);
    }
    setTimeout(() => location.reload(), 1500);
  } catch (e) { toast('Error: ' + e.message, 'error'); }
}

export async function cargarEjemplo(go, intento = 1) {
  let step = 'start';
  try {
    step = 'closing active connection';
    state.setFile(null);
    db.closeAllConnections();
    await new Promise(r => setTimeout(r, 200));

    step = 'reading example data';
    // Important: two literal fetch('data/...json') calls instead of a variable,
    // because build.js replaces string literals with the embedded constant.
    // A variable would make fetch() run for real and fail on file://.
    const resp = (lang === 'en')
      ? await fetch('data/ejemplo-ccul-en.json')
      : await fetch('data/ejemplo-ccul.json');
    const dump = await resp.json();
    const name = t('tag.example') + (dump.name || 'City-of-Culture');

    step = 'clearing previous example state';
    await new Promise((resolve) => {
      const r = indexedDB.deleteDatabase('IMPRO_FILE_' + name);
      let done = false;
      r.onsuccess = () => { if (!done) { done = true; resolve(); } };
      r.onerror   = () => { if (!done) { done = true; resolve(); } };
      r.onblocked = () => { if (!done) { done = true; resolve(); } };
      setTimeout(() => { if (!done) { done = true; resolve(); } }, 3000);
    });
    try { await db.deleteFile(name); } catch (e) { /* ignore */ }
    await new Promise(r => setTimeout(r, 300));

    step = 'opening new file';
    const handle = await db.openFile(name);
    step = 'importing data';
    await db.importIntoFile(handle, dump);

    // Recalcular magnitud + incidencia + importancia para todas las caracterizaciones
    const m = methodology;
    const cfg = { formulaIncidencia: m.FORMULA_INCIDENCIA_DEFAULT, porcentajeCorreccion: m.PORCENTAJE_CORRECCION_DEFAULT };
    const efectos = await handle.getAll('efectos');
    for (const ef of efectos) {
      const car = await handle.get('caracterizaciones', ef.id);
      if (!car) continue;
      let res = null;
      if (ef.tipoValoracion === 'cualitativa') res = m.calcularResultadosCualitativo(car, cfg.formulaIncidencia, cfg.porcentajeCorreccion);
      else if (ef.tipoValoracion === 'cuantitativa' && car.indicadorCode) {
        const ind = m.getIndicador(car.indicadorCode);
        if (ind) res = m.calcularResultadosCuantitativo(car, ind, cfg.formulaIncidencia, cfg.porcentajeCorreccion);
      }
      if (res) { Object.assign(car, res); await handle.put('caracterizaciones', car); }
    }

    // Migrar medidaCorrectora (string legacy) → medidas (array estructurado)
    const juicios = await handle.getAll('juicios');
    for (const j of juicios) {
      if (j.medidaCorrectora && (!j.medidas || j.medidas.length === 0)) {
        j.medidas = [{
          tipo: 'correctora',
          descripcion: j.medidaCorrectora,
          objetivo: '', coste: '', eficacia: 'media', responsable: ''
        }];
        delete j.medidaCorrectora;
        await handle.put('juicios', j);
      }
    }

    // Crear automáticamente una segunda alternativa para mostrar comparación
    const alts = await handle.getAll('alternativas');
    const proyectoCodpro = (await handle.getAll('proyectos'))[0]?.codpro;
    if (proyectoCodpro && alts.length === 1) {
      const altOriginal = alts[0];
      const altMejorada = (lang === 'en')
        ? {
            codpro: proyectoCodpro, codalt: 1,
            nombre: 'Layout with environmental mitigation',
            descripcion: 'Alternative with integrated measures: vegetated screens, sustainable drainage, reduced footprint.',
            esBase: false,
          }
        : {
            codpro: proyectoCodpro, codalt: 1,
            nombre: 'Trazado con mejoras ambientales',
            descripcion: 'Alternativa con medidas integradas: pantallas vegetales, drenaje sostenible, reducción de huella.',
            esBase: false,
          };
      const altMejId = await handle.put('alternativas', altMejorada);

      // Clonar toda la alt base a la alt mejorada (acciones + efectos + caracterizaciones
      // + juicios, remapeando ids) aplicando una atenuación de impactos del 40 %.
      const atenuar = (newCar) => {
        if (newCar.calidadConCual && newCar.calidadSinCual) {
          const mid = Math.round((newCar.calidadSinCual + newCar.calidadConCual) / 2);
          newCar.calidadConCual = (newCar.calidadConCual > newCar.calidadSinCual)
            ? Math.min(5, newCar.calidadConCual) : mid;
        } else if (newCar.valorCon != null && newCar.valorSin != null) {
          newCar.valorCon = newCar.valorSin + (newCar.valorCon - newCar.valorSin) * 0.6;
        }
      };
      const { efectos: efectoIdMap } = await m.clonarAlternativa(handle, {
        codpro: proyectoCodpro,
        codaltOrigen: altOriginal.codalt,
        codaltDestino: 1,
        atenuarFn: atenuar,
      });

      // Recalcular magnitud/incidencia/importancia de cada caracterización clonada
      for (const newEfId of efectoIdMap.values()) {
        const ef2 = await handle.get('efectos', newEfId);
        const car = await handle.get('caracterizaciones', newEfId);
        if (!ef2 || !car) continue;
        if (ef2.tipoValoracion === 'cualitativa') {
          Object.assign(car, m.calcularResultadosCualitativo(car, cfg.formulaIncidencia, cfg.porcentajeCorreccion));
          await handle.put('caracterizaciones', car);
        } else if (ef2.tipoValoracion === 'cuantitativa' && car.indicadorCode) {
          const ind = m.getIndicador(car.indicadorCode);
          if (ind) {
            Object.assign(car, m.calcularResultadosCuantitativo(car, ind, cfg.formulaIncidencia, cfg.porcentajeCorreccion));
            await handle.put('caracterizaciones', car);
          }
        }
      }
    }

    step = 'activating file';
    state.setFile(handle);

    // Auto-activate the first project and the base alternative so the app is
    // fully ready (no blank screens for a first-time user).
    const proyectos = await handle.getAll('proyectos');
    if (proyectos[0]) {
      state.setProject(proyectos[0]);
      const altsPost = (await handle.getAll('alternativas'))
        .filter(a => a.codpro === proyectos[0].codpro);
      const altBase = altsPost.find(a => a.esBase) || altsPost[0];
      if (altBase) state.setAlt(altBase);
    }

    // Refresh status-bar counts so actions/factors/effects show real values
    // instead of the zeroes left by setFile().
    await state.refreshCounts();

    toast(lang === 'en'
      ? 'Example loaded: Galicia City of Culture (16 valuated effects).'
      : 'Proyecto de ejemplo cargado: Ciudad de la Cultura de Galicia (16 efectos valorados).');
    // Aterrizamos en la matriz de impactos: es la pantalla que inmediatamente
    // muestra el trabajo hecho (acción × factor coloreado por importancia),
    // en lugar de dejar al usuario en una lista vacía.
    go('matrix');
  } catch (e) {
    console.error('Error al cargar ejemplo (paso: ' + step + ', intento ' + intento + '):', e);
    // Si es el primer intento y el error es de timeout/bloqueo en apertura → reset y reintento
    const msg = (e.message || '').toLowerCase();
    if (intento === 1 && (msg.includes('timeout') || msg.includes('bloque') || msg.includes('locked') || msg.includes('versionerror') || step === 'opening new file' || step === 'abriendo nuevo fichero')) {
      toast(lang === 'en'
        ? 'Database locked — resetting and retrying automatically…'
        : 'BD bloqueada — reseteando y reintentando automáticamente…', 'warn', 4000);
      try {
        state.setFile(null);
        await new Promise(r => setTimeout(r, 300));
        await db.resetAllDatabases();
        await new Promise(r => setTimeout(r, 500));
      } catch (resetErr) { console.warn('Reset failed:', resetErr); }
      return cargarEjemplo(go, 2);
    }
    toast(lang === 'en'
      ? `Error at “${step}”: ${e.message || e}. Press F5 (force reload) and try again.`
      : `Error en «${step}»: ${e.message || e}. Pulse F5 (recarga forzada) y vuelva a intentar.`,
      'error', 9000);
  }
}

function importFromJson(go) {
  const input = el('input', { type: 'file', accept: '.json,application/json' });
  input.addEventListener('change', async () => {
    const f = input.files?.[0];
    if (!f) return;
    let dump;
    try {
      const text = await f.text();
      try {
        dump = JSON.parse(text);
      } catch (parseErr) {
        toast('El archivo no es un JSON válido. Verifique que es un fichero exportado por Impro.', 'error', 6000);
        return;
      }
      // Validación mínima de estructura
      if (!dump || typeof dump !== 'object' || !dump.stores || typeof dump.stores !== 'object') {
        toast('El archivo no parece ser un fichero Impro (falta la sección «stores»).', 'error', 6000);
        return;
      }
      const proposed = (dump.name || f.name.replace(/\.impro\.json$|\.json$/i, '')) + '_imp';
      const name = await promptDialog('Nombre del fichero a crear', proposed, { title: 'Importar fichero' });
      if (!name) return;
      const handle = await db.openFile(name);
      await db.importIntoFile(handle, dump);
      state.setFile(handle);
      toast('Importado correctamente.');
      go('project');
    } catch (e) {
      console.error('Error importando fichero:', e);
      toast('No se pudo importar el fichero: ' + (e.message || 'error desconocido'), 'error', 6000);
    }
  });
  input.click();
}

// ═══════════════════════════════════════════════════════════
// FILE SYSTEM ACCESS API — abrir / guardar en disco
// ═══════════════════════════════════════════════════════════

async function abrirDesdeDisco(go) {
  try {
    const { handle, data, name } = await filesystem.openFromDisk();
    // Crear/abrir un fichero IndexedDB con nombre basado en el archivo del disco
    const fileName = (data.name || name.replace(/\.impro\.json$|\.json$/i, '')).replace(/[^a-zA-Z0-9_-]/g, '_');
    // Cerrar conexión activa
    state.setFile(null);
    db.closeAllConnections();
    await new Promise(r => setTimeout(r, 100));
    // Si existe ya, borrarlo para partir limpio
    try { await db.deleteFile(fileName); } catch (e) {}
    await new Promise(r => setTimeout(r, 100));
    // Crear y cargar
    const handleDB = await db.openFile(fileName);
    await db.importIntoFile(handleDB, data);
    state.setFile(handleDB);
    state.setDiskHandle(handle, name);
    toast(`Abierto desde disco: ${name}. Los cambios se guardarán automáticamente.`);
    go('project');
  } catch (e) {
    if (e.name === 'AbortError') return; // usuario canceló
    console.error(e);
    toast('Error al abrir desde disco: ' + e.message, 'error');
  }
}

async function guardarEnDisco(fileName) {
  try {
    const handleDB = await db.openFile(fileName);
    const dump = await db.exportFile(handleDB);
    handleDB.close();
    const diskHandle = await filesystem.saveAsDisk(fileName);
    await filesystem.writeToHandle(diskHandle, dump);
    // Si el fichero activo es este, vincularlo al disco
    if (state.getFile() && state.getFile().name === fileName) {
      state.setDiskHandle(diskHandle, diskHandle.name || fileName + '.impro.json');
    }
    toast(`Guardado en disco: ${diskHandle.name || fileName}. El archivo vive ahora en su disco.`);
  } catch (e) {
    if (e.name === 'AbortError') return;
    console.error(e);
    toast('Error al guardar: ' + e.message, 'error');
  }
}
