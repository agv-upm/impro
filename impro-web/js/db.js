// db.js — wrapper IndexedDB (cada fichero .IM3 = una base independiente)

const REGISTRY_DB = 'IMPRO_REGISTRY';
const FILE_PREFIX = 'IMPRO_FILE_';
const SCHEMA_VERSION = 4;

// Registro global de conexiones abiertas (para poder cerrarlas todas en emergencia)
const OPEN_CONNECTIONS = new Set();

export function closeAllConnections() {
  let closed = 0;
  for (const c of OPEN_CONNECTIONS) {
    try { c.close(); closed++; } catch (e) { /* ignore */ }
  }
  OPEN_CONNECTIONS.clear();
  return closed;
}

/* ---------- low-level helpers ---------- */

function open(name, version, upgrade) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = indexedDB.open(name, version); }
    catch (e) { reject(new Error('No se pudo abrir IndexedDB: ' + e.message + ' — Si persiste, use «Resetear todo» y vuelva a cargar.')); return; }
    let resolved = false;
    req.onupgradeneeded = (e) => {
      try { upgrade && upgrade(req.result, e.oldVersion, e.newVersion); }
      catch (err) { resolved = true; reject(new Error('Error en migración de schema: ' + err.message)); }
    };
    req.onsuccess = () => { if (!resolved) { resolved = true; OPEN_CONNECTIONS.add(req.result); const orig = req.result.close.bind(req.result); req.result.close = function(){ OPEN_CONNECTIONS.delete(req.result); return orig(); }; resolve(req.result); } };
    req.onerror   = () => { if (!resolved) { resolved = true; reject(new Error('Error abrir BD «' + name + '»: ' + (req.error?.message || req.error?.name || 'desconocido'))); } };
    req.onblocked = () => { if (!resolved) { resolved = true; reject(new Error('Base bloqueada por otra pestaña/conexión. Cierre las demás pestañas de esta app y reintente, o use «Resetear todo».')); } };
    setTimeout(() => {
      if (!resolved) { resolved = true; reject(new Error('Timeout al abrir BD. Probablemente bloqueada — pulse F5 y vuelva a intentar, o use «Resetear todo».')); }
    }, 10000);
  });
}

function tx(db, stores, mode = 'readonly') {
  const t = db.transaction(stores, mode);
  return { tx: t, store: name => t.objectStore(name), done: new Promise((res, rej) => {
    t.oncomplete = () => res();
    t.onerror    = () => rej(t.error);
    t.onabort    = () => rej(t.error || new Error('Transacción abortada'));
  }) };
}

function req(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror   = () => reject(r.error);
  });
}

/* ---------- registry of files ---------- */

async function openRegistry() {
  return open(REGISTRY_DB, 1, (db) => {
    if (!db.objectStoreNames.contains('files')) {
      db.createObjectStore('files', { keyPath: 'name' });
    }
  });
}

export async function listFiles() {
  const db = await openRegistry();
  const { store } = tx(db, ['files']);
  const all = await req(store('files').getAll());
  db.close();
  return all.sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0));
}

export async function registerFile(name) {
  const db = await openRegistry();
  const { store, done } = tx(db, ['files'], 'readwrite');
  const existing = await req(store('files').get(name));
  const now = Date.now();
  if (existing) {
    existing.lastUsed = now;
    await req(store('files').put(existing));
  } else {
    await req(store('files').add({ name, created: now, lastUsed: now }));
  }
  await done; db.close();
}

export async function deleteFile(name) {
  closeAllConnections(); // cerrar cualquier conexión huérfana antes de borrar
  await new Promise(r => setTimeout(r, 50));
  await new Promise((resolve, reject) => {
    const r = indexedDB.deleteDatabase(FILE_PREFIX + name);
    let resolved = false;
    r.onsuccess = () => { resolved = true; resolve(); };
    r.onerror   = () => { resolved = true; reject(r.error || new Error('Error al borrar la base.')); };
    r.onblocked = () => { resolved = true; reject(new Error('No se pudo borrar: la base está abierta en otra pestaña o conexión. Cierre todas las pestañas de esta app y vuelva a intentarlo.')); };
    // Timeout de seguridad: si tras 4s no responde, asumimos bloqueo
    setTimeout(() => {
      if (!resolved) { resolved = true; reject(new Error('Borrado bloqueado: una conexión sigue abierta. Pulse F5 para recargar la página y vuelva a intentar.')); }
    }, 4000);
  });
  const db = await openRegistry();
  const { store, done } = tx(db, ['files'], 'readwrite');
  await req(store('files').delete(name));
  await done; db.close();
}

/**
 * Borra TODAS las bases de Impro (registry + todos los ficheros).
 * Reset de emergencia para recuperarse de estado inconsistente.
 */
export async function resetAllDatabases() {
  // Listar todas las bases si el navegador soporta indexedDB.databases()
  let names = [];
  try {
    if (indexedDB.databases) {
      const all = await indexedDB.databases();
      names = all.map(d => d.name).filter(n => n && (n === REGISTRY_DB || n.startsWith(FILE_PREFIX)));
    }
  } catch (e) { /* navegadores antiguos */ }
  // Fallback: borrar registry + intentar borrar todas las del registry
  if (names.length === 0) {
    names.push(REGISTRY_DB);
    try {
      const reg = await openRegistry();
      const files = await listFiles().catch(() => []);
      reg.close();
      for (const f of files) names.push(FILE_PREFIX + f.name);
    } catch (e) { /* nada */ }
  }
  // Borrar todas (paralelo)
  const promises = names.map(n => new Promise((resolve) => {
    const r = indexedDB.deleteDatabase(n);
    let done = false;
    r.onsuccess = () => { done = true; resolve({ name: n, ok: true }); };
    r.onerror = () => { done = true; resolve({ name: n, ok: false, error: r.error?.message }); };
    r.onblocked = () => { done = true; resolve({ name: n, ok: false, error: 'blocked' }); };
    setTimeout(() => { if (!done) resolve({ name: n, ok: false, error: 'timeout' }); }, 4000);
  }));
  return Promise.all(promises);
}

/* ---------- a "file" database ---------- */

const STORES = {
  proyectos:         { keyPath: 'codpro' },
  alternativas:      { keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj', 'codpro']] },
  acciones:          { keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj_alt', ['codpro','codalt']],
                                 ['by_parent', 'parentId']] },
  factores:          { keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj', 'codpro'],
                                 ['by_parent', 'parentId']] },
  efectos:           { keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj_alt', ['codpro','codalt']],
                                 ['by_accion', 'accionId'],
                                 ['by_factor', 'factorId']] },
  caracterizaciones: { keyPath: 'efectoId' },
  juicios:           { keyPath: 'efectoId' },
  config:            { keyPath: 'key' },
  indicadores:       { keyPath: 'code' },
  incompatibilidades:{ keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj', 'codpro']] },
  adjuntos:          { keyPath: 'id', autoIncrement: true,
                       indexes: [['by_proj', 'codpro'], ['by_scope', ['scope','scopeId']]] },
};

export async function openFile(name) {
  const db = await open(FILE_PREFIX + name, SCHEMA_VERSION, (db, oldV) => {
    for (const [storeName, def] of Object.entries(STORES)) {
      if (!db.objectStoreNames.contains(storeName)) {
        const opts = { keyPath: def.keyPath };
        if (def.autoIncrement) opts.autoIncrement = true;
        const s = db.createObjectStore(storeName, opts);
        for (const [idxName, keyPath] of (def.indexes || [])) {
          s.createIndex(idxName, keyPath);
        }
      }
    }
  });
  await registerFile(name);
  return wrap(db, name);
}

// Callback global: se dispara al modificar IndexedDB (para marcar dirty flag)
let _onWrite = null;
export function onFileWrite(cb) { _onWrite = cb; }
function fireWrite() { if (_onWrite) try { _onWrite(); } catch (e) {} }

function wrap(db, name) {
  return {
    name,
    raw: db,
    close() { db.close(); },

    async put(store, value)        { const { store: s, done } = tx(db, [store], 'readwrite'); const r = await req(s(store).put(value)); await done; fireWrite(); return r; },
    async add(store, value)        { const { store: s, done } = tx(db, [store], 'readwrite'); const r = await req(s(store).add(value)); await done; fireWrite(); return r; },
    async del(store, key)          { const { store: s, done } = tx(db, [store], 'readwrite'); await req(s(store).delete(key)); await done; fireWrite(); },
    async get(store, key)          { const { store: s } = tx(db, [store]); return req(s(store).get(key)); },
    async getAll(store)            { const { store: s } = tx(db, [store]); return req(s(store).getAll()); },
    async getAllByIndex(store, idx, range) {
      const { store: s } = tx(db, [store]);
      return req(s(store).index(idx).getAll(range));
    },
    async clearStore(store)        { const { store: s, done } = tx(db, [store], 'readwrite'); await req(s(store).clear()); await done; fireWrite(); },
    async count(store, idx, range) {
      const { store: s } = tx(db, [store]);
      const target = idx ? s(store).index(idx) : s(store);
      return req(target.count(range));
    },
  };
}

/* ---------- export / import full file as JSON ---------- */

export async function exportFile(file) {
  const dump = { name: file.name, version: SCHEMA_VERSION, exportedAt: new Date().toISOString(), stores: {} };
  for (const storeName of Object.keys(STORES)) {
    dump.stores[storeName] = await file.getAll(storeName);
  }
  return dump;
}

export async function importIntoFile(file, dump) {
  for (const storeName of Object.keys(STORES)) {
    await file.clearStore(storeName);
  }
  for (const [storeName, rows] of Object.entries(dump.stores || {})) {
    for (const row of rows) await file.put(storeName, row);
  }
}

/* ---------- key range helpers ---------- */

export const range = {
  only: v => IDBKeyRange.only(v),
  bound: (a, b) => IDBKeyRange.bound(a, b),
};
