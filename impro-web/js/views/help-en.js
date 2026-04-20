// views/help-en.js — English contextual help content for Impro (academic open-access build).
// Content derived from the original Impro3 manual (Gómez Orea / Pereira Jerez, 2002).

export const HELP_EN = {
  home: {
    title: '🏠 Getting started',
    body: `<h3 style="margin-top:0;color:var(--impro-turquesa)">First time using Impro? Start here</h3>
<p>Impro is an open-access web application for Environmental Impact Assessment, based on the systematic methodology of Domingo Gómez Orea.</p>
<p>There are two ways to begin, both available on the home screen:</p>
<ol>
<li><strong>🏛 Open an example project</strong> (recommended on first use). Loads the full <em>Ciudad de la Cultura de Galicia</em> case study, with two alternatives, 31 actions, 48 factors and 16 effects already assessed. You can walk through the entire workflow without entering any data, inspect the generated reports and see the methodology in action.</li>
<li><strong>📄 Start a study from scratch</strong>. Creates an empty working file and guides you through the process step by step.</li>
</ol>
<h3 style="color:var(--impro-turquesa)">Five-step workflow</h3>
<ol>
<li><strong>Project</strong> — <em>(menu 1. Project → Choose project)</em>. Create a project with its code, title, developer, date and location. This is the first mandatory step; the remaining screens are disabled until a project is active.</li>
<li><strong>Alternatives</strong> — <em>(menu 1. Project → Alternatives)</em>. Define at least one base alternative. You can then add variants (for example, with environmental improvements) for comparison. Mark one as active in order to work on it.</li>
<li><strong>Inventory</strong> — <em>(menu 2. Inventory)</em>. Build the hierarchical tree of project actions (templates are preloaded for common project types) and the tree of environmental factors. Assign UIP weights to the leaf factors so that the total sum approaches 1,000 points.</li>
<li><strong>Assessment</strong> — <em>(menu 3. Assessment)</em>. For each relevant action × factor crossing, identify the effect and characterise it using the eleven qualitative attributes. Choose an assessment type (quantitative with an indicator, qualitative on a 1-5 scale, or simple judgement). Issue the judgement and add mitigation measures.</li>
<li><strong>Results</strong> — <em>(menu 4. Results)</em>. Generate the full report, run "Study health" to detect gaps, and compare alternatives graphically.</li>
</ol>
<h3 style="color:var(--impro-turquesa)">Useful shortcuts</h3>
<ul>
<li><kbd>F1</kbd> — contextual help for the current screen.</li>
<li>The <strong>status bar</strong> at the bottom always shows the active file, project and alternative, along with key counters.</li>
</ul>`
  },

  file: {
    title: '📁 Working file',
    body: `A <strong>file</strong> is the container for a study. It can hold one or more projects together with all their associated data (alternatives, actions, factors, effects, custom indicators, incompatibilities, attachments).
<p>In large studies with several alternatives it is good practice to keep <em>one file per project</em>, which keeps the size manageable and makes backup and transfer between team members easier.</p>
<p><strong>Available operations:</strong></p>
<ul>
<li><strong>New file</strong>: creates an empty working file in local storage.</li>
<li><strong>Import from JSON</strong>: loads a previously exported file.</li>
<li><strong>🏛 Load example</strong>: loads the demonstration project «Ciudad de la Cultura de Galicia» with two alternatives and 16 assessed effects — useful as a teaching case.</li>
<li><strong>Export JSON</strong>: saves the complete file as portable JSON, interchangeable between browsers.</li>
<li><strong>Delete</strong>: removes the file from local storage. This operation is irreversible.</li>
<li><strong>⚠ Reset all</strong>: deletes ALL local data (emergency operation, not intended for normal use).</li>
</ul>`
  },

  project: {
    title: '📋 Projects',
    body: `A project is a specific Environmental Impact Study. A single file can contain several projects.
<p><strong>Project data:</strong></p>
<ul>
<li><strong>Code</strong> (mandatory): uniquely identifies the project within the file. Duplicates are not allowed and the comparison is case-insensitive.</li>
<li><strong>Title</strong> and <strong>developer</strong>: identify the study in all documentation.</li>
<li><strong>Author</strong>, <strong>date</strong> and <strong>operational life</strong>: study metadata.</li>
<li><strong>Location</strong>: municipality, province, region / country.</li>
<li><strong>Observations</strong> and <strong>internal notes</strong> from the drafting team.</li>
</ul>
<p>You <strong>must choose a project</strong> before moving on to the inventory and the assessment: actions, factors and effects all hang from the active project.</p>
<p>Available operations: create, modify, set as active, and delete (deletion cascades to all associated data).</p>`
  },

  defaults: {
    title: '⚙ Default values',
    body: `Configures the methodological model to be applied in this file. Gómez Orea's methodology is not closed: the user adapts its parameters to the needs of the team and to the nature of the project.
<ul>
<li><strong>Assessment type by effect class</strong>: the program pre-classifies effects into three groups — Important, Significant and Negligible — and proposes a default assessment type for each (quantitative for important, qualitative for significant, and simple judgement for negligible). This classification enables phased work: address the most relevant effects first and leave the details of the remainder for later.</li>
<li><strong>Incidence formula</strong>: defines which qualitative attributes of the effect (moment, immediacy, persistence, reversibility, recoverability, synergy, accumulation, periodicity) enter the corrective factor, and with what weight. The default Impro3 formula is Moment + Immediacy + Accumulation + 2·Persistence + 2·Reversibility + 2·Recoverability + Synergy.</li>
<li><strong>Correction amount (±%)</strong>: the incidence factor ranges between <code>1 − p/100</code> and <code>1 + p/100</code>. The default is p = 15, i.e. between 0.85 and 1.15.</li>
<li><strong>Judgement thresholds</strong>: ranges of |importance| that classify impacts as Compatible / Moderate / Severe / Critical. The program provides an automatic suggestion that the user can override.</li>
<li><strong>Aggregation</strong>: defines which impacts are summed to obtain the final result (all / only important / non-negligible).</li>
<li><strong>Overlaps</strong>: when several actions affect the same factor, this setting defines how their impacts are aggregated — maximum, mean, mean of the important ones, percentage of overlap, or no overlap handling. The option can later be adjusted on a per-factor basis.</li>
<li><strong>Sensitivity analysis</strong>: conservative hypothesis that overestimates negative impacts.</li>
<li><strong>Confidence analysis</strong>: ± range per effect to represent data uncertainty.</li>
<li><strong>Report header and footer</strong>: custom text shown on every report produced from this file.</li>
</ul>`
  },

  alternatives: {
    title: '🔀 Project alternatives',
    body: `Each project may have several <strong>alternatives</strong> (route variants, technological options, different sizes, location options, and so on). One of them is designated BASE (the reference).
<p>Working with alternatives makes it possible to:</p>
<ul>
<li>Compare the environmental incidence of several formulations of the same project.</li>
<li>Easily include the <strong>zero option</strong> (the project is not built) for contrast.</li>
<li>Apply the program to modification projects that must take the current situation into account.</li>
<li>Define multiple corrective alternatives and analyse the cost-effectiveness of each.</li>
</ul>
<p><strong>Recommended approach:</strong> start with a single base alternative containing a preliminary identification and characterisation; then define variants, copying as much data as possible from the base. This saves substantial effort.</p>
<p>The <strong>Content</strong> column shows how many actions and effects each alternative contains. If a non-base alternative appears in red as <em>«⚠ empty»</em>, the <strong>🔧 Repair</strong> button clones the tree of actions, effects, characterisations and judgements from the base, remapping identifiers automatically.</p>
<p><strong>Copy effects between alternatives</strong>: a tool for reusing work between variants that have already been populated. It only copies effects whose actions exist in the destination with the same code; pre-existing crossings are never overwritten.</p>`
  },

  actions: {
    title: '🛠 Project actions',
    body: `Hierarchical tree (up to four levels) of project actions that could produce impacts. Only leaf actions — those with no sub-actions — actually generate effects.
<p>The first level is usually reserved for the <strong>project phases</strong>:</p>
<ul>
<li>Planning / Design</li>
<li>Construction</li>
<li>Operation</li>
<li>Abandonment</li>
</ul>
<p>Beneath each phase the specific elements and actions are broken down. For example:</p>
<p><code>Construction → Earthworks → Clearing, Excavation, Compaction…</code></p>
<p>A well-designed tree makes it easier to identify impacts and prevents unnecessary duplication and overlap.</p>
<p><strong>Load generic actions</strong>: adds a pre-designed tree (4 phases × 26 typical actions) that you can adapt.</p>
<p><strong>Template by project type</strong>: preloads typical trees for roads, wind farms, urban developments and industrial facilities.</p>
<p>Although each alternative may have its own action tree (design variants often modify it), <em>it is good practice to keep the trees identical or very similar</em> across alternatives so that comparisons remain direct.</p>`
  },

  factors: {
    title: '🌳 Environmental factors',
    body: `Hierarchical tree of environmental factors susceptible to impact. The tree is shared by all alternatives of the project. Only the leaves are assessed and aggregated.
<p>The preloaded generic tree follows the classical organisation of Spanish Environmental Impact Studies, divided into two major groups:</p>
<ul>
<li><strong>Group 1</strong>: factors whose modification directly constitutes an environmental impact (natural physical, biotic and perceptual environment). These are the factors expressly listed in EIA legislation.</li>
<li><strong>Group 2</strong>: socio-economic factors whose environmental repercussions are second-order (population and economy, infrastructure and services).</li>
</ul>
<p><strong>Each leaf factor has:</strong></p>
<ul>
<li><strong>UIP weight</strong> (Weighted Importance Units): the factor's contribution to total environmental quality. The sum of all leaf weights across the two groups is distributed over 1,000 points. The program supports both top-down distribution and bottom-up summation.</li>
<li><strong>Overlap type</strong>: how multiple effects on the same factor are aggregated (simple sum, maximum, weighted mean, Gómez Orea formula or percentage).</li>
</ul>
<p><strong>Load generic tree</strong>: imports the standard tree of factors; you can then reorganise, remove or add items to suit the particularities of the project.</p>`
  },

  caracterization: {
    title: '🎯 Identification and characterisation',
    body: `Core screen in which actions are crossed with factors to identify and characterise each effect of the project. It is the operational translation of the classical EIA action × factor matrix.
<p>To identify an effect, select an action and a factor and press <em>Identify</em>. To remove it, delete the corresponding effect; its characterisation and judgement are removed with it.</p>
<p><strong>Three types of assessment:</strong></p>
<ul>
<li><strong>📐 Quantitative</strong>: measures the effect with a numerical indicator (PM10 concentration, affected hectares, dB(A), etc.). A transformation function converts each value into a dimensionless environmental quality in [0, 1]. Magnitude = Quality WITH − Quality WITHOUT.</li>
<li><strong>📊 Qualitative</strong>: the user estimates environmental quality WITHOUT and WITH the project directly on a 1-5 scale (Very low, Low, Medium, High, Very high). Useful for minor impacts or when no quantitative information is available.</li>
<li><strong>✎ Simple judgement</strong>: skips the valuation phase and goes directly to the judgement, based only on the description. Reserved for very minor impacts or rapid pre-assessments.</li>
</ul>
<p><strong>The eleven characterisation attributes</strong> (which comply with EIA regulations and feed the incidence formula):</p>
<ul>
<li><strong>Sign</strong>: positive (beneficial), negative (harmful) or undetermined.</li>
<li><strong>Immediacy</strong>: direct (immediate effect on the factor) or indirect (derived from a primary effect).</li>
<li><strong>Accumulation</strong>: simple (does not induce secondary effects) or cumulative (severity progressively increases if the action continues).</li>
<li><strong>Synergy</strong>: non-synergistic or synergistic (coexistence of several effects produces a greater alteration than their simple sum).</li>
<li><strong>Moment</strong>: short term (occurs within an annual cycle), medium term (within five years) or long term (beyond five years).</li>
<li><strong>Persistence</strong>: temporary (limited duration) or permanent (indefinite alteration).</li>
<li><strong>Reversibility</strong>: reversible (assimilable by natural processes) or irreversible.</li>
<li><strong>Recoverability</strong>: recoverable (can be eliminated or replaced by natural or human action) or irrecoverable.</li>
<li><strong>Periodicity</strong>: periodic / cyclic / recurrent, or irregular in appearance (probability of occurrence).</li>
<li><strong>Continuity</strong>: continuous (constant alteration) or discontinuous (intermittent).</li>
</ul>
<p>The <strong>incidence formula</strong> combines these attributes into a corrective factor in the range 0.85–1.15 (configurable), which multiplies the magnitude to produce the <strong>importance</strong> of the impact.</p>
<p><strong>Temporal analysis</strong> (if enabled under Default values) lets you define how the effect unfolds across the project life cycle: initial phase, start month, end month and evolution pattern (constant, increasing, decreasing, peak or periodic).</p>`
  },

  matrix: {
    title: '🔲 Impact matrix',
    body: `Pivoted view of the effects, with factors in rows and actions in columns. Each cell shows the importance of the crossing using a colour code (green for positive, red for negative, with intensity scaled by magnitude).
<p>It provides a synoptic view of the study and is useful for:</p>
<ul>
<li>Detecting gaps (empty cells) that may correspond to unidentified effects.</li>
<li>Spotting particularly impactful actions (columns with many intense values).</li>
<li>Spotting heavily affected factors (rows with many values).</li>
<li>Checking that the distribution of impacts is consistent with the nature of the project.</li>
</ul>
<p><strong>Clicking on any cell</strong> opens the Characterisation screen with that action and factor pre-selected, ready to edit the corresponding effect.</p>`
  },

  indicators: {
    title: '📊 Indicator catalogue',
    body: `Complete list of available quantitative indicators, each with its own transformation function. An "indicator" is the <em>measurable expression of an environmental factor</em> (for example, the mean phosphorus concentration in mg/m³ is an indicator of the level of water eutrophication).
<p>There are three possible origins, marked with a colour label:</p>
<ul>
<li><strong>✨ CUSTOM</strong>: created or duplicated by the user in the current file.</li>
<li><strong>🔹 BUILT-IN</strong>: indicators predefined by the application.</li>
<li><strong>📦 IMPRO3</strong>: 308 indicators recovered from the historical Impro3 catalogue (classical indices of air quality, noise, water quality, biological diversity, erosion, employment, and so on).</li>
</ul>
<p>Each indicator is linked to a <strong>transformation function</strong> with possible indicator values on the x-axis and environmental quality in [0, 1] on the y-axis. It reinterprets the raw indicator value in terms of a homogeneous environmental quality, allowing impacts of different natures to be compared and aggregated.</p>
<p>Each indicator record includes name, unit of measurement, associated environmental factor, maximum and minimum range values, and — where applicable — a critical value of regulatory or scientific significance.</p>
<p><strong>Filters:</strong> by origin, by factor and by free text (which searches code, name, factor, unit and description simultaneously).</p>
<p>Each row provides <strong>Edit</strong> (for CUSTOM indicators) or <strong>Duplicate</strong> (for BUILT-IN and IMPRO3, which creates an editable copy). Both open the full editor page.</p>`
  },

  indicatorEditor: {
    title: '✏ Indicator editor',
    body: `Dedicated page for creating or editing a quantitative indicator together with its transformation function, featuring a large graph and live recalculation.
<p><strong>Indicator data (left column):</strong> code, name, factor code and name, unit, range (min, max), interpolation type (piecewise linear or cubic spline) and description.</p>
<p><strong>Transformation function graph (right column):</strong> the curve is redrawn instantly whenever any parameter changes. Direct mouse manipulation is supported:</p>
<ul>
<li><strong>Drag</strong> the red circles on the curve to move the points. The table and formula update in real time.</li>
<li><strong>Double-click</strong> in an empty area to add a new point (it snaps to the curve if nearby).</li>
<li><strong>Alt + click</strong> or right-click on a circle to delete it (minimum two points).</li>
<li>The <strong>endpoints</strong> can only be moved along the Y axis, and intermediate points cannot cross each other.</li>
</ul>
<p><strong>Test value</strong>: slider and numeric box to simulate any indicator input and see where it falls on the curve (draggable grey cross). The resulting quality is highlighted.</p>
<p><strong>Quick templates</strong>: ↗ Increasing, ↘ Decreasing, ∫ Sigmoid, ⌒ Bell — start from typical curves with a single click.</p>
<p><strong>Mathematical formula</strong>: below the table of points, the explicit segment-by-segment equations are shown. In linear mode, the line <code>y = m·x + b</code> for each segment; in spline mode, the local cubic polynomial <code>y(x) = a + b·(x−xᵢ) + c·(x−xᵢ)² + d·(x−xᵢ)³</code> with natural boundary conditions.</p>`
  },

  judgment: {
    title: '⚖ Judgement of impacts',
    body: `Each assessed effect is assigned a legal category in accordance with current EIA regulations. The screen displays all the information needed to reach a decision: characterisation, magnitude, incidence and the computed importance.
<p><strong>The five judgement categories</strong> (as defined by legislation):</p>
<ul>
<li><strong>Positive</strong>: environmentally beneficial impacts. Always considered compatible.</li>
<li><strong>Compatible</strong>: recovery is immediate once the activity ceases, with no need for protective or corrective practices.</li>
<li><strong>Moderate</strong>: recovery does not require intensive protective or corrective practices, although attaining the initial environmental conditions takes some time.</li>
<li><strong>Severe</strong>: recovery of environmental conditions requires the adoption of protective or corrective measures, and even so the repercussion persists for a lengthy period.</li>
<li><strong>Critical</strong>: magnitude exceeds the acceptable threshold. A permanent loss of environmental quality occurs with no possibility of recovery, even with protective or corrective measures.</li>
</ul>
<p>The <strong>Suggested</strong> column proposes a category based on the thresholds configured in Default values (derived from |importance|). The user can always override the suggestion manually and justify the decision in the text field.</p>
<p><strong>Structured mitigation measures</strong> (✎ Edit button): for each effect you can define several measures, specifying type (preventive / corrective / compensatory / mitigating), description, objective, estimated cost, expected effectiveness and responsible party.</p>
<p>The library ships with 35 typical measures grouped into 11 themes (earthworks, vegetation, fauna, hydrology, landscape, noise, heritage, and so on) that can be inserted and adapted to the specific case.</p>`
  },

  report: {
    title: '📄 Report generation',
    body: `Generates the full report of the Environmental Impact Study, with customisable headers and footers.
<p><strong>Three report modes:</strong></p>
<ul>
<li><strong>📕 Complete</strong>: all sections, all alternatives, all effects.</li>
<li><strong>📄 Executive</strong>: summary for presentation, with summary tables and a comparison of alternatives.</li>
<li><strong>🔀 By alternative</strong>: complete content with a page break at the start of each alternative.</li>
</ul>
<p><strong>Available outputs:</strong></p>
<ul>
<li><strong>🖨 Print / PDF</strong>: opens the system print dialog. Choose a "Save as PDF" destination to generate the document.</li>
<li><strong>📝 Export to Word</strong>: saves a .doc file that preserves tables, colours and styles.</li>
</ul>
<p><strong>Typical report contents:</strong></p>
<ol>
<li>Custom header and project data sheet (basic data, location, operational life).</li>
<li>Analysis configuration in use (incidence formula, thresholds, aggregation).</li>
<li>For each alternative: identified effects, characterisation, magnitude, incidence, importance, judgement and proposed mitigation measures.</li>
<li>Aggregations by factor and by action (with overlap handling).</li>
<li>Impact ranking (sorted by magnitude), factor ranking (most affected) and action ranking (most impactful).</li>
<li>Graphical synthesis: wind rose, positive/negative balance and distribution of categories.</li>
<li>Comparison between alternatives, including an indicative environmental recommendation.</li>
<li>Report footer.</li>
</ol>`
  },

  manual: {
    title: '📖 User manual',
    body: `Full manual in 22 sections that cover each Impro module in detail: introduction, recommended workflow, file and project management, alternatives, action and factor trees, identification and characterisation, indicators and transformation functions, judgement and mitigation measures, matrix, incompatibilities, temporal and uncertainty analysis, study health, report generation, shortcuts, glossary and methodological references.
<p>Use the table of contents at the beginning to navigate between sections. To return to it, scroll to the top or press <kbd>Home</kbd>.</p>
<p>The manual complements the contextual help (F1) available on every screen, providing deeper screen-specific explanations.</p>`
  },

  health: {
    title: '✅ Study health',
    body: `Automatic review of the internal consistency of the Environmental Impact Study. Detects gaps, inconsistencies and outstanding obligations in the active study.
<p><strong>Warning levels:</strong></p>
<ul>
<li>🔴 <strong>Errors</strong>: serious problems that prevent the study from being completed (no alternatives, no leaf factors, no actions, and so on).</li>
<li>🟠 <strong>Warnings</strong>: conditions that must be reviewed before closing the EIS (uncharacterised effects, missing judgements, severe impacts without associated mitigation measures, UIP weights that do not sum to 1,000, and so on).</li>
<li>🔵 <strong>Suggestions</strong>: opportunities for improvement (orphan actions, incomplete project data, factors without associated indicators, and so on).</li>
</ul>
<p>It is advisable to run this review <em>before generating the final report</em>, and periodically throughout the development of the study.</p>`
  },

  incompatibilities: {
    title: '⚠ Incompatibilities',
    body: `Defines pairs of elements (actions, factors or crossings) that are mutually incompatible within the same alternative.
<p>For example:</p>
<ul>
<li>«Action: Full clear-cut» ⟷ «Action: Forest conservation»</li>
<li>«Factor: Protected wildlife habitats» ⟷ «Action: Open-pit excavation»</li>
</ul>
<p>The report issues a warning whenever both elements of a pair coexist in a given alternative.</p>
<p><strong>Incompatibility severity:</strong> Alert (review) / Conflict (fix) / Critical (blocking).</p>`
  },
};
