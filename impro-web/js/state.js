// state.js — estado de sesión + bus de eventos

const listeners = new Set();
const state = {
  file:    null,   // wrapper devuelto por db.openFile
  project: null,   // {codpro, titulo, ...}
  alt:     null,   // {id, codpro, codalt, nombre}
  counts:  { acciones: 0, factores: 0, efectos: 0 },
  diskHandle: null,  // FileSystemFileHandle del fichero en disco (si está vinculado)
  diskName:   null,  // nombre de fichero en disco
  dirty:      false, // hay cambios no guardados al disco
  lastSaved:  null,  // timestamp del último guardado a disco
};

export function getState() { return state; }
export function getFile() { return state.file; }
export function getProject() { return state.project; }
export function getAlt() { return state.alt; }

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(kind) { for (const l of listeners) try { l(kind, state); } catch (e) { console.error(e); } }

export function setFile(file) {
  if (state.file && state.file !== file) state.file.close();
  state.file = file;
  state.project = null;
  state.alt = null;
  state.counts = { acciones: 0, factores: 0, efectos: 0 };
  // Al cambiar de fichero se desvincula el handle del disco
  if (!file) { state.diskHandle = null; state.diskName = null; state.dirty = false; state.lastSaved = null; }
  emit('file');
}

/** Vincula el fichero activo con un FileSystemFileHandle del disco. */
export function setDiskHandle(handle, name) {
  state.diskHandle = handle;
  state.diskName = name;
  state.dirty = false;
  state.lastSaved = Date.now();
  emit('disk');
}

/** Marca el fichero como modificado (hay cambios sin guardar al disco). */
export function markDirty() {
  if (!state.diskHandle) return; // solo tiene sentido si hay fichero en disco
  if (state.dirty) return;
  state.dirty = true;
  emit('dirty');
}

/** Marca el fichero como guardado. */
export function markSaved() {
  state.dirty = false;
  state.lastSaved = Date.now();
  emit('dirty');
}

export function setProject(project) {
  state.project = project || null;
  state.alt = null;
  emit('project');
}

export function setAlt(alt) {
  state.alt = alt || null;
  emit('alt');
}

export function setCounts(c) {
  state.counts = { ...state.counts, ...c };
  emit('counts');
}

export async function refreshCounts() {
  if (!state.file || !state.project) {
    state.counts = { acciones: 0, factores: 0, efectos: 0 };
    emit('counts');
    return;
  }
  const codpro = state.project.codpro;
  const codalt = state.alt ? state.alt.codalt : null;
  let acciones = 0, efectos = 0;
  if (codalt != null) {
    acciones = await state.file.count('acciones', 'by_proj_alt', IDBKeyRange.only([codpro, codalt]));
    efectos  = await state.file.count('efectos',  'by_proj_alt', IDBKeyRange.only([codpro, codalt]));
  }
  const factores = await state.file.count('factores', 'by_proj', IDBKeyRange.only(codpro));
  setCounts({ acciones, factores, efectos });
}
