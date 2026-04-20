// filesystem.js — wrapper de la File System Access API
// Permite abrir/guardar el estudio como fichero .impro.json en el disco del usuario.

export function isSupported() {
  return typeof window.showOpenFilePicker === 'function' &&
         typeof window.showSaveFilePicker === 'function';
}

const PICKER_OPTS = {
  types: [{
    description: 'Fichero de proyecto Impro',
    accept: { 'application/json': ['.impro.json', '.json'] },
  }],
  excludeAcceptAllOption: false,
  multiple: false,
};

/**
 * Abre un diálogo de selección de archivo, devuelve { handle, data, name }.
 * data es el objeto JSON ya parseado.
 */
export async function openFromDisk() {
  if (!isSupported()) throw new Error('Su navegador no soporta File System Access API. Use Chrome, Edge u Opera reciente.');
  const [handle] = await window.showOpenFilePicker(PICKER_OPTS);
  const file = await handle.getFile();
  const text = await file.text();
  const data = JSON.parse(text);
  return { handle, data, name: file.name };
}

/**
 * Muestra "Guardar como" picker, devuelve el handle.
 * defaultName: nombre sugerido sin extensión.
 */
export async function saveAsDisk(defaultName) {
  if (!isSupported()) throw new Error('Su navegador no soporta File System Access API.');
  const opts = Object.assign({}, PICKER_OPTS, {
    suggestedName: (defaultName || 'estudio') + '.impro.json',
  });
  return window.showSaveFilePicker(opts);
}

/**
 * Escribe datos (objeto) al fichero del handle.
 */
export async function writeToHandle(handle, data) {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify(data, null, 2));
  await writable.close();
}

/**
 * Verifica si aún tenemos permiso de escritura sobre el handle.
 * Si no, lo pide de nuevo. Devuelve true si concedido.
 */
export async function verifyPermission(handle, readWrite = true) {
  if (!handle) return false;
  const opts = { mode: readWrite ? 'readwrite' : 'read' };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  if ((await handle.requestPermission(opts)) === 'granted') return true;
  return false;
}

/* =================================================================
   "Guardar como" universal — funciona tanto en navegador como en Tauri.
   ================================================================= */

/** Detecta si la app se está ejecutando dentro de Tauri (.exe). */
export function esTauri() {
  return typeof window !== 'undefined' &&
         (typeof window.__TAURI_INTERNALS__ !== 'undefined' ||
          typeof window.__TAURI__ !== 'undefined');
}

/**
 * Guarda un fichero con diálogo "Guardar como".
 *
 * En Tauri (escritorio): abre el diálogo nativo de Windows "Guardar como".
 * En navegador con File System Access API: usa el picker nativo.
 * En navegador sin esa API (Firefox, Safari): cae al método clásico
 *   <a download> que descarga directamente a la carpeta Descargas.
 *
 * @param {string} nombreSugerido  ej. "EsIA_PRO-01_2026-04-18.txt"
 * @param {string|Blob|Uint8Array} contenido  texto, blob o bytes
 * @param {object} opciones  { mime, descripcionFiltro, extensiones: ['.txt'] }
 * @returns {Promise<string|null>}  ruta/nombre escrito, o null si cancelado
 */
export async function guardarComo(nombreSugerido, contenido, opciones = {}) {
  const mime = opciones.mime || 'application/octet-stream';
  const exts = opciones.extensiones || [];
  const descFiltro = opciones.descripcionFiltro || 'Archivo';

  // ── Caso TAURI ──────────────────────────────────────────────
  if (esTauri()) {
    try {
      const { save } = window.__TAURI__?.dialog || await import('@tauri-apps/plugin-dialog');
      const { writeFile, writeTextFile } = window.__TAURI__?.fs || await import('@tauri-apps/plugin-fs');
      const filtros = exts.length ? [{ name: descFiltro, extensions: exts.map(e => e.replace(/^\./, '')) }] : [];
      const ruta = await save({ defaultPath: nombreSugerido, filters: filtros });
      if (!ruta) return null; // usuario canceló
      // Determinar si escribimos texto o binario
      if (typeof contenido === 'string') {
        await writeTextFile(ruta, contenido);
      } else if (contenido instanceof Blob) {
        const buf = new Uint8Array(await contenido.arrayBuffer());
        await writeFile(ruta, buf);
      } else {
        await writeFile(ruta, contenido); // Uint8Array
      }
      return ruta;
    } catch (err) {
      console.error('[guardarComo Tauri]', err);
      throw err;
    }
  }

  // ── Caso navegador con File System Access API ───────────────
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      const accept = {};
      accept[mime] = exts.length ? exts : ['.bin'];
      const handle = await window.showSaveFilePicker({
        suggestedName: nombreSugerido,
        types: [{ description: descFiltro, accept }],
      });
      const writable = await handle.createWritable();
      const data = (typeof contenido === 'string')
        ? new Blob([contenido], { type: mime })
        : contenido;
      await writable.write(data);
      await writable.close();
      return handle.name;
    } catch (err) {
      if (err.name === 'AbortError') return null;
      throw err;
    }
  }

  // ── Fallback navegador clásico (Firefox/Safari) ─────────────
  const blob = (typeof contenido === 'string')
    ? new Blob([contenido], { type: mime })
    : contenido;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreSugerido;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return nombreSugerido;
}
