// build.js — Single-file bundler for the IMPRO5 EN academic open-access build.
// Usage:  node build.js   (from this folder)
//
// The build is monolingual English. It concatenates every JS module under
// `impro-web/js/` into a single inline <script>, embeds the JSON datasets and
// logos, and writes `impro-web/IMPRO5-v0.31-en.html`.

const fs   = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'impro-web');
const VERSION = 'v0.31';
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const OUT = path.join(SRC, `IMPRO5-${VERSION}-en.html`);
console.log('Building →', path.basename(OUT));

const MODULES = [
  { file: 'js/ui.js',                       ns: 'ImproUI' },
  { file: 'js/db.js',                       ns: 'ImproDB' },
  { file: 'js/filesystem.js',               ns: 'ImproFS' },
  { file: 'js/state.js',                    ns: 'ImproState' },
  { file: 'js/methodology.js',              ns: 'ImproMethodology' },
  { file: 'js/licensing.js',                ns: 'ImproLicensing' },
  { file: 'js/i18n.js',                     ns: 'ImproI18n' },
  { file: 'js/components/tree.js',          ns: 'ImproTree' },
  { file: 'js/views/attachments.js',        ns: 'ViewAttachments' },
  { file: 'js/views/license-dialog.js',     ns: 'ViewLicenseDialog' },
  { file: 'js/views/defaults.js',           ns: 'ViewDefaults' },
  { file: 'js/views/file.js',               ns: 'ViewFile' },
  { file: 'js/views/project.js',            ns: 'ViewProject' },
  { file: 'js/views/alternatives.js',       ns: 'ViewAlternatives' },
  { file: 'js/views/actions.js',            ns: 'ViewActions' },
  { file: 'js/views/factors.js',            ns: 'ViewFactors' },
  { file: 'js/views/caracterization.js',    ns: 'ViewCaracterization' },
  { file: 'js/views/judgment.js',           ns: 'ViewJudgment' },
  { file: 'js/views/report.js',             ns: 'ViewReport' },
  { file: 'js/views/indicator-editor.js',   ns: 'ViewIndicatorEditor' },
  { file: 'js/views/indicators.js',         ns: 'ViewIndicators' },
  { file: 'js/views/matrix.js',             ns: 'ViewMatrix' },
  { file: 'js/views/incompatibilities.js',  ns: 'ViewIncompatibilities' },
  { file: 'js/views/health.js',             ns: 'ViewHealth' },
  { file: 'js/views/manual-en.js',          ns: 'ViewManualEN' },
  { file: 'js/views/help-en.js',            ns: 'ViewHelpEN' },
  { file: 'js/views/help.js',               ns: 'ViewHelp' },
  { file: 'js/views/about.js',              ns: 'ViewAbout' },
];

// Map of import path → global namespace. Both relative depths (`./`, `../`) are covered.
const FILE_TO_NS = {
  '../ui.js': 'ImproUI',                      './ui.js': 'ImproUI',
  '../db.js': 'ImproDB',                      './db.js': 'ImproDB',
  '../filesystem.js': 'ImproFS',              './filesystem.js': 'ImproFS',
  '../state.js': 'ImproState',                './state.js': 'ImproState',
  '../methodology.js': 'ImproMethodology',    './methodology.js': 'ImproMethodology',
  '../licensing.js': 'ImproLicensing',        './licensing.js': 'ImproLicensing',
  '../i18n.js': 'ImproI18n',                  './i18n.js': 'ImproI18n',
  '../components/tree.js': 'ImproTree',       './components/tree.js': 'ImproTree',
  '../views/file.js': 'ViewFile',             './views/file.js': 'ViewFile',         './file.js': 'ViewFile',
  '../views/project.js': 'ViewProject',       './views/project.js': 'ViewProject',   './project.js': 'ViewProject',
  '../views/defaults.js': 'ViewDefaults',     './views/defaults.js': 'ViewDefaults', './defaults.js': 'ViewDefaults',
  '../views/alternatives.js': 'ViewAlternatives', './views/alternatives.js': 'ViewAlternatives', './alternatives.js': 'ViewAlternatives',
  '../views/actions.js': 'ViewActions',       './views/actions.js': 'ViewActions',   './actions.js': 'ViewActions',
  '../views/factors.js': 'ViewFactors',       './views/factors.js': 'ViewFactors',   './factors.js': 'ViewFactors',
  '../views/caracterization.js': 'ViewCaracterization', './views/caracterization.js': 'ViewCaracterization', './caracterization.js': 'ViewCaracterization',
  '../views/judgment.js': 'ViewJudgment',     './views/judgment.js': 'ViewJudgment', './judgment.js': 'ViewJudgment',
  '../views/report.js': 'ViewReport',         './views/report.js': 'ViewReport',     './report.js': 'ViewReport',
  '../views/indicators.js': 'ViewIndicators', './views/indicators.js': 'ViewIndicators', './indicators.js': 'ViewIndicators',
  '../views/indicator-editor.js': 'ViewIndicatorEditor', './views/indicator-editor.js': 'ViewIndicatorEditor', './indicator-editor.js': 'ViewIndicatorEditor',
  '../views/matrix.js': 'ViewMatrix',         './views/matrix.js': 'ViewMatrix',     './matrix.js': 'ViewMatrix',
  '../views/incompatibilities.js': 'ViewIncompatibilities', './views/incompatibilities.js': 'ViewIncompatibilities', './incompatibilities.js': 'ViewIncompatibilities',
  '../views/health.js': 'ViewHealth',         './views/health.js': 'ViewHealth',     './health.js': 'ViewHealth',
  '../views/manual-en.js': 'ViewManualEN',    './views/manual-en.js': 'ViewManualEN', './manual-en.js': 'ViewManualEN',
  '../views/help-en.js': 'ViewHelpEN',        './views/help-en.js': 'ViewHelpEN',    './help-en.js': 'ViewHelpEN',
  '../views/help.js': 'ViewHelp',             './views/help.js': 'ViewHelp',         './help.js': 'ViewHelp',
  '../views/attachments.js': 'ViewAttachments', './views/attachments.js': 'ViewAttachments', './attachments.js': 'ViewAttachments',
  '../views/license-dialog.js': 'ViewLicenseDialog', './views/license-dialog.js': 'ViewLicenseDialog', './license-dialog.js': 'ViewLicenseDialog',
  '../views/about.js': 'ViewAbout',           './views/about.js': 'ViewAbout',       './about.js': 'ViewAbout',
};

function read(rel) { return fs.readFileSync(path.join(SRC, rel), 'utf8'); }

function processModule(file, source) {
  const importRe = /^import\s+(?:(\*\s+as\s+\w+)|(\{[^}]+\})|(\w+))\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/gm;
  const deps = [];
  source.replace(importRe, function(_full, starAs, named, defaultName, from) {
    const ns = FILE_TO_NS[from];
    if (!ns) { console.warn('  Unknown import:', from, 'in', file); return ''; }
    if (starAs) {
      const localName = starAs.match(/\*\s+as\s+(\w+)/)[1];
      deps.push('var ' + localName + ' = ' + ns + ';');
    } else if (named) {
      const items = named.replace(/[{}]/g, '').split(',').map(s => s.trim()).filter(Boolean);
      const destruc = items.map(i => {
        const a = i.match(/^(\w+)\s+as\s+(\w+)$/);
        return a ? a[1] + ': ' + a[2] : i;
      }).join(', ');
      deps.push('var { ' + destruc + ' } = ' + ns + ';');
    } else if (defaultName) {
      deps.push('var ' + defaultName + ' = ' + ns + '.default || ' + ns + ';');
    }
    return '';
  });

  const exports = [];
  const exportDecl = /^\s*export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;
  let m;
  while ((m = exportDecl.exec(source)) !== null) exports.push(m[1]);
  const exportList = /^\s*export\s*\{([^}]+)\}\s*;?\s*$/gm;
  while ((m = exportList.exec(source)) !== null) {
    m[1].split(',').map(s => s.trim()).forEach(n => { if (n) exports.push(n.split(/\s+as\s+/)[1] || n); });
  }

  let body = source.replace(importRe, '');
  body = body.replace(/\bexport\s+/g, '');

  return { deps: deps.join('\n  '), body, exports };
}

// === BUILD ===
console.log('Reading modules…');

let jsBlocks = [];

jsBlocks.push('// ========== Version & embedded data ==========');
jsBlocks.push(`var IMPRO5_VERSION = ${JSON.stringify(VERSION)};`);
jsBlocks.push(`var IMPRO5_BUILD_DATE = ${JSON.stringify(BUILD_DATE)};`);
jsBlocks.push(`var IMPRO5_LANG = "en";`);

console.log('Embedding JSON datasets…');
jsBlocks.push('var ARBOL_GENERICO_DATA = '    + read('data/arbol-generico-en.json').trim()     + ';');
jsBlocks.push('var ACCIONES_GENERICAS_DATA = '+ read('data/acciones-genericas-en.json').trim() + ';');
jsBlocks.push('var PLANTILLAS_DATA = '        + read('data/plantillas-en.json').trim()         + ';');
jsBlocks.push('var INDICADORES_IMPRO3_DATA = '+ read('data/indicadores-impro3-en.json').trim() + ';');
jsBlocks.push('var MEDIDAS_TIPO_DATA = '      + read('data/medidas-tipo-en.json').trim()       + ';');
jsBlocks.push('var EJEMPLO_CCUL_DATA = '      + read('data/ejemplo-ccul-en.json').trim()       + ';');
jsBlocks.push('var INDICADORES_CCUL_EN_DATA = ' + read('data/indicadores-ccul-en.json').trim() + ';');

for (const m of MODULES) {
  console.log('  - ' + m.file + ' → ' + m.ns);
  const src = read(m.file);
  const p = processModule(m.file, src);
  jsBlocks.push('\n// ========== Module: ' + m.file + ' ==========');
  jsBlocks.push('var ' + m.ns + ' = (function() {');
  if (p.deps) jsBlocks.push('  ' + p.deps);
  jsBlocks.push(p.body);
  jsBlocks.push('  return { ' + p.exports.join(', ') + ' };');
  jsBlocks.push('})();');
}

console.log('  - js/app.js → bootstrap');
const appProc = processModule('js/app.js', read('js/app.js'));
jsBlocks.push('\n// ========== App bootstrap ==========');
jsBlocks.push('(function() {');
if (appProc.deps) jsBlocks.push('  ' + appProc.deps);
jsBlocks.push(appProc.body);
jsBlocks.push('})();');

let js = jsBlocks.join('\n');

// Replace literal fetch('data/xxx.json') calls by the embedded constants.
console.log('Rewriting fetch() calls to embedded data…');
const fetchRewrites = [
  [/fetch\(['"`]data\/arbol-generico(?:-en)?\.json['"`]\)/g, 'ARBOL_GENERICO_DATA'],
  [/fetch\(['"`]data\/acciones-genericas(?:-en)?\.json['"`]\)/g, 'ACCIONES_GENERICAS_DATA'],
  [/fetch\(['"`]data\/ejemplo-ccul(?:-en)?\.json['"`]\)/g, 'EJEMPLO_CCUL_DATA'],
  [/fetch\(['"`]data\/indicadores-ccul-en\.json['"`]\)/g, 'INDICADORES_CCUL_EN_DATA'],
  [/fetch\(['"`]data\/plantillas(?:-en)?\.json['"`]\)/g, 'PLANTILLAS_DATA'],
  [/fetch\(['"`]data\/indicadores-impro3(?:-en)?\.json['"`]\)/g, 'INDICADORES_IMPRO3_DATA'],
  [/fetch\(['"`]data\/medidas-tipo(?:-en)?\.json['"`]\)/g, 'MEDIDAS_TIPO_DATA'],
];
for (const [re, constName] of fetchRewrites) {
  js = js.replace(re,
    `Promise.resolve({ json: function(){ return Promise.resolve(${constName}); }, ok: true, text: function(){ return Promise.resolve(JSON.stringify(${constName})); } })`);
}

console.log('Assembling HTML…');
const css = read('css/styles.css');
const html = read('index.html');

const improLogoPath = path.join(SRC, 'IMPRO_LOGO.png');
let improLogoDataUri = '';
if (fs.existsSync(improLogoPath)) {
  const b64 = fs.readFileSync(improLogoPath).toString('base64');
  improLogoDataUri = 'data:image/png;base64,' + b64;
  console.log('IMPRO logo embedded (' + (b64.length / 1024).toFixed(1) + ' KB base64)');
}

const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/);
let bodyContent = bodyMatch ? bodyMatch[1] : '';
bodyContent = bodyContent.replace(/<script[^>]*type=["']module["'][^>]*><\/script>/g, '');
bodyContent = bodyContent.replace(/<script[^>]*src=["'][^"']*["'][^>]*><\/script>/g, '');
if (improLogoDataUri) {
  bodyContent = bodyContent.replace(/src=["']IMPRO_LOGO\.png["']/g, 'src="' + improLogoDataUri + '"');
  js = 'var LOGO_IMPRO_DATA = "' + improLogoDataUri + '";\n' + js;
}
// Academic build: no corporate watermark, no secondary logo injection.

const TITLE = 'Impro · Environmental Impact Assessment';
const DESC  = 'Impro — Single-file web application for Environmental Impact Assessment based on the systematic methodology of Domingo Gómez Orea.';
const FAVICON_COLOR = '#009999';
const FAVICON_SVG_B64 = 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cmVjdCB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgcng9IjIyIiByeT0iMjIiIGZpbGw9IiMwMDk5OTkiLz48dGV4dCB4PSI2NCIgeT0iOTIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCxIZWx2ZXRpY2Esc2Fucy1zZXJpZiIgZm9udC1zaXplPSI4NCIgZm9udC13ZWlnaHQ9IjkwMCIgZmlsbD0iI2ZmZiIgbGV0dGVyLXNwYWNpbmc9Ii00Ij5JNTwvdGV4dD48L3N2Zz4=';

const out = '<!doctype html>\n' +
  '<html lang="en">\n' +
  '<head>\n' +
  '  <meta charset="utf-8" />\n' +
  '  <meta name="viewport" content="width=device-width,initial-scale=1" />\n' +
  '  <title>' + TITLE + '</title>\n' +
  '  <meta name="description" content="' + DESC + '" />\n' +
  '  <meta name="theme-color" content="' + FAVICON_COLOR + '" />\n' +
  '  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,' + FAVICON_SVG_B64 + '" />\n' +
  '  <style>\n' + css + '\n  </style>\n' +
  '</head>\n' +
  '<body>\n' +
  bodyContent + '\n' +
  '<script>\n' +
  '"use strict";\n' +
  js + '\n' +
  '</script>\n' +
  '</body>\n' +
  '</html>\n';

fs.writeFileSync(OUT, out, 'utf8');
console.log('\n✓ Written: ' + OUT);
console.log('  Size: ' + (out.length / 1024).toFixed(1) + ' KB (' + out.split('\n').length + ' lines)');
