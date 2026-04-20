// app.js — bootstrap, view router, status bar, menus.

import { $, $$, el, clear, toast } from './ui.js';
import { t, lang, applyToDOM, setDocumentLang } from './i18n.js';
import * as state from './state.js';

import { renderFile, cargarEjemplo } from './views/file.js';
import { renderProject }         from './views/project.js';
import { renderDefaults }        from './views/defaults.js';
import { renderAlternatives }    from './views/alternatives.js';
import { renderActions }         from './views/actions.js';
import { renderFactors }         from './views/factors.js';
import { renderCaracterization } from './views/caracterization.js';
import { renderJudgment }        from './views/judgment.js';
import { renderReport }          from './views/report.js';
import { renderIndicators }      from './views/indicators.js';
import { renderIndicatorEditor, setPendingIndicator } from './views/indicator-editor.js';
import { renderMatrix }          from './views/matrix.js';
import { renderIncompatibilities } from './views/incompatibilities.js';
import { renderHealth }          from './views/health.js';
import { renderManualEN as renderManual } from './views/manual-en.js';
import { renderAbout }           from './views/about.js';
import { showHelp, setupHelpKeyboard } from './views/help.js';
import { loadCustomIndicadoresFromFile, loadIndicadoresImpro3, applyEnglishOverridesToCculIndicators, localizeMethodologyLabels } from './methodology.js';
import { onFileWrite } from './db.js';
import * as filesystem from './filesystem.js';
import * as dbMod from './db.js';

const ROUTES = {
  home:            { needs: 'none',    render: renderHome,            label: 'Home' },
  file:            { needs: 'none',    render: renderFile,            label: 'File' },
  project:         { needs: 'file',    render: renderProject,         label: 'Project' },
  defaults:        { needs: 'project', render: renderDefaults,        label: 'Default settings' },
  alternatives:    { needs: 'project', render: renderAlternatives,    label: 'Alternatives' },
  actions:         { needs: 'alt',     render: renderActions,         label: 'Actions' },
  factors:         { needs: 'project', render: renderFactors,         label: 'Environmental factors' },
  caracterization: { needs: 'alt',     render: renderCaracterization, label: 'Identification and characterisation' },
  judgment:        { needs: 'alt',     render: renderJudgment,        label: 'Impact judgment' },
  report:          { needs: 'project', render: renderReport,          label: 'Report generation' },
  indicators:      { needs: 'file',    render: renderIndicators,      label: 'Indicator catalogue' },
  indicatorEditor: { needs: 'file',    render: renderIndicatorEditor, label: 'Indicator editor' },
  matrix:          { needs: 'alt',     render: renderMatrix,          label: 'Impact matrix' },
  incompatibilities:{ needs: 'project',render: renderIncompatibilities, label: 'Incompatibilities' },
  health:          { needs: 'project', render: renderHealth,          label: 'Study health' },
  manual:          { needs: 'none',    render: renderManual,          label: 'User manual' },
  about:           { needs: 'none',    render: renderAbout,           label: 'About Impro' },
};

const main = $('#main');
let currentView = 'home';

export function go(view) {
  const r = ROUTES[view];
  if (!r) return;
  const need = r.needs;
  if (need === 'file' && !state.getFile()) {
    toast(lang === 'en' ? 'Open or create a working file first.' : 'Primero abra o cree un fichero de trabajo.', 'warn');
    view = 'file';
  } else if (need === 'project' && !state.getProject()) {
    const msg = state.getFile()
      ? (lang === 'en' ? 'Choose a project before continuing.' : 'Elija un proyecto antes de continuar.')
      : (lang === 'en' ? 'Open a file first.'                 : 'Primero abra un fichero.');
    toast(msg, 'warn');
    view = state.getFile() ? 'project' : 'file';
  } else if (need === 'alt' && !state.getAlt()) {
    if (!state.getFile()) view = 'file';
    else if (!state.getProject()) view = 'project';
    else { toast(lang === 'en' ? 'Choose an alternative.' : 'Elija una alternativa.', 'warn'); view = 'alternatives'; }
  }
  currentView = view;
  clear(main);
  const section = el('section', { class: 'view active', id: `view-${view}` });
  main.appendChild(section);
  ROUTES[view].render(section, { go });
  main.focus();
}

function renderHome(root) {
  // Two entry points: explore the example, or start a new study from scratch.
  root.innerHTML = `
    <div class="hero">
      <h1>${t('home.welcome')}</h1>
      <p class="hero-lead">${t('home.lead')}</p>

      <div class="home-cards">
        <button class="home-card home-card-primary" data-action="home-start-demo">
          <div class="home-card-icon">🏛</div>
          <div class="home-card-title">${t('home.demoTitle')}</div>
          <div class="home-card-desc">${t('home.demoDesc')}</div>
          <div class="home-card-action">${t('home.demoAction')}</div>
        </button>
        <button class="home-card" data-action="home-start-blank">
          <div class="home-card-icon">📄</div>
          <div class="home-card-title">${t('home.blankTitle')}</div>
          <div class="home-card-desc">${t('home.blankDesc')}</div>
          <div class="home-card-action">${t('home.blankAction')}</div>
        </button>
      </div>

      <div class="home-steps">
        <h3>${t('home.stepsTitle')}</h3>
        <ol>
          <li>${t('home.step1')}</li>
          <li>${t('home.step2')}</li>
          <li>${t('home.step3')}</li>
          <li>${t('home.step4')}</li>
          <li>${t('home.step5')}</li>
        </ol>
        <p class="small muted">${t('home.shortcutsHint')}</p>
      </div>
    </div>`;
}

/* ---------- status bar ---------- */

function refreshStatusBar() {
  const s = state.getState();
  let fileLabel = s.file ? s.file.name : '—';
  if (s.diskHandle) {
    const saved   = lang === 'en' ? 'saved'    : 'guardado';
    const unsaved = lang === 'en' ? 'unsaved'  : 'sin guardar';
    fileLabel += s.dirty ? ` 💾 (${unsaved})` : ` 💾 (${saved})`;
  }
  $('#sb-file').textContent    = fileLabel;
  $('#sb-project').textContent = s.project ? `${s.project.codpro} · ${s.project.titulo || ''}`.trim() : '—';
  $('#sb-alt').textContent     = s.alt     ? `${s.alt.codalt} · ${s.alt.nombre}`.trim() : '—';
  $('#sb-acc').textContent = s.counts.acciones;
  $('#sb-fac').textContent = s.counts.factores;
  $('#sb-ef').textContent  = s.counts.efectos;
  // Color del indicador según dirty
  const sbFile = $('#sb-file');
  if (sbFile) {
    sbFile.style.color = s.dirty ? 'var(--melissa-rojo)' : '';
    sbFile.style.fontWeight = s.dirty ? '600' : '';
  }
  // Academic open-access build has no licence tier — the badge is hidden via CSS.
}

/* ---------- menu wiring ---------- */

function wireMenus() {
  // Submenús (top bar)
  const menuLis = $$('#menubar > ul > li');
  for (const li of menuLis) {
    const btn = li.querySelector(':scope > button');
    const submenu = li.querySelector(':scope > .submenu');
    if (!submenu) continue; // Botones sin submenú (Ayuda) los maneja el handler global
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = li.classList.contains('open');
      menuLis.forEach(o => o.classList.remove('open'));
      if (!wasOpen) li.classList.add('open');
    });
  }
  document.addEventListener('click', () => menuLis.forEach(o => o.classList.remove('open')));

  // Any button with data-action navigates
  document.body.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    menuLis.forEach(o => o.classList.remove('open'));
    if (action === 'help') { e.preventDefault(); showHelp(currentView); return; }
    if (action === 'home-start-demo') {
      e.preventDefault();
      // Direct call — cargarEjemplo() lands on the impact matrix with the first
      // project and the base alternative already active.
      cargarEjemplo(go);
      return;
    }
    if (action === 'home-start-blank') { e.preventDefault(); go('file'); return; }
    if (ROUTES[action]) go(action);
  });
}

/* ---------- boot ---------- */

state.subscribe((kind, s) => {
  refreshStatusBar();
  if (kind === 'file') loadCustomIndicadoresFromFile(s.file).catch(console.error);
});
// Apply i18n to the static DOM (menus, sidebar, status bar).
setDocumentLang();
applyToDOM();

wireMenus();
setupHelpKeyboard(() => currentView);
refreshStatusBar();
go('home');

// Load the IMPRO3 indicator catalogue in the background.
loadIndicadoresImpro3().catch(console.error);
localizeMethodologyLabels();
applyEnglishOverridesToCculIndicators().catch(console.error);

// Reviewers land on the welcome screen and choose whether to load the
// example project or start from scratch — no silent auto-load.

// ═══ Detección de cambios → marcar dirty ═══
onFileWrite(() => { state.markDirty(); });

// ═══ Auto-save al disco cada 30s si hay cambios y hay fichero vinculado ═══
const AUTO_SAVE_INTERVAL_MS = 30000;
setInterval(async () => {
  const s = state.getState();
  if (!s.file || !s.diskHandle || !s.dirty) return;
  try {
    const ok = await filesystem.verifyPermission(s.diskHandle, true);
    if (!ok) return;
    const dump = await dbMod.exportFile(s.file);
    await filesystem.writeToHandle(s.diskHandle, dump);
    state.markSaved();
    console.log('[Impro] Auto-guardado en disco:', s.diskName);
  } catch (e) {
    console.warn('[Impro] Auto-save falló:', e.message);
  }
}, AUTO_SAVE_INTERVAL_MS);

// ═══ Aviso al cerrar pestaña si hay cambios sin guardar ═══
window.addEventListener('beforeunload', (e) => {
  if (state.getState().dirty) {
    e.preventDefault();
    e.returnValue = '';
    return '';
  }
});

// ═══ Atajo Ctrl+S para guardar manualmente ═══
document.addEventListener('keydown', async (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    const s = state.getState();
    if (!s.file) return;
    try {
      if (!s.diskHandle) {
        // No hay fichero en disco vinculado → Save As
        const handle = await filesystem.saveAsDisk(s.file.name);
        const dump = await dbMod.exportFile(s.file);
        await filesystem.writeToHandle(handle, dump);
        state.setDiskHandle(handle, handle.name || s.file.name + '.impro.json');
      } else {
        const ok = await filesystem.verifyPermission(s.diskHandle, true);
        if (!ok) throw new Error('Permission denied');
        const dump = await dbMod.exportFile(s.file);
        await filesystem.writeToHandle(s.diskHandle, dump);
        state.markSaved();
      }
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    }
  }
});

// Botón ayuda (F1) global — manejado en wireMenus pero con caso especial

// Exponer para depuración manual desde la consola
window.Impro = { state, go, setPendingIndicator };
