// views/manual-en.js — Full user manual (English)

import { el } from '../ui.js';

export async function renderManualEN(root) {
  const c = el('div', { class: 'panel', style: 'max-width:1050px;margin:0 auto' });

  // Header
  c.append(el('h1', { style: 'border-bottom:3px solid var(--impro-turquesa);padding-bottom:10px;color:var(--melissa-gris-2)' }, '📖 Impro — User Manual'));
  c.append(el('p', { class: 'small muted' },
    'Impro is a browser-based application for preparing Environmental Impact Studies (EIS). It implements the systematic methodology developed by Domingo Gómez Orea and consolidated in Gómez Orea & Gómez Villarino (2013). The tool runs entirely client-side: no backend, no account, and no data leaves the device.'));
  c.append(el('p', { class: 'small muted' }, 'Press F1 on any screen for contextual quick help. This manual complements that help with full explanations.'));

  // ═══ Table of contents ═══
  const indice = el('div', { class: 'panel', style: 'background:var(--melissa-gris-soft);padding:14px' });
  indice.append(el('h3', { style: 'margin:0 0 10px' }, 'Contents'));
  const idxList = el('ol', { style: 'columns:2;column-gap:30px;margin:0;padding-left:20px;line-height:1.8' });
  const SECCIONES = [
    ['intro', '1. Introduction'],
    ['flujo', '2. Recommended workflow'],
    ['ficheros', '3. File management'],
    ['proyectos', '4. Projects'],
    ['alternativas', '5. Alternatives'],
    ['acciones', '6. Action tree'],
    ['factores', '7. Environmental factor tree'],
    ['caracterizacion', '8. Identification and characterisation of effects'],
    ['indicadores', '9. Indicator catalogue'],
    ['juicio', '10. Judgment and mitigation measures'],
    ['matriz', '11. Impact matrix'],
    ['incompatibilidades', '12. Incompatibilities'],
    ['temporal', '13. Temporal analysis'],
    ['incertidumbre', '14. Uncertainty analysis'],
    ['salud', '15. Study health'],
    ['informes', '16. Report generation'],
    ['adjuntos', '17. Attached documents'],
    ['defaults', '18. Default values'],
    ['atajos', '19. Keyboard shortcuts'],
    ['glosario', '20. Glossary'],
    ['referencias', '21. Methodological references'],
  ];
  for (const [id, label] of SECCIONES) {
    const li = el('li', {}, el('a', { href: '#sec-' + id, style: 'color:var(--melissa-gris-2);text-decoration:none',
      onclick: (e) => { e.preventDefault(); document.getElementById('sec-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}, label));
    idxList.append(li);
  }
  indice.append(idxList);
  c.append(indice);

  // Section helpers
  const sec = (id, title, ...content) => {
    const s = el('section', { id: 'sec-' + id, style: 'margin-top:30px' });
    s.append(el('h2', { style: 'color:var(--impro-turquesa);border-bottom:1px solid var(--border);padding-bottom:6px' }, title));
    for (const item of content) s.append(item);
    c.append(s);
  };
  const p = (text, extra = {}) => el('p', Object.assign({ style: 'line-height:1.6' }, extra), text);
  const h3 = (text) => el('h3', { style: 'color:var(--melissa-gris-2);margin-top:16px' }, text);
  const ul = (...items) => {
    const u = el('ul', { style: 'line-height:1.6' });
    for (const item of items) u.append(typeof item === 'string' ? el('li', {}, item) : el('li', {}, item));
    return u;
  };
  const tag = (text, color = 'var(--impro-turquesa-soft)') => el('code', { style: `background:${color};padding:1px 6px;border-radius:3px;font-family:var(--mono);font-size:12px;color:var(--melissa-gris-2)` }, text);

  // ═══ 1. INTRODUCTION ═══
  sec('intro', '1. Introduction',
    p('Impro is a browser-based application for preparing Environmental Impact Studies (EIS). It implements the systematic methodology developed by Domingo Gómez Orea and consolidated in Gómez Orea & Gómez Villarino (2013).'),
    p('The application runs entirely in the browser: no internet connection is required, no account is needed, and no data is transmitted to third parties. All study data remains on the user\'s device. The build ships with 337 indicators and their transformation functions, action-tree templates for common project types, a mitigation-measure library, and the worked example "Cidade da Cultura de Galicia".'),
    h3('Methodological model'),
    p('The core of the model is expressed as:'),
    el('div', { style: 'text-align:center;font-size:20px;font-weight:600;color:var(--impro-turquesa);padding:16px;background:var(--panel-2);border-radius:6px;margin:10px 0' },
      'Importance = Magnitude × Incidence'),
    p('Magnitude is the change in environmental quality of the factor affected by the action. Incidence is a corrective factor (±15% by default) derived from the qualitative attributes that characterise the effect.'),
  );

  // ═══ 2. WORKFLOW ═══
  sec('flujo', '2. Recommended workflow',
    p('The canonical workflow for preparing an EIS with Impro comprises eight steps:'),
    el('ol', { style: 'line-height:1.8' },
      el('li', {}, el('strong', {}, '📁 Open a working file. '), 'Create a new file, import from JSON, or load the CCUL example.'),
      el('li', {}, el('strong', {}, '📋 Define the project. '), 'Code, title, developer, author, location, service life, and notes.'),
      el('li', {}, el('strong', {}, '🔀 Create alternatives. '), 'At least one baseline alternative is required. Variants can be added and effects copied between them.'),
      el('li', {}, el('strong', {}, '🛠️ Build the action tree. '), 'Load a template by project type (road, wind farm, urbanisation, industrial) or build the tree manually.'),
      el('li', {}, el('strong', {}, '🌳 Build the environmental factor tree. '), 'Load the generic tree, assign UIP weights, and set the overlap rule for each factor.'),
      el('li', {}, el('strong', {}, '🎯 Identify and characterise effects. '), 'For each action × factor cross, choose the valuation type and enter the data.'),
      el('li', {}, el('strong', {}, '⚖️ Issue the judgment and define mitigation measures. '), 'Accept the automatic suggestion or assign it manually; add measures from the library or write custom ones.'),
      el('li', {}, el('strong', {}, '📄 Generate the report. '), 'Full, executive, or per-alternative format. Print / save as PDF, or export to Word.'),
    ),
    p('At any point you may consult ', el('strong', {}, '✅ Study health'), ' to detect gaps and inconsistencies, and review the ', el('strong', {}, '🔲 Impact matrix'), ' for a global overview.'),
  );

  // ═══ 3. FILES ═══
  sec('ficheros', '3. File management',
    p('Each "file" is the working container, analogous to the legacy .IM3 format. A file may hold one or several projects together with all their data (alternatives, actions, factors, effects, custom indicators, incompatibilities, and attachments).'),
    h3('Available operations'),
    ul(
      el('span', {}, tag('New file'), ' — create an empty local file.'),
      el('span', {}, tag('Import from JSON'), ' — import a previously exported file.'),
      el('span', {}, tag('🏛️ Load example'), ' — load the Cidade da Cultura de Galicia example, with 16 valued effects across 2 alternatives.'),
      el('span', {}, tag('Export JSON'), ' — save the full file as portable JSON.'),
      el('span', {}, tag('Delete'), ' — permanently remove the file from the device.'),
      el('span', {}, tag('⚠️ Reset everything'), ' — clear ALL local Impro data (use only as a last resort).'),
    ),
  );

  // ═══ 4. PROJECTS ═══
  sec('proyectos', '4. Projects',
    p('A file may host several projects. Every project has a complete identification sheet:'),
    ul(
      'Code (mandatory, unique within the file)',
      'Title / descriptive name',
      'Developer and author',
      'Date and estimated service life (years)',
      'Administrative location (municipality, province, region/country)',
      'Remarks',
      el('strong', {}, '📝 Internal notes from the drafting team (memorandum)'),
      el('strong', {}, '📎 Attached documents'),
    ),
    p('Notes appear as a dedicated section in the HTML report. Attachments (PDF, images, DWG, etc.) are embedded in the file and travel with it on export.'),
  );

  // ═══ 5. ALTERNATIVES ═══
  sec('alternativas', '5. Alternatives',
    p('A project may consider several alternatives — variants in alignment, location, scale, or technology. One alternative is flagged as ', el('strong', {}, 'BASE'), ' and serves as the reference.'),
    h3('Copying effects between alternatives'),
    p('Button ', tag('📋 Copy effects between alternatives'), '. Useful when the impact structure is largely shared: copy from the base to a variant and then adjust only the differences. Action × factor crosses already present in the destination are preserved.'),
    p(el('strong', {}, 'Automatic comparison: '), 'when the report is generated and more than one alternative exists, a cross-table displays weighted importance by alternative and highlights the environmental recommendation (the alternative with the lowest total absolute impact).'),
  );

  // ═══ 6. ACTIONS ═══
  sec('acciones', '6. Action tree',
    p('The action tree is the hierarchical decomposition of the project into impact-generating activities. Only ', el('strong', {}, 'leaf actions'), ' can give rise to identifiable effects; intermediate branches are grouping nodes.'),
    h3('Loading templates'),
    ul(
      el('span', {}, tag('Load generic actions'), ' adds a minimal tree with the four canonical phases (planning, construction, operation, abandonment).'),
      el('span', {}, tag('📋 Template by project type'), ' lets you choose among four specialised templates:'),
    ),
    el('ul', { style: 'line-height:1.6;margin-left:20px' },
      el('li', {}, el('strong', {}, 'Linear infrastructure'), ' (road, railway) — 30 actions'),
      el('li', {}, el('strong', {}, 'Onshore wind farm'), ' — 24 actions'),
      el('li', {}, el('strong', {}, 'Residential urbanisation'), ' — 27 actions'),
      el('li', {}, el('strong', {}, 'Industrial / wastewater-treatment plant'), ' — 31 actions'),
    ),
    p('Templates merge with the existing tree: only nodes whose codes are not already present are added. Any node can be modified, added, or deleted manually.'),
  );

  // ═══ 7. FACTORS ═══
  sec('factores', '7. Environmental factor tree',
    p('The factor tree decomposes the receiving environment into elements liable to be affected. The classic structure uses four subsystems: inert physical environment, biotic environment, perceptual environment, and socio-economic environment.'),
    h3('UIP weights (Units of Importance)'),
    p('Every leaf factor carries a UIP weight that reflects its relative contribution to the overall environmental quality of the setting. The weights across all leaf factors must sum to 1000.'),
    h3('Overlap rule (per factor)'),
    p('Determines how multiple effects impinging on the same factor are aggregated:'),
    ul(
      el('span', {}, tag('Simple sum'), ' — no overlap; algebraic sum.'),
      el('span', {}, tag('Maximum'), ' — the largest effect absorbs the rest. Appropriate when effects are redundant.'),
      el('span', {}, tag('Mean'), ' — arithmetic mean of all effects.'),
      el('span', {}, tag('Mean of important'), ' — mean restricted to effects that exceed the "important" threshold.'),
      el('span', {}, tag('Percentage'), ' — partial overlap: largest + remainder × (1 − pct/100).'),
    ),
  );

  // ═══ 8. CHARACTERISATION ═══
  sec('caracterizacion', '8. Identification and characterisation of effects',
    p('This is the core screen of the application. Each effect is identified as the cross of a ', el('strong', {}, 'leaf action'), ' with a ', el('strong', {}, 'leaf factor'), ', and is then characterised through the following elements:'),
    h3('Effect class'),
    ul(
      el('span', {}, tag('Important'), ' — principal effects requiring detailed analysis.'),
      el('span', {}, tag('Significant'), ' — intermediate relevance.'),
      el('span', {}, tag('Negligible'), ' — minor impacts.'),
    ),
    h3('Valuation type'),
    ul(
      el('span', {}, tag('📐 Quantitative'), ' — the change is measured through a numerical indicator (concentration, hectares, etc.) and a transformation function converts the measured value into environmental quality on the [0, 1] scale.'),
      el('span', {}, tag('📊 Qualitative'), ' — the evaluator estimates environmental quality WITHOUT and WITH the project directly, on a 1–5 scale.'),
      el('span', {}, tag('✎ Simple judgment'), ' — no numerical valuation; the effect is described and judged narratively.'),
    ),
    h3('Sign of the impact'),
    p('An explicit selector offers four options:'),
    ul(
      el('span', {}, tag('— automatic (from magnitude) —'), ' — the sign is inferred from Quality(with) − Quality(without).'),
      el('span', {}, tag('➖ Negative'), ' — forces a negative sign (inverts if needed).'),
      el('span', {}, tag('➕ Positive'), ' — forces a positive sign.'),
      el('span', {}, tag('⚪ Indeterminate'), ' — importance = 0; no judgment is suggested.'),
    ),
    h3('The eleven characterisation attributes'),
    p('Defined in line with EIA regulatory practice, these attributes feed the incidence formula — a corrective factor that multiplies magnitude to yield the importance of the impact:'),
    ul(
      el('span', {}, tag('Sign'), ' — ', el('em', {}, 'positive'), ' (beneficial), ', el('em', {}, 'negative'), ' (detrimental), or ', el('em', {}, 'indeterminate'), '. Reflects how the technical-scientific community regards the effect.'),
      el('span', {}, tag('Immediacy'), ' — ', el('em', {}, 'direct'), ' (immediate repercussion on the factor) or ', el('em', {}, 'indirect / secondary'), ' (derived from a primary effect).'),
      el('span', {}, tag('Accumulation'), ' — ', el('em', {}, 'simple'), ' (no secondary effects induced) or ', el('em', {}, 'cumulative'), ' (severity grows progressively as the action is prolonged).'),
      el('span', {}, tag('Synergy'), ' — ', el('em', {}, 'non-synergistic'), ' or ', el('em', {}, 'synergistic'), ' (co-occurrence of several effects produces an alteration greater than their sum).'),
      el('span', {}, tag('Timing'), ' — ', el('em', {}, 'short term'), ' (manifests within an annual cycle), ', el('em', {}, 'medium term'), ' (within five years), or ', el('em', {}, 'long term'), ' (beyond).'),
      el('span', {}, tag('Persistence'), ' — ', el('em', {}, 'temporary'), ' (sustained only during a limited period) or ', el('em', {}, 'permanent'), ' (indefinite alteration).'),
      el('span', {}, tag('Reversibility'), ' — ', el('em', {}, 'reversible'), ' (assimilable by natural processes) or ', el('em', {}, 'irreversible'), '.'),
      el('span', {}, tag('Recoverability'), ' — ', el('em', {}, 'recoverable'), ' (can be eliminated or compensated by natural or human action) or ', el('em', {}, 'unrecoverable'), '.'),
      el('span', {}, tag('Periodicity'), ' — ', el('em', {}, 'periodic'), ' (cyclic or recurrent) or ', el('em', {}, 'irregular'), ' (unpredictable; assessed in probabilistic terms).'),
      el('span', {}, tag('Continuity'), ' — ', el('em', {}, 'continuous'), ' (constant alteration over time) or ', el('em', {}, 'discontinuous'), ' (intermittent).'),
    ),
    h3('Computing the incidence'),
    p('The default formula (configurable under Default values) combines the attributes as follows:'),
    el('div', { style: 'text-align:center;font-family:var(--mono);background:var(--panel-2);padding:10px;border-radius:6px;font-size:13px;margin:8px 0' },
      'Timing + Immediacy + Accumulation + 2·Persistence + 2·Reversibility + 2·Recoverability + Synergy'),
    p('The result is normalised to the range [1 − p/100 … 1 + p/100], with p = 15% by default. Incidence therefore ranges between 0.85 and 1.15.'),
    p('Importance = Magnitude × Incidence × 100, expressed on a −100 to +100 scale.'),
    h3('Temporal analysis per effect'),
    p('Specifies when and how the effect manifests: project phase, start month, end month, and evolution pattern (constant, increasing, decreasing, peak, periodic). The report renders a Gantt chart whose bars are coloured by sign.'),
  );

  // ═══ 9. INDICATORS ═══
  sec('indicadores', '9. Indicator catalogue',
    p('Impro ships with ', el('strong', {}, '337 indicators'), ' classified by environmental factor:'),
    ul(
      el('span', {}, tag('📦 IMPRO3', '#f3e5c1'), ' — 308 indicators carried over from IMPRO3-EIA (2002), extracted from the original IND.IMP database. They include classic indices such as air quality (ICAIRE, ORAQI), diurnal and nocturnal noise levels by zone, water quality (ICG, BOD5), biological diversity, erosion, and employment.'),
      el('span', {}, tag('🔹 built-in', '#e5f0f8'), ' — 14 generic indicators (PM10, SO2, Leq, USLE, Shannon, etc.) and 15 indicators specific to the CCUL example.'),
      el('span', {}, tag('✨ CUSTOM', '#fbe5db'), ' — indicators you create or duplicate in your own file.'),
    ),
    h3('Global search'),
    p('On the Characterisation screen (Quantitative mode), the ', tag('🔍 Search in all indicators'), ' button opens a modal with:'),
    ul(
      'Real-time keyword search (AND matching across name, code, unit, factor, and description).',
      'Smart ordering: indicators attached to the selected factor appear first and are highlighted.',
      'A visible limit of 200 results, with the total match count displayed.',
      el('span', {}, tag('Use'), ' applies the indicator directly.'),
      el('span', {}, tag('✎ Edit and use'), ' opens the editor so you can adjust name, range, points, and interpolation type, creating a CUSTOM copy without modifying the original.'),
    ),
    h3('Indicator editor (full page)'),
    p('Reachable from the ', tag('3. Valuation → ✏️ Create / edit indicator'), ' menu, or from the ', tag('Edit'), ' / ', tag('Duplicate'), ' buttons in the catalogue. The editor is a dedicated page (not a modal), laid out in two columns with a lower formula panel.'),
    h3('Indicator data (left column)'),
    ul(
      'Code (unique, uppercase), name, unit, and the code and name of the associated factor.',
      el('span', {}, 'Value range: ', tag('Min'), ' and ', tag('Max'), ' define the indicator\'s domain.'),
      el('span', {}, 'Interpolation type: ', tag('Linear'), ' (straight segments between points) or ', tag('Curve (cubic spline)'), ' (smooth, with continuous derivatives).'),
      'Free-text description.',
    ),
    h3('Interactive chart (right column)'),
    p('The curve redraws instantly whenever any parameter changes. It supports direct mouse manipulation:'),
    ul(
      el('span', {}, tag('Drag'), ' the red circles on the curve to move points. The point table and the mathematical formula update in real time.'),
      el('span', {}, tag('Double-click'), ' on an empty area adds a new point (it snaps to the curve if close enough).'),
      el('span', {}, tag('Alt + click'), ' or right-click on a circle removes it (a minimum of two points is enforced).'),
      'Endpoints move only in Y; intermediate points cannot cross one another.',
    ),
    h3('Test value'),
    p('A slider and numeric input let you simulate any input and see where it falls on the curve, marked by a draggable grey cross. The resulting quality is displayed in a large readout.'),
    h3('Quick templates'),
    p('One-click buttons preload typical curves: ', tag('↗ Increasing'), ', ', tag('↘ Decreasing'), ', ', tag('∫ Sigmoid'), ', and ', tag('⌒ Bell'), '.'),
    h3('Mathematical formula (bottom panel)'),
    p('Beneath the point table, the explicit equations defining the curve are shown segment by segment, with coefficients computed live:'),
    ul(
      el('span', {}, 'Linear: the line equation ', tag('y = m·x + b'), ' per segment.'),
      el('span', {}, 'Curve: the local cubic polynomial ', tag('y(x) = a + b·(x−xᵢ) + c·(x−xᵢ)² + d·(x−xᵢ)³'), ', with natural boundary conditions (zero second derivative at the endpoints).'),
    ),
  );

  // ═══ 10. JUDGMENT ═══
  sec('juicio', '10. Judgment and mitigation measures',
    h3('The five judgment categories (as established in EIA legislation)'),
    ul(
      el('span', {}, tag('Positive', '#d1fae5'), ' — Environmentally beneficial impact. Always treated as compatible.'),
      el('span', {}, tag('Compatible', '#ecfccb'), ' — Recovery is immediate once the activity ceases, with no protective or mitigation measures required.'),
      el('span', {}, tag('Moderate', '#fef3c7'), ' — Recovery does not require intensive protective or mitigation measures, although returning to the baseline environmental conditions takes some time.'),
      el('span', {}, tag('Severe', '#fee2e2'), ' — Recovery of the environmental conditions demands the adoption of protective or mitigation measures, and even with those measures the impact persists over an extended period.'),
      el('span', {}, tag('Critical', '#fecaca'), ' — Magnitude exceeds the acceptable threshold. There is a permanent loss of environmental quality, with no possible recovery, even with protective or mitigation measures.'),
    ),
    p('The default numerical thresholds (based on |importance|) are: ', tag('|I| ≤ 25'), ' Compatible, ', tag('25 < |I| ≤ 50'), ' Moderate, ', tag('50 < |I| ≤ 75'), ' Severe, ', tag('|I| > 75'), ' Critical. These thresholds are configurable under Default values. The category is suggested automatically and can always be overridden manually, with a supporting justification.'),
    h3('Structured mitigation measures'),
    p('Each effect can hold multiple measures, each described by the following attributes:'),
    ul(
      el('span', {}, 'Type: ', tag('Preventive'), ' / ', tag('Corrective'), ' / ', tag('Compensatory'), ' / ', tag('Mitigating'), '.'),
      'Operational description.',
      'Environmental objective pursued.',
      'Estimated cost.',
      el('span', {}, 'Expected effectiveness (four levels: Low <30%, Medium 30–60%, High 60–90%, Very high >90%).'),
      'Party responsible for implementation.',
    ),
    h3('Library of standard measures'),
    p('The ', tag('📚 Suggest standard measures'), ' button in the editor provides 35 predefined measures organised into 11 topics (💨 Air, 🔊 Noise, 🟤 Soil, 💧 Water, 🌿 Vegetation, 🦌 Fauna, 🏞️ Landscape, 🗑️ Waste, 🏛️ Heritage, 👥 Social, ⚙️ General), with a topic filter and keyword search.'),
  );

  // ═══ 11. MATRIX ═══
  sec('matriz', '11. Impact matrix',
    p('A pivoted view with factors in rows and actions in columns. Each cell displays the importance of the cross, with colour coding (green for positive, red for negative).'),
    p(el('strong', {}, 'What it is useful for: '), 'spotting gaps (empty cells may signal unidentified effects), highlighting high-impact actions (dense columns), and heavily affected factors (dense rows).'),
    p(el('strong', {}, 'Clicking any cell'), ' jumps to the Characterisation screen with that action × factor pre-selected — including empty cells, which allows new effects to be created in context.'),
  );

  // ═══ 12. INCOMPATIBILITIES ═══
  sec('incompatibilidades', '12. Incompatibilities',
    p('Define pairs of incompatible elements: action⟷action, factor⟷factor, or action⟷factor. The report automatically detects whether the incompatible elements co-occur in any alternative.'),
    h3('Severity levels'),
    ul(
      el('span', {}, tag('🟡 Alert', '#fef3c7'), ' — worth reviewing.'),
      el('span', {}, tag('🟠 Conflict', '#fed7aa'), ' — must be resolved.'),
      el('span', {}, tag('🔴 Critical', '#fee2e2'), ' — blocks the viability of the alternative.'),
    ),
  );

  // ═══ 13. TEMPORAL ═══
  sec('temporal', '13. Temporal analysis',
    p('Each effect can be positioned on a timeline. Selecting a ', el('strong', {}, 'project phase'), ' (planning, construction, operation, abandonment) pre-fills the start and end months with typical values.'),
    h3('Evolution patterns'),
    ul(
      'Constant — fixed intensity throughout the period.',
      'Increasing — grows cumulatively over time.',
      'Decreasing — attenuates over time.',
      'Peak — maximum intensity at the start.',
      'Periodic — seasonal or cyclical.',
    ),
    p('The report renders an ', el('strong', {}, 'SVG Gantt chart'), ' per alternative. Bars are coloured by sign, with opacity proportional to |importance| and the importance value printed on the bar whenever space allows.'),
  );

  // ═══ 14. UNCERTAINTY ═══
  sec('incertidumbre', '14. Uncertainty analysis',
    h3('Sensitivity'),
    p('Conservative scenario: negative impacts are amplified by a configurable percentage (20% by default). This tests the robustness of the judgment under worst-case assumptions.'),
    h3('Confidence'),
    p('Attaches a variation range ± (15% by default) to each importance value. The report then displays each value as "X ± Y".'),
    p('Both analyses are enabled under ', tag('⚙️ Default values → Uncertainty analysis'), '.'),
  );

  // ═══ 15. HEALTH ═══
  sec('salud', '15. Study health',
    p('An automatic consistency check of the EIS. Accessible under ', tag('Reports → Study health'), '.'),
    h3('Levels'),
    ul(
      el('span', {}, tag('🔴 Error'), ' — serious problems that prevent the study from being completed (no alternatives, no leaf factors, and so on).'),
      el('span', {}, tag('🟠 Warning'), ' — conditions to review before closing the study (uncharacterised effects, missing judgment, severe impacts without measures, etc.).'),
      el('span', {}, tag('🔵 Suggestion'), ' — opportunities for improvement (orphan actions, UIP weights that do not sum to 1000, etc.).'),
    ),
    p('Run the check before generating the final report.'),
  );

  // ═══ 16. REPORTS ═══
  sec('informes', '16. Report generation',
    h3('Available formats'),
    ul(
      el('span', {}, tag('📄 Full'), ' — all sections (default). Intended for submission to the competent authority and for archiving.'),
      el('span', {}, tag('📊 Executive summary'), ' — identification sheet, top 5 impacts, summary by category, aggregation, and comparison. Omits configuration, the full effects table, and measure detail. Intended for presentations.'),
      el('span', {}, tag('🔀 Per alternative'), ' — full content with a page break at the start of each alternative.'),
    ),
    h3('Outputs'),
    ul(
      el('span', {}, tag('🖨️ Print / PDF'), ' — opens the browser print dialog; choose "Save as PDF" to generate the document.'),
      el('span', {}, tag('📝 Export to Word'), ' — saves a .doc file with the proper Office MIME type and namespaces; Word opens it while preserving tables, colours, and styles.'),
      el('span', {}, 'Both outputs open a native "Save as" dialog so you can choose the location.'),
    ),
  );

  // ═══ 17. ATTACHMENTS ═══
  sec('adjuntos', '17. Attached documents',
    p('The ', tag('📎 Attached documents'), ' panel on the Projects screen lets you:'),
    ul(
      'Upload multiple files (PDF, images, Word, Excel, DWG, ZIP, shapefiles, etc.). Recommended limit: 10 MB per file.',
      'Preview images and PDFs in a modal.',
      'Download any attachment.',
      'Delete attachments, with confirmation.',
    ),
    p('Attachments are stored base64-embedded within the file and travel with the .impro.json on export.'),
  );

  // ═══ 18. DEFAULTS ═══
  sec('defaults', '18. Default values',
    p('From the ', tag('Project → Default values'), ' menu you can tailor the methodology for each file:'),
    h3('Valuation type by effect class'),
    p('Sets the valuation type proposed automatically when identifying an effect, according to its class (important, significant, negligible).'),
    h3('Incidence formula'),
    p('Each of the eight attributes can be included in or excluded from the formula and given its own weight (defaults: persistence × 2, reversibility × 2, recoverability × 2, others × 1).'),
    h3('Judgment thresholds'),
    p('Configure the |I| limits that separate Compatible, Moderate, Severe, and Critical.'),
    h3('Aggregation options'),
    ul(
      '"All" — sum every effect (default).',
      '"Non-negligible" — exclude negligible effects.',
      '"Only important" — include only important impacts.',
    ),
    h3('Uncertainty analysis'),
    p('Enable or disable sensitivity and confidence analyses and set their parameters.'),
    h3('Report header / footer'),
    p('Custom text that appears in every report generated from the file.'),
  );

  // ═══ 19. SHORTCUTS ═══
  sec('atajos', '19. Keyboard shortcuts',
    el('table', { class: 'grid' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Shortcut'), el('th', {}, 'Action'))),
      el('tbody', {},
        el('tr', {}, el('td', {}, tag('F1')), el('td', {}, 'Open contextual help for the current screen')),
        el('tr', {}, el('td', {}, tag('Esc')), el('td', {}, 'Close active modal')),
        el('tr', {}, el('td', {}, tag('Enter')), el('td', {}, 'Confirm dialog (prompt)')),
      ))
  );

  // ═══ 20. GLOSSARY ═══
  sec('glosario', '20. Glossary',
    el('dl', { style: 'line-height:1.6' },
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'EIA'),
      el('dd', {}, 'Environmental Impact Assessment. The administrative procedure.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'EIS'),
      el('dd', {}, 'Environmental Impact Study. The core technical document supporting the EIA.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Action'),
      el('dd', {}, 'Project activity liable to generate an impact.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Environmental factor'),
      el('dd', {}, 'Element of the receiving environment (air, water, fauna, landscape, etc.) liable to be affected.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Effect'),
      el('dd', {}, 'The cross of an action with a factor that produces a quantifiable alteration.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Magnitude (M)'),
      el('dd', {}, 'Change in environmental quality produced by the action, normalised to [−1, +1].'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Incidence'),
      el('dd', {}, 'Multiplicative corrective factor applied to magnitude, derived from the qualitative attributes (±15% by default).'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Importance (I)'),
      el('dd', {}, 'Magnitude × Incidence × 100. Signed scale from −100 to +100.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'UIP'),
      el('dd', {}, 'Unit of Importance. Weight assigned to each leaf factor for aggregation; the weights across all leaf factors sum to 1000.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Transformation function'),
      el('dd', {}, 'Curve that converts the raw indicator value (μg/m³, dB, ha, etc.) into environmental quality on [0, 1].'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Mitigation measure'),
      el('dd', {}, 'Environmental-integration action: preventive, corrective, compensatory, or mitigating.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Overlap'),
      el('dd', {}, 'Aggregation strategy used when several effects act on the same factor, avoiding double counting.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Sensitivity analysis'),
      el('dd', {}, 'Conservative scenario in which negative impacts are amplified by a configurable percentage.'),
      el('dt', { style: 'font-weight:600;margin-top:8px' }, 'Confidence analysis'),
      el('dd', {}, 'Attaches a ± variation range to each importance value to reflect its uncertainty.'),
    ),
  );

  // ═══ 21. REFERENCES ═══
  sec('referencias', '21. Methodological references',
    p('Recommended works for further reading on the methodology:'),
    el('ul', { style: 'line-height:1.8;font-size:13px' },
      el('li', {}, 'Gómez Orea, D. (1988). ', el('em', {}, 'Evaluación del Impacto Ambiental.'), ' Agrícola Española, Madrid.'),
      el('li', {}, 'Gómez Orea, D. (1999). ', el('em', {}, 'Evaluación de Impacto Ambiental: un instrumento preventivo para la gestión ambiental.'), ' Mundi-Prensa, Madrid.'),
      el('li', {}, 'Gómez Orea, D. & Gómez Villarino, M.T. (2013). ', el('em', {}, 'Evaluación de Impacto Ambiental'), ' (3rd ed.). Mundi-Prensa, Madrid.'),
      el('li', {}, 'Gómez Villarino, A., Gómez Villarino, M.T. & Gómez Orea, D. (2017). ', el('em', {}, 'Consultoría e ingeniería ambiental.'), ' Mundi-Prensa, Madrid.'),
      el('li', {}, 'Conesa Fernández-Vítora, V. (2010). ', el('em', {}, 'Guía metodológica para la evaluación del impacto ambiental'), ' (4th ed.). Mundi-Prensa, Madrid.'),
      el('li', {}, 'Law 21/2013, of 9 December, on environmental assessment. BOE no. 296.'),
      el('li', {}, 'Directive 2011/92/EU of the European Parliament and of the Council, of 13 December 2011.'),
    ),
    el('p', { class: 'small muted', style: 'margin-top:20px;border-top:1px solid var(--border);padding-top:10px' },
      'Impro · Alejandro Gómez Villarino · 2026'),
  );

  root.append(c);
}
