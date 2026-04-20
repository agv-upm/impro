// components/tree.js — control árbol jerárquico reutilizable.
// Usa nodos { id, parentId, ... } y renderiza recursivo. Permite seleccionar y reordenar.

import { el } from '../ui.js';

export function buildTree(nodos, { rootParentId = null } = {}) {
  const byParent = new Map();
  for (const n of nodos) {
    const k = n.parentId ?? rootParentId;
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(n);
  }
  const sortFn = (a, b) => (a.orden ?? 0) - (b.orden ?? 0) || (a.codigo || '').localeCompare(b.codigo || '');
  for (const arr of byParent.values()) arr.sort(sortFn);
  function children(parentId) { return byParent.get(parentId) || []; }
  return { children, byParent };
}

/**
 * Renderiza un árbol a partir de `nodos`. Devuelve el elemento raíz <div class="tree">.
 * Opciones:
 *  - onSelect(node): callback al seleccionar
 *  - selectedId: id seleccionado inicial
 *  - meta(node): texto auxiliar (ej. peso UIP)
 *  - emptyText
 *  - rootLabel: si se pasa, se muestra un nodo virtual raíz con ese texto
 */
export function renderTree(nodos, opts = {}) {
  const { onSelect, selectedId, meta, emptyText = '(vacío)', rootLabel = null } = opts;
  const tree = el('div', { class: 'tree' });
  const { children } = buildTree(nodos);

  if (nodos.length === 0 && !rootLabel) {
    tree.append(el('p', { class: 'muted small' }, emptyText));
    return tree;
  }

  const expanded = new Set(); // start collapsed except root level
  for (const n of children(null)) expanded.add(n.id);

  function buildList(parentId) {
    const ul = el('ul');
    for (const node of children(parentId)) {
      const hijos = children(node.id);
      const isOpen = expanded.has(node.id);
      const toggle = el('span', { class: 'toggle' }, hijos.length ? (isOpen ? '▼' : '►') : '');
      const leafMark = el('span', { class: 'leaf-mark' }, hijos.length ? '' : '·');
      const nameSpan = el('span', { class: 'name' }, (node.codigo ? node.codigo + ' · ' : '') + (node.nombre || ''));
      const metaSpan = meta ? el('span', { class: 'meta' }, meta(node) || '') : null;
      const nodeEl = el('div', { class: 'node' + (selectedId === node.id ? ' selected' : ''), dataset: { id: node.id } },
        toggle, leafMark, nameSpan, metaSpan);
      nodeEl.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (ev.target === toggle && hijos.length) {
          if (expanded.has(node.id)) expanded.delete(node.id); else expanded.add(node.id);
          rerender();
          return;
        }
        tree.querySelectorAll('.node.selected').forEach(n => n.classList.remove('selected'));
        nodeEl.classList.add('selected');
        if (onSelect) onSelect(node);
      });
      const li = el('li', {}, nodeEl);
      if (hijos.length && isOpen) li.append(buildList(node.id));
      ul.append(li);
    }
    return ul;
  }

  function rerender() {
    tree.innerHTML = '';
    if (rootLabel) {
      tree.append(el('div', { class: 'node' }, el('span', { class: 'leaf-mark' }, '◆'), el('span', { class: 'name' }, rootLabel)));
    }
    tree.append(buildList(null));
  }
  rerender();
  return tree;
}
