// views/attachments.js — Gestión de documentos adjuntos del proyecto / efecto

import { el, toast, confirmDialog, openModal } from '../ui.js';
import { lang } from '../i18n.js';
import * as state from '../state.js';

const L = (es, en) => lang === 'en' ? en : es;

/**
 * Renderiza el panel de adjuntos para un "scope".
 * scope: 'proyecto' | 'efecto'
 * scopeId: codpro del proyecto (si scope='proyecto') o id del efecto (si scope='efecto')
 */
export async function renderAttachmentsPanel(scope, scopeId, container) {
  const file = state.getFile();
  const proj = state.getProject();
  if (!file || !proj) return;

  async function reload() {
    container.innerHTML = '';
    const all = await file.getAll('adjuntos');
    const adj = all.filter(a => a.codpro === proj.codpro && a.scope === scope && String(a.scopeId) === String(scopeId));

    const title = el('h4', { style: 'margin:0 0 8px 0;color:var(--melissa-gris-2)' },
      L('📎 Documentos adjuntos (' + adj.length + ')', '📎 Attached documents (' + adj.length + ')'));
    const toolbar = el('div', { class: 'toolbar', style: 'margin-bottom:8px' },
      el('button', { class: 'primary', onclick: () => addNew() }, L('+ Añadir documento', '+ Add document')));
    container.append(title, toolbar);

    if (adj.length === 0) {
      container.append(el('p', { class: 'muted small' },
        L('No hay documentos adjuntos. Pulse «Añadir documento» para subir archivos (PDF, imágenes, Word, etc.).',
          'No attached documents. Press "Add document" to upload files (PDF, images, Word, etc.).')));
      return;
    }

    const list = el('div');
    for (const a of adj) {
      const icon = iconFor(a.mime, a.nombre);
      const size = humanSize(a.size);
      const row = el('div', {
        style: 'display:flex;align-items:center;gap:10px;padding:6px 8px;background:var(--panel-2);border:1px solid var(--border-2);border-radius:6px;margin-bottom:4px',
      },
        el('span', { style: 'font-size:20px' }, icon),
        el('div', { style: 'flex:1;min-width:0' },
          el('div', { style: 'font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, a.nombre),
          el('div', { class: 'small muted' },
            L(`${size} · ${a.mime || 'tipo desconocido'} · ${new Date(a.fecha).toLocaleDateString()}`,
              `${size} · ${a.mime || 'unknown type'} · ${new Date(a.fecha).toLocaleDateString()}`)),
          a.descripcion ? el('div', { class: 'small', style: 'font-style:italic' }, a.descripcion) : null),
        el('button', { class: 'ghost', title: L('Descargar', 'Download'), onclick: () => download(a) }, '⬇️'),
        el('button', { class: 'ghost', title: L('Ver', 'View'), onclick: () => preview(a) }, '👁️'),
        el('button', { class: 'danger', style: 'padding:4px 10px', title: L('Eliminar', 'Delete'),
          onclick: async () => {
            if (await confirmDialog(
                  L(`¿Eliminar el documento «${a.nombre}»?`, `Delete document “${a.nombre}”?`),
                  { danger: true, okLabel: L('Eliminar', 'Delete') })) {
              await file.del('adjuntos', a.id);
              reload();
              toast(L('Documento eliminado.', 'Document deleted.'));
            }
          }}, '×'));
      list.append(row);
    }
    container.append(list);
  }

  async function addNew() {
    const input = el('input', { type: 'file', accept: '*/*', multiple: true });
    input.addEventListener('change', async () => {
      const files = Array.from(input.files || []);
      if (files.length === 0) return;
      for (const f of files) {
        if (f.size > 10 * 1024 * 1024) {
          if (!confirm(L(
                `«${f.name}» ocupa ${humanSize(f.size)}. Archivos grandes pueden ralentizar la aplicación. ¿Continuar?`,
                `“${f.name}” is ${humanSize(f.size)}. Large files may slow the application down. Continue?`))) continue;
        }
        const data = await readAsBase64(f);
        await file.put('adjuntos', {
          codpro: proj.codpro,
          scope, scopeId: String(scopeId),
          nombre: f.name,
          mime: f.type || 'application/octet-stream',
          size: f.size,
          fecha: Date.now(),
          descripcion: '',
          data,
        });
      }
      toast(L(`${files.length} documento(s) añadido(s).`, `${files.length} document(s) added.`));
      reload();
    });
    input.click();
  }

  function download(a) {
    const blob = dataUrlToBlob(a.data);
    const url = URL.createObjectURL(blob);
    const link = el('a', { href: url, download: a.nombre });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function preview(a) {
    const blob = dataUrlToBlob(a.data);
    const url = URL.createObjectURL(blob);
    if ((a.mime || '').startsWith('image/')) {
      openModal({
        title: '📎 ' + a.nombre,
        body: el('img', { src: url, style: 'max-width:100%;max-height:70vh;display:block;margin:0 auto' }),
        width: '800px',
        actions: [{ label: L('Cerrar', 'Close'), kind: 'primary', onClick: ({ close }) => { URL.revokeObjectURL(url); close(); } }],
      });
    } else if ((a.mime || '') === 'application/pdf') {
      openModal({
        title: '📎 ' + a.nombre,
        body: el('iframe', { src: url, style: 'width:100%;height:70vh;border:1px solid var(--border)' }),
        width: '900px',
        actions: [{ label: L('Cerrar', 'Close'), kind: 'primary', onClick: ({ close }) => { URL.revokeObjectURL(url); close(); } }],
      });
    } else {
      // Fallback: descargar
      window.open(url, '_blank');
    }
  }

  await reload();
}

// ── Helpers ──
function iconFor(mime, nombre) {
  mime = (mime || '').toLowerCase();
  const ext = (nombre || '').split('.').pop().toLowerCase();
  if (mime.startsWith('image/')) return '🖼️';
  if (mime === 'application/pdf' || ext === 'pdf') return '📕';
  if (mime.includes('word') || ext === 'doc' || ext === 'docx') return '📘';
  if (mime.includes('excel') || mime.includes('sheet') || ext === 'xls' || ext === 'xlsx' || ext === 'csv') return '📗';
  if (mime.includes('zip') || ext === 'zip' || ext === 'rar' || ext === '7z') return '🗜️';
  if (ext === 'dwg' || ext === 'dxf') return '📐';
  if (ext === 'shp' || ext === 'kml' || ext === 'geojson' || ext === 'gpx') return '🗺️';
  return '📄';
}

function humanSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function readAsBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl) {
  const [meta, b64] = dataUrl.split(',');
  const mime = meta.match(/:(.*?);/)[1];
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime });
}
