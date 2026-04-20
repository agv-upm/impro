// views/about.js — "About Impro" screen: version, authorship, methodology,
// privacy statement and academic contact. Monolingual English.

import { el } from '../ui.js';
import { t } from '../i18n.js';

export async function renderAbout(root, { go }) {
  // Globals injected by build.js. In ad-hoc dev servers they may be undefined.
  const version   = (typeof IMPRO5_VERSION    !== 'undefined') ? IMPRO5_VERSION    : 'dev';
  const buildDate = (typeof IMPRO5_BUILD_DATE !== 'undefined') ? IMPRO5_BUILD_DATE : '—';

  const wrap = el('div', { class: 'panel', style: 'max-width:880px;margin:0 auto' });

  // ─── Header ───
  wrap.append(
    el('div', { style: 'display:flex;align-items:center;gap:18px;border-bottom:3px solid var(--impro-turquesa);padding-bottom:14px;margin-bottom:20px' },
      el('div', { style: 'font-size:46px;font-weight:800;letter-spacing:-1px;color:var(--impro-turquesa)' }, 'Impro'),
      el('div', { style: 'flex:1' },
        el('div', { style: 'font-size:18px;font-weight:600;color:var(--melissa-gris-2)' },
          t('about.subtitle')),
        el('div', { class: 'small muted', style: 'margin-top:4px' },
          t('about.version', { v: version, d: buildDate })))));

  // ─── Authors ───
  wrap.append(section(t('about.editedBy'),
    el('p', {},
      el('strong', {}, 'Authors:'), el('br'),
      'Alejandro Gómez Villarino', el('br'),
      'Teresa Gómez Villarino', el('br'),
      'Miguel Gómez Villarino', el('br'),
      'Jesús López Santiago')));

  // ─── Methodology ───
  wrap.append(section(t('about.methodology'),
    el('p', {},
      'Impro is a full implementation of the systematic Environmental Impact Assessment methodology ',
      'developed by ', el('strong', {}, 'Domingo Gómez Orea'), ' and consolidated in:'),
    el('ul', { style: 'line-height:1.7' },
      el('li', {}, 'Gómez Orea, D. (2002). ', el('em', {},
        'Evaluación de Impacto Ambiental: un instrumento preventivo para la gestión ambiental'),
        ', 2nd ed. Mundi-Prensa, Madrid.'),
      el('li', {}, 'Gómez Orea, D. and Gómez Villarino, M.T. (2013). ', el('em', {},
        'Evaluación de Impacto Ambiental'),
        ', 3rd ed. Mundi-Prensa / Universidad Politécnica de Madrid.')),
    el('p', { class: 'small muted' },
      'Core model: Importance = Magnitude × Incidence, with characterisation through eleven qualitative attributes.')));

  // ─── Privacy ───
  wrap.append(section(t('about.privacy'),
    el('div', { style: 'background:#e6f4ea;border-left:4px solid #2f6f3e;padding:12px 14px;border-radius:6px' },
      el('p', { style: 'margin:0' },
        el('strong', {}, t('about.privacyLead')),
        t('about.privacyBody')),
      el('p', { class: 'small', style: 'margin:8px 0 0 0' },
        t('about.privacyFootnote')))));

  // ─── Licence ───
  wrap.append(section(t('about.license'),
    el('div', {},
      el('p', {},
        'Impro is distributed as ',
        el('strong', {}, 'open-access academic software'),
        ' accompanying the research article. It is free to use for research, teaching and professional practice.'),
      el('p', { class: 'small muted' },
        'Source code and data are bundled in this single HTML file. Re-use is permitted with attribution to the authors and the cited references.'))));

  // ─── Contact ───
  wrap.append(section(t('about.support'),
    el('p', {}, 'For questions, bug reports or feature requests, please contact the corresponding author:'),
    el('p', { style: 'font-size:15px' },
      el('a', { href: 'mailto:alejandro.gomez.villarino@upm.es', style: 'color:var(--impro-turquesa);font-weight:600' },
        'alejandro.gomez.villarino@upm.es'))));

  // ─── Technology ───
  wrap.append(section(t('about.tech'),
    el('ul', { class: 'small', style: 'line-height:1.7' },
      el('li', {}, 'Single-file web application — runs entirely in the browser.'),
      el('li', {}, 'Vanilla ES2022 JavaScript, with no frameworks and no runtime dependencies in the delivered artefact.'),
      el('li', {}, 'Local persistence via IndexedDB; studies never leave the user\u2019s computer.'),
      el('li', {}, 'Fully functional offline once the page has loaded.'))));

  // ─── Buttons ───
  wrap.append(el('div', { class: 'toolbar', style: 'margin-top:20px;justify-content:center' },
    el('button', { class: 'secondary', onclick: () => go('manual') }, t('about.userManual')),
    el('button', { class: 'primary',   onclick: () => go('home') },   t('btn.back'))));

  root.innerHTML = '';
  root.append(wrap);
}

function section(title, ...content) {
  const s = el('div', { style: 'margin-top:18px' });
  s.append(el('h3', { style: 'color:var(--melissa-gris-2);margin:0 0 8px;font-size:16px' }, title));
  for (const c of content) s.append(c);
  return s;
}
