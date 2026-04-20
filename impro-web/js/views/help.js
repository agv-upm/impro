// views/help.js — Contextual help (F1) for Impro.
// Opens a modal with the entry from HELP_EN keyed by the current view name.

import { openModal, closeModal } from '../ui.js';
import { HELP_EN } from './help-en.js';

export function showHelp(viewKey) {
  const entry = HELP_EN[viewKey] || HELP_EN.home;
  openModal({
    title: entry.title,
    width: '720px',
    body: entry.body,
    actions: [{ label: 'Close', kind: 'primary', onClick: ({ close }) => close() }],
  });
}

export function setupHelpKeyboard(getCurrentView) {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F1') {
      e.preventDefault();
      const view = typeof getCurrentView === 'function' ? getCurrentView() : 'home';
      showHelp(view);
    } else if (e.key === 'Escape') {
      closeModal();
    }
  });
}
