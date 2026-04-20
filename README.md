# Impro — Environmental Impact Assessment

> Single-file, open-access web application for Environmental Impact Assessment based on the systematic methodology of Domingo Gómez Orea.
> This repository accompanies the research article *Bridging methodology and practice in Environmental Impact Assessment* submitted to *Environmental Impact Assessment Review*.

[**▶ Open the application**](https://agv-upm.github.io/impro/) — opens in any modern browser, no installation, no account, no server.

Mirror of the single-file artefact: [`impro-web/IMPRO5-v0.31-en.html`](impro-web/IMPRO5-v0.31-en.html) (~780 KB).

## What it is

Impro implements the full systematic EIA workflow:

- Hierarchical decomposition of project actions and environmental factors.
- Three valuation modes: quantitative (indicator + transformation function), qualitative (5-point scale) and simple judgment.
- 337 built-in indicators (29 curated + 308 inherited from IMPRO3) with editable cubic-spline transformation functions.
- Eleven qualitative incidence attributes applied to every effect.
- Importance = sign · Magnitude × Incidence × 100, bounded to [−100, +100], mapped to legal categories (positive, compatible, moderate, severe, critical).
- Context-dependent overlap treatment per factor (sum, max, average, percentage).
- Temporal analysis (phase, start/end, evolution pattern).
- Sensitivity analysis and explicit confidence ranges.
- Alternative comparison with weighted radar and per-factor bar charts.
- Printable reports (HTML / PDF / Word export).

Studies are stored **locally** in the browser (IndexedDB) and, optionally, as JSON files on disk. No data is transmitted to any server.

## Case study included

The application boots with a pre-loaded reconstruction of the **Galicia City of Culture** (Monte Gaiás, Santiago de Compostela; Eisenman Architects, 2002) — 2 alternatives, 31 project actions, 48 environmental factors and 16 valuated effects. The dataset reproduces Section 3 of the article so that every number, transformation function and aggregation choice can be independently inspected and re-executed.

## Build from source

```bash
node build.js
# → produces impro-web/IMPRO5-v0.31-en.html
```

No `npm install`, no runtime dependencies in the delivered artefact. `build.js` uses only Node's `fs` and `path`.

## Repository layout

```
impro/
├── index.html                   redirect landing for GitHub Pages
├── build.js                     single-file bundler
├── package.json
├── LICENSE                      MIT (code)
├── CITATION.cff                 suggested citation (Zenodo will pick this up)
├── README.md
└── impro-web/
    ├── index.html               static HTML shell (source)
    ├── IMPRO5-v0.31-en.html     bundled distributable (output of `node build.js`)
    ├── IMPRO_LOGO.png
    ├── css/styles.css
    ├── js/
    │   ├── app.js state.js db.js ui.js methodology.js i18n.js filesystem.js
    │   ├── licensing.js         (stub: open-access build has no freemium)
    │   ├── components/tree.js
    │   └── views/               (file, project, alternatives, actions, factors,
    │                             caracterization, judgment, matrix, indicators,
    │                             indicator-editor, incompatibilities, health,
    │                             defaults, attachments, report, manual-en,
    │                             help, help-en, license-dialog, about)
    └── data/                    (EN datasets: factor tree, actions, templates,
                                   mitigation measures, indicators, CCUL example)
```

## Authors

- Alejandro Gómez Villarino
- Teresa Gómez Villarino
- Miguel Gómez Villarino
- Jesús López Santiago

Correspondence: `alejandro.gomez.villarino@upm.es` (Universidad Politécnica de Madrid)

## Methodological references

- Gómez Orea, D. (2002). *Evaluación de Impacto Ambiental: un instrumento preventivo para la gestión ambiental* (2nd ed.). Mundi-Prensa, Madrid.
- Gómez Orea, D., & Gómez Villarino, M. T. (2013). *Evaluación de Impacto Ambiental* (3rd ed.). Mundi-Prensa / Universidad Politécnica de Madrid.

## Licence

Source code: **MIT** (see [`LICENSE`](LICENSE)).
Bundled indicator catalogue, dataset and case-study content: re-use permitted with attribution to the authors and the cited references.

## How to cite

See [`CITATION.cff`](CITATION.cff). When a version is tagged on GitHub, a DOI is minted automatically via Zenodo — cite that DOI in any downstream work.
