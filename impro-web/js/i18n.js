// i18n.js — Minimal string-table for the EN-only academic open-access build.
//
// Usage:
//   import { t } from './i18n.js';
//   t('home.welcome');                  // → "Welcome to Impro"
//   t('counts.actions', { n: 31 });     // interpolation with {n}
//
// The dictionary uses a flat namespace with dots. `lang` is fixed to 'en';
// it is still exported (and the `.en` value read in `t()`) so the rest of the
// codebase can keep its existing shape.

const DICT = {
  // ══════ GLOBAL / MENUS / STATUS BAR ════════════════════════════════
  'app.title':              { en: 'Impro · Environmental Impact Assessment' },
  'app.subtitle':           { en: '· Environmental Impact Assessment' },

  'menu.project':           { en: '1. Project ▾' },
  'menu.inventory':         { en: '2. Inventory ▾' },
  'menu.valuation':         { en: '3. Valuation ▾' },
  'menu.results':           { en: '4. Results ▾' },
  'menu.help':              { en: '❓ Help ▾' },

  'menu.file':              { en: '📁 Open / New file…' },
  'menu.chooseProject':     { en: '📋 Choose project…' },
  'menu.alternatives':      { en: '🔀 Alternatives…' },
  'menu.defaults':          { en: '⚙️ Default settings…' },
  'menu.actions':           { en: '🛠️ Project actions…' },
  'menu.factors':           { en: '🌳 Environmental factors…' },
  'menu.caracterization':   { en: '🎯 Identify and characterise effects…' },
  'menu.matrix':            { en: '🔲 Action × factor matrix…' },
  'menu.indicators':        { en: '📊 Indicator catalogue…' },
  'menu.indicatorEditor':   { en: '✏️ Create / edit indicator…' },
  'menu.judgment':          { en: '⚖️ Judgment and mitigation measures…' },
  'menu.report':            { en: '📄 Generate report…' },
  'menu.health':            { en: '✅ Study health…' },
  'menu.incompatibilities': { en: '⚠️ Incompatibilities (advanced)…' },
  'menu.manual':            { en: '📖 Full user manual' },
  'menu.helpContext':       { en: 'ℹ️ Contextual help (F1)' },
  'menu.license':           { en: '🔑 License / Activate Impro Pro…' },
  'menu.support':           { en: '📧 Support and contact…' },
  'menu.changelog':         { en: '📜 Version history' },
  'menu.about':             { en: '📋 About Impro' },

  'sidebar.file':           { en: 'File' },
  'sidebar.project':        { en: 'Project' },
  'sidebar.defaults':       { en: 'Defaults' },
  'sidebar.alternatives':   { en: 'Alt.' },
  'sidebar.actions':        { en: 'Actions' },
  'sidebar.factors':        { en: 'Factors' },
  'sidebar.identif':        { en: 'Identif.' },
  'sidebar.matrix':         { en: 'Matrix' },
  'sidebar.indic':          { en: 'Indic.' },
  'sidebar.judgment':       { en: 'Judgment' },
  'sidebar.report':         { en: 'Reports' },

  'sb.file':                { en: 'File:' },
  'sb.project':             { en: 'Project:' },
  'sb.alternative':         { en: 'Alternative:' },
  'sb.actions':             { en: 'Actions:' },
  'sb.factors':             { en: 'Factors:' },
  'sb.effects':             { en: 'Effects:' },
  'sb.free':                { en: 'FREE' },
  'sb.pro':                 { en: 'PRO' },

  // ══════ HOME ════════════════════════════════════════════════════════
  'home.welcome':           { en: 'Welcome to Impro' },
  'home.lead':              { en: 'An Environmental Impact Assessment tool built on the systematic methodology of Domingo Gómez Orea (Impro3 / Impro4 lineage). All data stays on your computer — no server, no account required.' },
  'home.demoTitle':         { en: 'Explore a worked example' },
  'home.demoDesc':          { en: 'Loads the <strong>Galicia City of Culture</strong> case study (2 alternatives, 31 actions, 48 factors, 16 valuated effects). The quickest way to see the full workflow and the methodology in action.' },
  'home.demoAction':        { en: 'Load example →' },
  'home.blankTitle':        { en: 'Start a new study from scratch' },
  'home.blankDesc':         { en: 'Create an empty working file and define your own project: alternatives, action tree, environmental factors and effects. Recommended once you are familiar with the methodology.' },
  'home.blankAction':       { en: 'New file →' },
  'home.stepsTitle':        { en: 'How to work with Impro (recommended flow)' },
  'home.step1':             { en: '<strong>Project</strong> — create a file and define the project (code, proponent, location…).' },
  'home.step2':             { en: '<strong>Alternatives</strong> — at least one baseline, plus design variants to compare.' },
  'home.step3':             { en: '<strong>Inventory</strong> — build the action tree and the environmental-factor tree (with UIP weights).' },
  'home.step4':             { en: '<strong>Valuation</strong> — identify and characterise each effect (action × factor) and issue a judgment.' },
  'home.step5':             { en: '<strong>Results</strong> — generate the report and compare alternatives.' },
  'home.shortcutsHint':     { en: 'Press <kbd>F1</kbd> on any screen for contextual help, or see the <a href="#" data-action="manual">full manual</a>.' },

  // ══════ HERO PRIMARY BUTTON (fallback) ══════════════════════════════
  'btn.openOrCreateFile':   { en: 'Open or create file' },
  'btn.newFile':            { en: 'New file' },
  'btn.loadExample':        { en: '🏛️ Load example (City of Culture)' },
  'btn.importFromJson':     { en: 'Import from JSON…' },
  'btn.openFromDisk':       { en: '📂 Open from disk…' },
  'btn.exportJson':         { en: 'Export JSON' },
  'btn.saveDisk':           { en: '💾 Save to disk' },
  'btn.delete':             { en: 'Delete' },
  'btn.cancel':             { en: 'Cancel' },
  'btn.accept':             { en: 'Accept' },
  'btn.close':              { en: 'Close' },
  'btn.save':               { en: 'Save' },
  'btn.modify':             { en: 'Modify' },
  'btn.choose':             { en: 'Choose' },
  'btn.active':             { en: 'Active' },
  'btn.new':                { en: 'New' },
  'btn.back':               { en: '« Back' },
  'btn.print':              { en: '🖨️ Print / PDF' },
  'btn.exportWord':         { en: '📝 Export to Word' },
  'btn.printReport':        { en: 'Back to judgment' },
  'btn.loadGeneric':        { en: 'Load generic tree' },
  'btn.loadGenericActions': { en: 'Load generic actions' },
  'btn.addRoot':            { en: 'Add root' },

  // ══════ FILE VIEW ═══════════════════════════════════════════════════
  'file.title':             { en: '📁 Working file' },
  'file.intro':             { en: 'Each file is analogous to a legacy Impro3 .IM3: it holds one or more projects. Data is stored locally on this computer.' },
  'file.col.name':          { en: 'File' },
  'file.col.created':       { en: 'Created' },
  'file.col.lastUsed':      { en: 'Last used' },
  'file.col.actions':       { en: 'Actions' },
  'file.empty':             { en: 'No files yet. Click “New file” to begin.' },
  'file.open':              { en: 'Open' },
  'file.reopen':            { en: 'Reopen' },
  'file.changeFile':        { en: 'Change file' },
  'file.resetAll':          { en: '⚠️ Reset everything (emergency)' },
  'file.loadedToast':       { en: 'File “{name}” opened.' },

  // ══════ PROJECT VIEW ═══════════════════════════════════════════════
  'project.title':          { en: '📋 Projects in file' },
  'project.empty':          { en: 'This file does not yet contain any project.' },
  'project.col.code':       { en: 'Code' },
  'project.col.title':      { en: 'Title' },
  'project.col.proponent':  { en: 'Proponent' },
  'project.col.actions':    { en: 'Actions' },
  'project.btn.new':        { en: 'New project' },

  // ══════ ALTERNATIVES ═══════════════════════════════════════════════
  'alt.title':              { en: 'Project alternatives' },
  'alt.new':                { en: 'New alternative' },

  // ══════ ABOUT ══════════════════════════════════════════════════════
  'about.subtitle':         { en: 'An academic and professional instrument for Environmental Impact Assessment' },
  'about.version':          { en: 'Version {v} · Build {d}' },
  'about.proActivated':     { en: 'Impro Pro activated' },
  'about.free':             { en: 'Free version' },
  'about.editedBy':         { en: '🏛 Authors' },
  'about.methodology':      { en: '📖 Methodological basis' },
  'about.privacy':          { en: '🔒 Data privacy' },
  'about.privacyLead':      { en: 'Your studies never leave your computer. ' },
  'about.privacyBody':      { en: 'Impro runs entirely in the browser: no server, no user account, no analytics, no data sent to third parties. All information is held in a local browser database and, optionally, in a JSON file on disk with periodic auto-save.' },
  'about.privacyFootnote':  { en: 'Nothing is persisted outside your own machine, and nothing is transmitted to any server.' },
  'about.license':          { en: '🔑 Licence' },
  'about.support':          { en: '📧 Contact' },
  'about.supportBody':      { en: 'For questions, bug reports, feature requests or academic collaboration, please write to:' },
  'about.tech':             { en: '⚙ Technology' },
  'about.tech.desktop':     { en: 'Single-file web application that runs in any modern browser — no installation required.' },
  'about.tech.js':          { en: 'Written in standard JavaScript (ES2022) with no external frameworks or runtime dependencies.' },
  'about.tech.persistence': { en: 'Studies are persisted in the browser database, with optional export to a JSON file on disk.' },
  'about.tech.offline':     { en: 'Works fully offline: no internet connection and no user account required.' },
  'about.versionHistory':   { en: '📜 Version history' },
  'about.userManual':       { en: '📖 User manual' },

  // ══════ LICENSE DIALOG ═════════════════════════════════════════════
  'license.title':          { en: '🔑 Impro licence' },
  'license.activated':      { en: '✓ Impro Pro activated' },
  'license.activatedDesc':  { en: 'This installation is the full edition, with no limits.' },
  'license.key':            { en: 'Key' },
  'license.freeHdr':        { en: 'Free version' },
  'license.freeIntro':      { en: 'You are using the free edition of Impro, subject to the following limits:' },
  'license.activate':       { en: 'Activate' },
  'license.changeKey':      { en: 'Change key' },
  'license.enterKey':       { en: 'Enter a valid licence key (format ' },
  'license.enterKey2':      { en: '). The key is stored locally on this computer and is never sent to any server.' },
  'license.request':        { en: 'Request an Impro Pro licence' },
  'license.dontHaveKey':    { en: 'Don’t have a key yet? ' },
  'license.deactivate':     { en: '⚠ Deactivate' },
  'license.deactivated':    { en: 'Licence deactivated. Reverted to the free edition.' },
  'license.proActivatedToast':{ en: '✓ Impro Pro activated — no limits.' },
  'license.invalid':        { en: 'Invalid key. Please check the format and characters.' },
  'license.enterFirst':     { en: 'Please enter a licence key.' },
  'license.limitTitle':     { en: '⚠ Free-edition limit reached' },
  'license.limitMsg':       { en: 'You have reached the limit of {lim} {etiqueta} in the free edition.' },
  'license.limitPro':       { en: 'Impro Pro removes all limits and the report watermark, enabling full-scale professional studies without restrictions.' },
  'license.ifKey':          { en: 'If you already have a key, you can activate it now. Otherwise, ' },
  'license.continueFree':   { en: 'Continue with the free edition' },
  'license.activatePro':    { en: '🔑 Activate Impro Pro…' },
  'license.keyLabel':       { en: 'Licence key' },
  'license.changeKeyHdr':   { en: 'Change key' },
  'license.activateHdr':    { en: 'Activate Impro Pro' },
  'license.deactivateConfirm':{ en: 'Deactivate the licence and revert to the free edition? The key will be removed from this computer.' },
  'license.limit.proyectosPorFichero':     { en: 'projects per file' },
  'license.limit.alternativasPorProyecto': { en: 'alternatives per project' },
  'license.limit.accionesPorAlternativa':  { en: 'actions per alternative' },
  'license.limit.factoresPorProyecto':     { en: 'factors per project' },
  'license.limit.efectosPorAlternativa':   { en: 'effects per alternative' },
  'license.limit.indicadoresCustom':       { en: 'custom indicators' },
  'license.freeList.proj':  { en: '{n} project per file' },
  'license.freeList.alt':   { en: '{n} alternative per project' },
  'license.freeList.act':   { en: '{n} actions per alternative' },
  'license.freeList.fac':   { en: '{n} factors per project' },
  'license.freeList.ef':    { en: '{n} effects per alternative' },
  'license.freeList.ind':   { en: '{n} custom indicators per file' },
  'license.freeList.wm':    { en: 'Watermark on generated reports' },

  // ══════ REPORT ═════════════════════════════════════════════════════
  'report.header.melissa':  { en: 'Environmental Impact Study — Report produced with Impro' },
  'report.watermark':       { en: '⚠ {text} · Activate Impro Pro to remove this watermark' },
  'report.format':          { en: 'Format:' },

  // ══════ MISC / COUNTERS / TAGS ═════════════════════════════════════
  'tag.example':            { en: '[EXAMPLE] ' },
  'dash':                   { en: '—' },
  'word.active':            { en: 'active' },
  'word.base':              { en: 'BASE' },
  'word.total':             { en: 'Total' },
  'word.description':       { en: 'Description' },
  'word.code':              { en: 'Code' },
  'word.name':              { en: 'Name' },
  'word.weight':            { en: 'Weight' },
  'word.unit':              { en: 'Unit' },
  'word.factor':            { en: 'Factor' },
  'word.action':            { en: 'Action' },
  'word.effect':            { en: 'Effect' },

  // ══════ PROJECT EDITOR ═════════════════════════════════════════════
  'project.titleHeader':    { en: '📋 Projects in file' },
  'project.field.codpro':   { en: 'Project code *' },
  'project.field.titulo':   { en: 'Title / name' },
  'project.field.promotor': { en: 'Proponent' },
  'project.field.redactor': { en: 'Prepared by' },
  'project.field.fecha':    { en: 'Date' },
  'project.field.vida':     { en: 'Design life (years)' },
  'project.field.muni':     { en: 'Municipality' },
  'project.field.prov':     { en: 'Province' },
  'project.field.region':   { en: 'Region / country' },
  'project.field.obs':      { en: 'Observations' },
  'project.field.notas':    { en: '📝 Drafting team notes (internal memo)' },
  'project.modifyTitle':    { en: 'Edit project' },
  'project.newTitle':       { en: 'New project' },
  'project.changeFile':     { en: 'Change file' },
  'project.confirmDelete':  { en: 'Delete project “{code}” and ALL its data (alternatives, actions, factors and effects)?' },
  'project.deleteTitle':    { en: 'Delete project' },
  'project.toast.deleted':  { en: 'Project deleted.' },
  'project.toast.created':  { en: 'Project created.' },
  'project.toast.updated':  { en: 'Project updated.' },
  'project.toast.active':   { en: 'Project “{code}” is now active.' },

  // ══════ ALTERNATIVES ═══════════════════════════════════════════════
  'alt.title.h2':           { en: '🔀 Alternatives of project {code}' },
  'alt.intro':              { en: 'Define at least one base alternative representing the reference situation. Design variants can be added later for comparison.' },
  'alt.col.code':           { en: 'Code' },
  'alt.col.name':           { en: 'Name' },
  'alt.col.desc':           { en: 'Description' },
  'alt.col.content':        { en: 'Content' },
  'alt.col.actions':        { en: 'Actions' },
  'alt.empty':              { en: 'No alternatives yet. Create at least one base alternative.' },
  'alt.new':                { en: 'New alternative' },
  'alt.copyEffects':        { en: '📋 Copy effects between alternatives…' },
  'alt.backToProjects':     { en: '« Back to projects' },
  'alt.counts':             { en: '{a} act. · {e} eff.' },
  'alt.empty.bad':          { en: '⚠️ empty' },
  'alt.repair':             { en: '🔧 Repair' },
  'alt.activeToast':        { en: 'Alternative “{name}” is now active.' },
  'alt.editTitle':          { en: 'Edit alternative #{n}' },
  'alt.newTitle':           { en: 'New alternative' },
  'alt.field.code':         { en: 'Numeric code *' },
  'alt.field.name':         { en: 'Name *' },
  'alt.field.desc':         { en: 'Description' },
  'alt.field.isBase':       { en: 'This is the BASE alternative of the project' },
  'alt.create':             { en: 'Create' },

  // ══════ ACTIONS TREE ═══════════════════════════════════════════════
  'actions.h2':             { en: '🛠️ Actions of “{alt}”' },
  'actions.detailTitle':    { en: '✏️ Selected action' },
  'actions.detailHint':     { en: 'Select a node in the tree, or click “Add root” to begin.' },
  'actions.addChild':       { en: 'Add child' },
  'actions.templateBtn':    { en: '📋 Project-type template…' },
  'actions.gotoFactors':    { en: 'Go to Factors »' },
  'factors.gotoCarac':      { en: 'Go to Characterisation »' },
  'actions.empty':          { en: 'No actions defined yet. Click “Add root” to start.' },
  'actions.field.code':     { en: 'Code' },
  'actions.field.name':     { en: 'Name *' },
  'actions.field.desc':     { en: 'Description' },
  'actions.editTitle':      { en: 'Edit action {code}' },
  'actions.newTitle':       { en: 'New action' },

  // ══════ FACTORS TREE ═══════════════════════════════════════════════
  'factors.h2':             { en: '🌳 Environmental factors' },
  'factors.detailTitle':    { en: '✏️ Selected factor' },
  'factors.detailHint':     { en: 'Select a factor in the tree to edit it.' },
  'factors.weightField':    { en: 'UIP weight (Units of Importance)' },
  'factors.weightOnlyLeaf': { en: 'UIP weight (leaves only)' },
  'factors.overlapField':   { en: 'Overlap type' },
  'factors.overlapPctField':{ en: 'Overlap percentage (%)' },
  'factors.sumUip':         { en: 'UIP sum of leaves: {n}' },
  'factors.editTitle':      { en: 'Edit factor {code}' },
  'factors.newTitle':       { en: 'New factor' },
  'factors.fullMeta':       { en: 'UIP {n}' },

  // ══════ CARACTERIZATION ════════════════════════════════════════════
  'carac.title':            { en: '🎯 Identification and characterisation' },
  'carac.model':            { en: 'IMPRO3 model: Magnitude (qualitative or quantitative) × Incidence = Importance.' },
  'carac.emptyInventory':   { en: 'At least one action and one factor are required.' },
  'carac.actions':          { en: 'Actions' },
  'carac.factors':          { en: 'Environmental factors' },
  'carac.identified':       { en: 'Identified effects' },
  'carac.selectAct':        { en: 'Select an action and a factor.' },
  'carac.alreadyId':        { en: 'Already identified.' },
  'carac.loadToEdit':       { en: 'Load to edit' },
  'carac.identify':         { en: '➕ Identify effect' },
  'carac.effectHdr':        { en: 'Effect: {a} “{an}” ✕ {f} “{fn}”' },
  'carac.class':            { en: 'Effect class' },
  'carac.valuation':        { en: 'Valuation type' },
  'carac.sign':             { en: 'Impact sign' },
  'carac.signAuto':         { en: '— automatic (from magnitude) —' },
  'carac.description':      { en: 'Effect description' },
  'carac.magnitude.quant':  { en: 'Magnitude — quantitative valuation' },
  'carac.magnitude.qual':   { en: 'Magnitude — qualitative valuation' },
  'carac.magnitude.judg':   { en: 'Valuation by simple judgment' },
  'carac.indicator':        { en: 'Impact indicator' },
  'carac.searchAll':        { en: '🔍 Search all indicators…' },
  'carac.valueSin':         { en: 'Value WITHOUT project' },
  'carac.valueCon':         { en: 'Value WITH project' },
  'carac.calSin':           { en: 'Environmental quality WITHOUT' },
  'carac.calCon':           { en: 'Environmental quality WITH' },
  'carac.magnitude':        { en: 'Magnitude' },
  'carac.incidence':        { en: 'Incidence factor' },
  'carac.importance':       { en: 'Impact importance' },
  'carac.incAttrs':         { en: 'Incidence attributes' },
  'carac.class.importante':    { en: 'Important' },
  'carac.class.significativo': { en: 'Significant' },
  'carac.class.despreciable':  { en: 'Negligible' },
  'carac.val.cualitativa':     { en: 'Qualitative' },
  'carac.val.cuantitativa':    { en: 'Quantitative' },
  'carac.val.enjuiciamiento':  { en: 'Simple judgment' },

  // ══════ INCIDENCE ATTRIBUTES (labels) ══════════════════════════════
  'attr.momento':           { en: 'Moment' },
  'attr.momento.largo':     { en: 'Long term' },
  'attr.momento.medio':     { en: 'Medium term' },
  'attr.momento.corto':     { en: 'Short term / immediate' },
  'attr.inmediatez':        { en: 'Immediacy' },
  'attr.inmediatez.indir':  { en: 'Indirect' },
  'attr.inmediatez.dir':    { en: 'Direct' },
  'attr.persistencia':      { en: 'Persistence' },
  'attr.persistencia.temp': { en: 'Temporary' },
  'attr.persistencia.perm': { en: 'Permanent' },
  'attr.reversibilidad':    { en: 'Reversibility' },
  'attr.reversibilidad.r':  { en: 'Reversible' },
  'attr.reversibilidad.i':  { en: 'Irreversible' },
  'attr.recuperabilidad':   { en: 'Recoverability' },
  'attr.recuperabilidad.r': { en: 'Recoverable' },
  'attr.recuperabilidad.i': { en: 'Unrecoverable' },
  'attr.acumulacion':       { en: 'Accumulation' },
  'attr.acumulacion.simp':  { en: 'Simple' },
  'attr.acumulacion.acum':  { en: 'Cumulative' },
  'attr.sinergia':          { en: 'Synergy' },
  'attr.sinergia.no':       { en: 'Non-synergistic' },
  'attr.sinergia.si':       { en: 'Synergistic' },
  'attr.periodicidad':      { en: 'Periodicity' },
  'attr.periodicidad.irr':  { en: 'Irregular' },
  'attr.periodicidad.per':  { en: 'Periodic' },
  'attr.periodicidad.cont': { en: 'Continuous' },

  'sign.positive':          { en: 'Positive' },
  'sign.negative':          { en: 'Negative' },
  'sign.indeterminate':     { en: 'Indeterminate' },

  // ══════ QUALITY SCALE ══════════════════════════════════════════════
  'cal.1':                  { en: 'Very low' },
  'cal.2':                  { en: 'Low' },
  'cal.3':                  { en: 'Medium' },
  'cal.4':                  { en: 'High' },
  'cal.5':                  { en: 'Very high' },

  // ══════ JUDGMENT CATEGORIES ════════════════════════════════════════
  'cat.positivo':           { en: 'Positive' },
  'cat.compatible':         { en: 'Compatible' },
  'cat.moderado':           { en: 'Moderate' },
  'cat.severo':             { en: 'Severe' },
  'cat.critico':            { en: 'Critical' },

  // ══════ MATRIX VIEW ════════════════════════════════════════════════
  'matrix.title':           { en: '🔲 Impact matrix' },
  'matrix.summary':         { en: 'Actions: {na} · Factors: {nf} · Identified effects: {ne}' },
  'matrix.summaryMore':     { en: '({v} valuated · {p} positive · {n} negative)' },
  'matrix.hint':            { en: 'Each cell is an action × factor crossing. Click a cell to identify or edit its effect; click an empty cell to add one.' },
  'matrix.header':          { en: 'Factor \\ Action' },

  // ══════ INDICATORS CATALOGUE ═══════════════════════════════════════
  'indic.title':            { en: '📊 Indicator catalogue and transformation functions' },
  'indic.totalHdr':         { en: 'Total: {n} indicators · ' },
  'indic.custom':           { en: 'Custom indicators are saved within the current file.' },
  'indic.newBtn':           { en: '➕ New indicator' },
  'indic.col.origin':       { en: 'Source' },
  'indic.col.code':         { en: 'Code' },
  'indic.col.name':         { en: 'Name' },
  'indic.col.factor':       { en: 'Factor' },
  'indic.col.unit':         { en: 'Unit' },
  'indic.col.range':        { en: 'Range' },
  'indic.col.func':         { en: 'Function' },
  'indic.col.actions':      { en: 'Actions' },
  'indic.filter.source':    { en: 'Source' },
  'indic.filter.all':       { en: 'All' },
  'indic.filter.factor':    { en: 'Factor' },
  'indic.filter.anyFactor': { en: 'any factor' },
  'indic.filter.search':    { en: 'Search' },
  'indic.filter.header':    { en: 'Filters' },
  'indic.search':           { en: 'Search by keyword (code, name, factor, unit)…' },
  'indic.edit':             { en: 'Edit' },
  'indic.duplicate':        { en: 'Duplicate' },
  'indic.delete':           { en: 'Delete' },
  'indic.showMore':         { en: 'Show more ({n} more)' },

  // ══════ INDICATOR EDITOR ═══════════════════════════════════════════
  'ied.hdrNew':             { en: '✏️ New indicator' },
  'ied.hdrDup':             { en: '📋 Duplicate indicator' },
  'ied.hdrEdit':            { en: '✏️ Edit indicator' },
  'ied.backCatalog':        { en: '« Back to catalogue' },
  'ied.data':               { en: 'Indicator data' },
  'ied.field.code':         { en: 'Code *' },
  'ied.field.name':         { en: 'Name *' },
  'ied.field.factor':       { en: 'Factor code *' },
  'ied.field.factorName':   { en: 'Factor name' },
  'ied.field.unit':         { en: 'Unit' },
  'ied.field.min':          { en: 'Min' },
  'ied.field.max':          { en: 'Max' },
  'ied.field.interp':       { en: 'Interpolation type' },
  'ied.field.desc':         { en: 'Description' },
  'ied.interp.linear':      { en: 'Linear (segments)' },
  'ied.interp.curve':       { en: 'Curve (cubic spline)' },
  'ied.ftTitle':             { en: 'Transformation function' },
  'ied.ftAxes':              { en: 'X axis = indicator value · Y axis = environmental quality (0-1)' },
  'ied.testValue':           { en: '🎯 Test value' },
  'ied.presets':             { en: 'Presets:' },
  'ied.preset.incr':         { en: '↗ Increasing' },
  'ied.preset.decr':         { en: '↘ Decreasing' },
  'ied.preset.sigm':         { en: '∫ Sigmoid' },
  'ied.preset.bell':         { en: '⌒ Bell-shaped' },
  'ied.pointsTitle':         { en: 'Function points' },
  'ied.addPoint':            { en: '+ Add point' },
  'ied.sortX':               { en: 'Sort by X' },
  'ied.pointsHint':          { en: 'X = indicator value in its unit. Y = dimensionless environmental quality in [0, 1]. The graph and formula refresh as you edit.' },
  'ied.formulaTitle':        { en: 'ƒ Mathematical formula of the curve' },
  'ied.openFirst':           { en: 'Open a file first.' },
  'ied.gotoFile':            { en: '« Go to File' },
  'ied.noCode':              { en: 'No code' },
  'ied.codeLabel':           { en: 'Code: {code}' },
  'ied.col.x':               { en: 'X (value)' },
  'ied.col.y':               { en: 'Y (quality)' },
  'ied.axis.quality':        { en: 'Environmental quality (0–1)' },
  'ied.axis.valueUnit':      { en: 'Indicator value ({unit})' },
  'ied.axis.value':          { en: 'Indicator value' },
  'ied.formulaEmpty':        { en: '(define at least 2 points)' },
  'ied.formulaHelpCurve':    { en: 'Piecewise natural cubic spline. Local form: <code>y(x) = a + b·(x−xᵢ) + c·(x−xᵢ)² + d·(x−xᵢ)³</code>, with natural boundary conditions y″(x₀) = y″(xₙ) = 0.' },
  'ied.formulaHelpLinear':   { en: 'Piecewise linear interpolation: each segment is a straight line <code>y = m·x + b</code> between two consecutive points.' },
  'ied.test.calc':           { en: '{v}{unit} → quality' },
  'ied.toast.minPoints':     { en: 'At least 2 points are required.' },
  'ied.toast.codeReq':       { en: 'Code is required.' },
  'ied.toast.nameReq':       { en: 'Name is required.' },
  'ied.toast.factorReq':     { en: 'Factor code is required.' },
  'ied.toast.minLtMax':      { en: 'Min must be less than Max.' },
  'ied.toast.saved':         { en: 'Indicator “{code}” saved.' },
  'ied.toast.saveErr':       { en: 'Could not save: {msg}' },
  'ied.toast.deleted':       { en: 'Indicator deleted.' },
  'ied.toast.delErr':        { en: 'Could not delete: {msg}' },
  'ied.confirmDel':          { en: 'Delete indicator “{code}”?' },
  'ied.tip.delPoint':        { en: 'Remove point' },

  // ══════ JUDGMENT ═══════════════════════════════════════════════════
  'judg.title':              { en: '⚖️ Impact judgment' },
  'judg.col.effect':         { en: 'Effect' },
  'judg.col.magnitude':      { en: 'Magnitude' },
  'judg.col.incidence':      { en: 'Incidence' },
  'judg.col.importance':     { en: 'Importance' },
  'judg.col.suggested':      { en: 'Suggested' },
  'judg.col.assigned':       { en: 'Assigned' },
  'judg.col.measures':       { en: 'Measures' },
  'judg.editMeasures':       { en: '✎ Edit measures' },

  // ══════ HEALTH ═════════════════════════════════════════════════════
  'health.title':            { en: '✅ Study health' },
  'health.errors':           { en: 'Errors' },
  'health.warnings':         { en: 'Warnings' },
  'health.hints':            { en: 'Hints' },

  // ══════ CHANGELOG ══════════════════════════════════════════════════
  'changelog.title':         { en: '📜 Version history' },
  'changelog.currentHdr':    { en: 'Current version: {v}. Entries listed from most recent to oldest.' },
  'changelog.upcoming':      { en: 'Planned for upcoming versions' },
  'changelog.upcomingHint':  { en: 'Features on our roadmap. If any is particularly relevant to your work, please get in touch so we can prioritise it.' },
  'changelog.current':       { en: 'CURRENT' },

  // ══════ INCOMPATIBILITIES ══════════════════════════════════════════
  'incomp.title':            { en: '⚠ Incompatibilities' },

  // ══════ DEFAULTS ═══════════════════════════════════════════════════
  'def.title':               { en: '⚙ Default settings' },
  'def.formulaLabel':        { en: 'Incidence formula' },
  'def.correction':          { en: 'Magnitude correction (%)' },
  'def.thresholds':          { en: 'Judgment thresholds (|importance|)' },
  'def.aggregation':         { en: 'Aggregation' },
  'def.overlap':             { en: 'Overlaps' },
  'def.sensitivity':         { en: 'Sensitivity analysis' },
  'def.confidence':          { en: 'Confidence analysis' },
  'def.reportHeader':        { en: 'Report header' },
  'def.reportFooter':        { en: 'Report footer' },
};

export const lang = 'en';

const _missing = new Set();
function warnMissing(key) {
  if (_missing.has(key)) return;
  _missing.add(key);
  console.warn('[i18n] Missing EN translation for key:', key);
}

/**
 * Translate a key, with optional {param} interpolation.
 *   t('home.welcome')            → "Welcome to Impro"
 *   t('file.loadedToast', {name: 'foo'})  → 'File "foo" opened.'
 */
export function t(key, params) {
  const entry = DICT[key];
  let str;
  if (entry && entry.en) {
    str = entry.en;
  } else {
    warnMissing(key);
    str = key;
  }
  if (params) {
    str = str.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : '{' + k + '}'));
  }
  return str;
}

/** Apply translations to any element with `data-i18n="key"` or `data-i18n-html="key"` in the DOM subtree. */
export function applyToDOM(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(node => {
    const key = node.getAttribute('data-i18n');
    node.textContent = t(key);
  });
  root.querySelectorAll('[data-i18n-html]').forEach(node => {
    const key = node.getAttribute('data-i18n-html');
    node.innerHTML = t(key);
  });
  root.querySelectorAll('[data-i18n-title]').forEach(node => {
    const key = node.getAttribute('data-i18n-title');
    node.title = t(key);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
    const key = node.getAttribute('data-i18n-placeholder');
    node.placeholder = t(key);
  });
}

/** Helper: document HTML language attribute. */
export function setDocumentLang() {
  try { document.documentElement.lang = lang; } catch (_) {}
}

/** Debug helper — list keys not yet translated to the current lang. */
export function listMissingKeys() { return Array.from(_missing).sort(); }
