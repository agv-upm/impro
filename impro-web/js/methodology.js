// methodology.js — Modelo IMPRO3-EIA (Gómez Orea / Pereira Jerez)
//
// La valoración de un impacto tiene dos componentes:
//
//   MAGNITUD  = cambio en la calidad ambiental del factor afectado.
//     - Cuantitativa: se mide con un INDICADOR + FUNCIÓN DE TRANSFORMACIÓN.
//       Calidad(sin) y Calidad(con) se obtienen de la función de transformación
//       y la magnitud es la diferencia: M = Calidad(con) - Calidad(sin)  [-1, +1]
//     - Cualitativa: el usuario estima directamente la calidad sin/con proyecto
//       en una escala 1-5 (Muy baja, Baja, Media, Alta, Muy alta).
//       M = (Calidad_con - Calidad_sin) / 4   (normalizado a [-1, +1])
//
//   INCIDENCIA = factor corrector que modifica la magnitud según las
//     características del impacto (momento, persistencia, reversibilidad,
//     recuperabilidad, sinergia, acumulación, inmediatez, periodicidad).
//     Se normaliza al rango [1 - p/100 … 1 + p/100], donde p=15% por defecto.
//
//   IMPORTANCIA = Magnitud × Incidencia × 100  (escala -100 a +100)
//
// El JUICIO clasifica la importancia en: Positivo, Compatible, Moderado, Severo, Crítico.

/* =================================================================
   ATRIBUTOS DE INCIDENCIA
   ================================================================= */

export const ATRIBUTOS_INCIDENCIA = {
  momento: {
    label: 'Momento',
    options: [
      { value: 'largo_plazo', label: 'Largo plazo', weight: 1 },
      { value: 'medio_plazo', label: 'Medio plazo', weight: 2 },
      { value: 'corto_plazo', label: 'Corto plazo / inmediato', weight: 3 },
    ],
  },
  inmediatez: {
    label: 'Inmediatez',
    options: [
      { value: 'indirecto', label: 'Indirecto', weight: 1 },
      { value: 'directo',   label: 'Directo',   weight: 2 },
    ],
  },
  persistencia: {
    label: 'Persistencia',
    options: [
      { value: 'temporal',   label: 'Temporal',   weight: 1 },
      { value: 'permanente', label: 'Permanente', weight: 2 },
    ],
  },
  reversibilidad: {
    label: 'Reversibilidad',
    options: [
      { value: 'reversible',  label: 'Reversible',  weight: 1 },
      { value: 'irreversible',label: 'Irreversible', weight: 2 },
    ],
  },
  recuperabilidad: {
    label: 'Recuperabilidad',
    options: [
      { value: 'recuperable',   label: 'Recuperable',   weight: 1 },
      { value: 'irrecuperable', label: 'Irrecuperable', weight: 2 },
    ],
  },
  acumulacion: {
    label: 'Acumulación',
    options: [
      { value: 'simple',      label: 'Simple',      weight: 1 },
      { value: 'acumulativo', label: 'Acumulativo', weight: 2 },
    ],
  },
  sinergia: {
    label: 'Sinergia',
    options: [
      { value: 'sin_sinergia', label: 'Sin sinergia', weight: 1 },
      { value: 'sinergico',    label: 'Sinérgico',    weight: 2 },
    ],
  },
  periodicidad: {
    label: 'Periodicidad',
    options: [
      { value: 'irregular', label: 'Irregular',  weight: 1 },
      { value: 'periodico', label: 'Periódico',  weight: 2 },
      { value: 'continuo',  label: 'Continuo',   weight: 3 },
    ],
  },
};

/**
 * Fórmula de incidencia por defecto (Manual IMPRO3, pág.14):
 * Momento + Inmediatez + Acumulación + 2·Persistencia + 2·Reversibilidad
 * + 2·Recuperabilidad + Sinergia
 */
export const FORMULA_INCIDENCIA_DEFAULT = {
  momento:         { included: true,  peso: 1 },
  inmediatez:      { included: true,  peso: 1 },
  acumulacion:     { included: true,  peso: 1 },
  persistencia:    { included: true,  peso: 2 },
  reversibilidad:  { included: true,  peso: 2 },
  recuperabilidad: { included: true,  peso: 2 },
  sinergia:        { included: true,  peso: 1 },
  periodicidad:    { included: false, peso: 0 },
};
export const PORCENTAJE_CORRECCION_DEFAULT = 15; // ±%

/* =================================================================
   ESCALAS DE CALIDAD (para valoración cualitativa)
   ================================================================= */

export const ESCALA_CALIDAD = [
  { value: 1, label: 'Muy baja',  normalized: 0.00 },
  { value: 2, label: 'Baja',      normalized: 0.25 },
  { value: 3, label: 'Media',     normalized: 0.50 },
  { value: 4, label: 'Alta',      normalized: 0.75 },
  { value: 5, label: 'Muy alta',  normalized: 1.00 },
];

/* =================================================================
   CÁLCULOS
   ================================================================= */

export function getAttrWeight(attr, value) {
  const a = ATRIBUTOS_INCIDENCIA[attr];
  if (!a) return 0;
  const o = a.options.find(o => o.value === value);
  return o ? o.weight : 0;
}

/** Devuelve una caracterización inicial vacía. */
export function emptyCaracterizacion() {
  const c = {};
  for (const k of Object.keys(ATRIBUTOS_INCIDENCIA)) c[k] = null;
  // Signo explícito del impacto (prevalece sobre el calculado)
  c.signoManual = null; // 'positivo' | 'negativo' | 'indeterminado' | null
  // Campos de magnitud cualitativa
  c.calidadSinCual = null; // 1-5
  c.calidadConCual = null; // 1-5
  // Campos de magnitud cuantitativa
  c.indicadorCode = null;
  c.valorSin = null;
  c.valorCon = null;
  // Resultados
  c.calidadSin = null;
  c.calidadCon = null;
  c.magnitud = null;
  c.incidencia = null;
  c.importancia = null;
  return c;
}

/** Devuelve el factor de signo efectivo (-1, 0, +1). Si hay signoManual, lo usa. Si no, usa el signo de la magnitud. */
export function factorSigno(car, magnitud) {
  if (car?.signoManual === 'positivo') return +1;
  if (car?.signoManual === 'negativo') return -1;
  if (car?.signoManual === 'indeterminado') return 0;
  // Derivado automático de la magnitud
  if (magnitud == null) return 0;
  return magnitud < 0 ? -1 : magnitud > 0 ? +1 : 0;
}

/**
 * Factor de incidencia: normaliza los atributos al rango [1-p/100, 1+p/100].
 */
export function calcularIncidencia(car, formula = FORMULA_INCIDENCIA_DEFAULT, pct = PORCENTAJE_CORRECCION_DEFAULT) {
  let score = 0, scoreMin = 0, scoreMax = 0;
  let todosRellenos = true;
  for (const [attr, conf] of Object.entries(formula)) {
    if (!conf.included || !ATRIBUTOS_INCIDENCIA[attr]) continue;
    if (!car[attr]) { todosRellenos = false; continue; }
    const opts = ATRIBUTOS_INCIDENCIA[attr].options;
    const wMin = Math.min(...opts.map(o => o.weight));
    const wMax = Math.max(...opts.map(o => o.weight));
    score    += conf.peso * getAttrWeight(attr, car[attr]);
    scoreMin += conf.peso * wMin;
    scoreMax += conf.peso * wMax;
  }
  if (scoreMax === scoreMin) return 1;
  const t = (score - scoreMin) / (scoreMax - scoreMin); // 0..1
  const k = (t * 2 - 1) * (pct / 100);                  // -p/100 .. +p/100
  return 1 + k;
}

/**
 * Magnitud cualitativa: diferencia de calidad estimada (escala 1-5).
 * Devuelve valor en [-1, +1].
 */
export function magnitudCualitativa(calidadSin, calidadCon) {
  if (calidadSin == null || calidadCon == null) return null;
  const sin = ESCALA_CALIDAD.find(e => e.value === calidadSin);
  const con = ESCALA_CALIDAD.find(e => e.value === calidadCon);
  if (!sin || !con) return null;
  return con.normalized - sin.normalized; // [-1, +1]
}

/**
 * Importancia = Magnitud × Incidencia × 100, con posible corrección de signo manual.
 */
export function calcularImportancia(magnitud, incidencia, car) {
  if (magnitud == null || incidencia == null) return null;
  let imp = magnitud * incidencia * 100;
  // Si el usuario marcó un signo manual distinto al signo automático, ajustamos
  if (car && car.signoManual === 'positivo' && imp < 0) imp = -imp;
  else if (car && car.signoManual === 'negativo' && imp > 0) imp = -imp;
  else if (car && car.signoManual === 'indeterminado') imp = 0;
  return imp;
}

/**
 * Calcula todo el bloque para guardar en BD (valoración cualitativa).
 */
export function calcularResultadosCualitativo(car, formula, pct) {
  const m = magnitudCualitativa(car.calidadSinCual, car.calidadConCual);
  const inc = calcularIncidencia(car, formula, pct);
  const imp = calcularImportancia(m, inc, car);
  return {
    calidadSin: car.calidadSinCual ? ESCALA_CALIDAD.find(e => e.value === car.calidadSinCual)?.normalized : null,
    calidadCon: car.calidadConCual ? ESCALA_CALIDAD.find(e => e.value === car.calidadConCual)?.normalized : null,
    magnitud: m,
    incidencia: inc,
    importancia: imp,
  };
}

/**
 * Calcula todo el bloque para guardar en BD (valoración cuantitativa).
 */
export function calcularResultadosCuantitativo(car, indicador, formula, pct) {
  const mc = calcularMagnitudCuantitativa(indicador, car.valorSin, car.valorCon);
  if (!mc) return { calidadSin: null, calidadCon: null, magnitud: null, incidencia: null, importancia: null };
  const inc = calcularIncidencia(car, formula, pct);
  const imp = calcularImportancia(mc.magnitud, inc, car);
  return {
    calidadSin: mc.calidadSin,
    calidadCon: mc.calidadCon,
    magnitud: mc.magnitud,
    incidencia: inc,
    importancia: imp,
  };
}

/* =================================================================
   JUICIO
   ================================================================= */

export const UMBRALES_JUICIO_DEFAULT = {
  compatible: 25,
  moderado:   50,
  severo:     75,
};

export const CATEGORIAS_JUICIO = [
  { value: 'positivo',   label: 'Positivo',   className: 'j-positivo'   },
  { value: 'compatible', label: 'Compatible', className: 'j-compatible' },
  { value: 'moderado',   label: 'Moderado',   className: 'j-moderado'   },
  { value: 'severo',     label: 'Severo',     className: 'j-severo'     },
  { value: 'critico',    label: 'Crítico',    className: 'j-critico'    },
];

// === MEDIDAS CORRECTORAS ===
export const TIPOS_MEDIDA = [
  { value: 'preventiva',   label: 'Preventiva' },
  { value: 'correctora',   label: 'Correctora' },
  { value: 'compensatoria',label: 'Compensatoria' },
  { value: 'mitigadora',   label: 'Mitigadora' },
];
export const EFICACIA_MEDIDA = [
  { value: 'baja',  label: 'Baja (<30%)',  factor: 0.20 },
  { value: 'media', label: 'Media (30–60%)', factor: 0.45 },
  { value: 'alta',  label: 'Alta (60–90%)', factor: 0.75 },
  { value: 'muy_alta', label: 'Muy alta (>90%)', factor: 0.95 },
];

// === SIGNO DEL IMPACTO ===
export const SIGNOS = [
  { value: 'negativo',      label: '➖ Negativo (perjudicial)',   factor: -1 },
  { value: 'positivo',      label: '➕ Positivo (beneficioso)',   factor: +1 },
  { value: 'indeterminado', label: '⚪ Indeterminado / por definir', factor: 0 },
];

// === FASES TEMPORALES (para análisis temporal) ===
export const FASES_PROYECTO = [
  { value: 'planificacion', label: 'Planificación', defaultStart: 0, defaultDuration: 6, color: '#94a3b8' },
  { value: 'construccion',  label: 'Construcción',  defaultStart: 6, defaultDuration: 18, color: '#f59e0b' },
  { value: 'funcionamiento',label: 'Funcionamiento', defaultStart: 24, defaultDuration: 240, color: '#2f6f3e' },
  { value: 'abandono',      label: 'Abandono',      defaultStart: 264, defaultDuration: 12, color: '#6b7280' },
];

export const EVOLUCION_TEMPORAL = [
  { value: 'constante',  label: 'Constante (intensidad fija)' },
  { value: 'creciente',  label: 'Creciente (acumulativo)' },
  { value: 'decreciente',label: 'Decreciente (se atenúa)' },
  { value: 'pico',       label: 'Pico (intensidad máxima al inicio)' },
  { value: 'periodico',  label: 'Periódico (estacional/cíclico)' },
];

// === INCOMPATIBILIDADES ===
export const SEVERIDAD_INCOMPATIBILIDAD = [
  { value: 'alerta',   label: 'Alerta (revisar)',  color: '#f59e0b' },
  { value: 'conflicto',label: 'Conflicto (corregir)', color: '#dc2626' },
  { value: 'critica',  label: 'Crítica (bloquea)', color: '#7f1d1d' },
];
export const TIPOS_INCOMPATIBILIDAD = [
  { value: 'accion-accion', label: 'Acción ⟷ Acción' },
  { value: 'factor-factor', label: 'Factor ⟷ Factor' },
  { value: 'accion-factor', label: 'Acción ⟷ Factor' },
];

// === SOLAPAMIENTOS ===
export const TIPOS_SOLAPAMIENTO = [
  { value: 'suma',              label: 'Suma simple (sin solapamiento)' },
  { value: 'maximo',            label: 'Máximo (solapamiento total)' },
  { value: 'media',             label: 'Media de impactos' },
  { value: 'media_importantes', label: 'Media de impactos importantes' },
  { value: 'porcentaje',        label: 'Porcentaje de solapamiento' },
];

/**
 * Clasifica un efecto según la importancia y los umbrales configurados.
 * Devuelve: 'importante' | 'significativo' | 'despreciable'
 */
export function clasificarEfecto(importancia, umbralImportante = 50, umbralDespreciable = 25) {
  if (importancia == null) return 'despreciable';
  const m = Math.abs(importancia);
  if (m >= umbralImportante) return 'importante';
  if (m <= umbralDespreciable) return 'despreciable';
  return 'significativo';
}

/**
 * Filtra un array de efectos+importancias según la opción de agregación.
 * @param {Array} items — array de objetos { importancia, ... }
 * @param {string} modo — 'todos' | 'importantes' | 'no_despreciables'
 */
export function filtrarPorAgregacion(items, modo, umbralImportante, umbralDespreciable) {
  if (modo === 'todos' || !modo) return items;
  return items.filter(it => {
    const c = clasificarEfecto(it.importancia, umbralImportante, umbralDespreciable);
    if (modo === 'importantes') return c === 'importante';
    if (modo === 'no_despreciables') return c !== 'despreciable';
    return true;
  });
}

/**
 * Aplica análisis de sensibilidad: mayora los impactos negativos un %.
 */
export function aplicarSensibilidad(importancia, pct) {
  if (importancia == null || importancia >= 0) return importancia;
  return importancia * (1 + pct / 100); // hacer más negativo
}

/**
 * Agrega una lista de magnitudes (importancias) sobre un mismo factor según el tipo de solapamiento.
 * @param {number[]} magnitudes — array de importancias (con signo)
 * @param {string} tipo — 'suma'|'maximo'|'media'|'media_importantes'|'porcentaje'
 * @param {object} opts — { porcentaje (0-100), umbralImportante (default 50) }
 */
export function agregarConSolapamiento(magnitudes, tipo, opts = {}) {
  // Filtrar valores nulos/no numéricos
  magnitudes = (magnitudes || []).filter(m => typeof m === 'number' && !isNaN(m));
  if (magnitudes.length === 0) return 0;
  if (magnitudes.length === 1) return magnitudes[0];
  const pct = opts.porcentaje != null ? opts.porcentaje : 50;
  const umbral = opts.umbralImportante != null ? opts.umbralImportante : 50;
  switch (tipo) {
    case 'maximo': {
      // El de mayor valor absoluto, conservando signo
      let best = magnitudes[0];
      for (const m of magnitudes) if (Math.abs(m) > Math.abs(best)) best = m;
      return best;
    }
    case 'media':
      return magnitudes.reduce((s, m) => s + m, 0) / magnitudes.length;
    case 'media_importantes': {
      const imp = magnitudes.filter(m => Math.abs(m) >= umbral);
      if (imp.length === 0) return magnitudes.reduce((s, m) => s + m, 0) / magnitudes.length;
      return imp.reduce((s, m) => s + m, 0) / imp.length;
    }
    case 'porcentaje': {
      // Suma corregida por % de solapamiento: total = max + (suma_resto)*(1 - pct/100)
      const sorted = magnitudes.slice().sort((a, b) => Math.abs(b) - Math.abs(a));
      const head = sorted[0];
      const restSum = sorted.slice(1).reduce((s, m) => s + m, 0);
      return head + restSum * (1 - pct / 100);
    }
    case 'suma':
    default:
      return magnitudes.reduce((s, m) => s + m, 0);
  }
}

export function sugerirJuicio(importancia, umbrales = UMBRALES_JUICIO_DEFAULT, car) {
  // Si el signo es indeterminado, no sugerir juicio
  if (car?.signoManual === 'indeterminado') return null;
  if (importancia == null) {
    // En simple enjuiciamiento no hay importancia: el signo manual decide
    if (car?.signoManual === 'positivo') return 'positivo';
    return null;
  }
  if (importancia > 0) return 'positivo';
  const m = Math.abs(importancia);
  if (m <= umbrales.compatible) return 'compatible';
  if (m <= umbrales.moderado)   return 'moderado';
  if (m <= umbrales.severo)     return 'severo';
  return 'critico';
}

export function categoriaJuicio(value) {
  return CATEGORIAS_JUICIO.find(c => c.value === value);
}

/* =================================================================
   INDICADORES DE IMPACTO + FUNCIONES DE TRANSFORMACIÓN
   ================================================================= */

export const INDICADORES = [
  // ── Abiotic medium ──
  {
    code: 'ICA-01', name: 'PM10 particulate concentration',
    unit: 'μg/m³', factor: 'A.1', factorName: 'Air (atmospheric quality)',
    min: 0, max: 200,
    points: [[0,1],[20,0.95],[50,0.7],[100,0.3],[150,0.1],[200,0]],
    description: 'Suspended particles <10 μm. WHO reference: 50 μg/m³ daily mean.'
  },
  {
    code: 'ICA-02', name: 'SO₂ concentration',
    unit: 'μg/m³', factor: 'A.1', factorName: 'Air (atmospheric quality)',
    min: 0, max: 500,
    points: [[0,1],[40,0.9],[125,0.6],[250,0.3],[350,0.1],[500,0]],
    description: 'Sulphur dioxide. WHO reference: 125 μg/m³ daily mean.'
  },
  {
    code: 'ICA-03', name: 'Equivalent sound level (Leq)',
    unit: 'dB(A)', factor: 'A.2', factorName: 'Noise and vibration',
    min: 20, max: 90,
    points: [[20,1],[35,0.95],[45,0.8],[55,0.6],[65,0.35],[75,0.15],[85,0.05],[90,0]],
    description: 'Continuous equivalent sound level. Reference: 55 dB(A) daytime residential.'
  },
  {
    code: 'ISU-01', name: 'Soil loss (erosion)',
    unit: 't/ha·yr', factor: 'A.3', factorName: 'Soil',
    min: 0, max: 200,
    points: [[0,1],[5,0.9],[12,0.7],[25,0.5],[50,0.3],[100,0.1],[200,0]],
    description: 'Erosion rate (USLE). Tolerable threshold: <12 t/ha·yr.'
  },
  {
    code: 'ISU-02', name: 'Soil surface occupied',
    unit: '%', factor: 'A.3', factorName: 'Soil',
    min: 0, max: 100,
    points: [[0,1],[5,0.9],[15,0.7],[30,0.5],[50,0.3],[75,0.1],[100,0]],
    description: 'Percentage of fertile soil permanently occupied.'
  },
  {
    code: 'IAG-01', name: 'Water Quality Index (WQI)',
    unit: 'index 0–100', factor: 'A.4', factorName: 'Surface water',
    min: 0, max: 100,
    points: [[0,0],[20,0.1],[40,0.3],[60,0.6],[80,0.85],[100,1]],
    description: 'Composite index. 0 = very poor, 100 = excellent.'
  },
  {
    code: 'IAG-02', name: 'BOD₅ concentration',
    unit: 'mg/l O₂', factor: 'A.4', factorName: 'Surface water',
    min: 0, max: 30,
    points: [[0,1],[1,0.95],[3,0.8],[5,0.6],[10,0.3],[20,0.1],[30,0]],
    description: 'Biochemical oxygen demand. Reference: <3 mg/l for clean waters.'
  },
  // ── Biotic medium ──
  {
    code: 'IVE-01', name: 'Vegetation cover',
    unit: '%', factor: 'B.1', factorName: 'Vegetation / flora',
    min: 0, max: 100,
    points: [[0,0],[10,0.1],[25,0.3],[50,0.6],[75,0.85],[100,1]],
    description: 'Vegetation cover relative to the natural baseline.'
  },
  {
    code: 'IVE-02', name: 'Plant diversity index (Shannon)',
    unit: 'bits/ind', factor: 'B.1', factorName: 'Vegetation / flora',
    min: 0, max: 5,
    points: [[0,0],[0.5,0.1],[1,0.25],[2,0.5],[3,0.75],[4,0.9],[5,1]],
    description: 'Shannon–Wiener index of floristic diversity.'
  },
  {
    code: 'IFA-01', name: 'Faunal diversity index',
    unit: 'index 0–1', factor: 'B.2', factorName: 'Fauna',
    min: 0, max: 1,
    points: [[0,0],[0.2,0.2],[0.4,0.4],[0.6,0.6],[0.8,0.8],[1,1]],
    description: 'Normalised diversity index for animal species.'
  },
  {
    code: 'IFA-02', name: 'Habitat surface affected',
    unit: 'ha', factor: 'B.3', factorName: 'Habitats and ecosystems',
    min: 0, max: 1000,
    points: [[0,1],[5,0.9],[20,0.75],[50,0.55],[100,0.35],[250,0.15],[500,0.05],[1000,0]],
    description: 'Hectares of habitat of interest directly affected.'
  },
  // ── Perceptual medium ──
  {
    code: 'IPA-01', name: 'Landscape quality',
    unit: 'index 0–100', factor: 'C.1', factorName: 'Landscape',
    min: 0, max: 100,
    points: [[0,0],[15,0.1],[30,0.3],[50,0.5],[70,0.75],[85,0.9],[100,1]],
    description: 'Integrated assessment of visual landscape quality.'
  },
  // ── Socio-economic medium ──
  {
    code: 'ISO-01', name: 'Employment generated',
    unit: 'jobs / 1,000 inhabitants', factor: 'D.2', factorName: 'Employment and economic activity',
    min: -20, max: 50,
    points: [[-20,0],[-5,0.2],[0,0.4],[5,0.55],[10,0.7],[20,0.85],[50,1]],
    description: 'Net change in jobs per 1,000 inhabitants.'
  },
  {
    code: 'ISO-02', name: 'Agricultural surface affected',
    unit: '%', factor: 'D.3', factorName: 'Land use',
    min: 0, max: 100,
    points: [[0,1],[5,0.9],[10,0.75],[20,0.5],[40,0.3],[60,0.15],[100,0]],
    description: 'Percentage of productive agricultural land lost.'
  },
  // ============================================================
  // INDICADORES ESPECÍFICOS CCUL (códigos de factor del proyecto)
  // ============================================================
  { code:'CCUL-1143', name:'Riesgo de incendio (% probabilidad)', unit:'%', factor:'1143', factorName:'Riesgo de incendio',
    min:0, max:100, curveType:'curve',
    points:[[0,1],[10,0.95],[30,0.8],[50,0.55],[70,0.3],[90,0.1],[100,0]],
    description:'Probabilidad de incendio en la zona (0=nulo, 100=extremo). Función decreciente: a más riesgo, menos calidad.' },
  { code:'CCUL-1241', name:'Densidad de ecotonos', unit:'m/ha', factor:'1241', factorName:'Ecotonos',
    min:0, max:50, curveType:'curve',
    points:[[0,0],[5,0.15],[15,0.4],[25,0.65],[35,0.85],[50,1]],
    description:'Densidad de bordes ecotonales (más es mejor — mayor diversidad).' },
  { code:'CCUL-3211', name:'Aceptabilidad social del proyecto', unit:'índice 0-100', factor:'3211', factorName:'Aceptabilidad social',
    min:0, max:100, curveType:'linear',
    points:[[0,0],[20,0.2],[40,0.4],[60,0.6],[80,0.8],[100,1]],
    description:'Índice de aceptación de la población al proyecto.' },
  { code:'CCUL-3331', name:'Compatibilidad con planeamiento', unit:'índice', factor:'3331', factorName:'Clasificación del suelo',
    min:0, max:11, curveType:'linear',
    points:[[0,1],[3,0.7],[6,0.5],[9,0.2],[11,0]],
    description:'0 = compatible; valores altos = mayor reclasificación necesaria.' },
  { code:'CCUL-1121', name:'Reducción de cuenca receptora', unit:'%', factor:'1121', factorName:'Régimen hídrico',
    min:0, max:50, curveType:'curve',
    points:[[0,1],[5,0.95],[15,0.8],[25,0.6],[40,0.3],[50,0.1]],
    description:'Porcentaje de cuenca receptora afectada por impermeabilización.' },
  { code:'CCUL-1141', name:'Pérdida de superficie de recarga', unit:'%', factor:'1141', factorName:'Recarga de acuíferos',
    min:0, max:100, curveType:'curve',
    points:[[0,1],[10,0.92],[25,0.78],[50,0.5],[75,0.25],[100,0]],
    description:'Porcentaje de superficie permeable perdida.' },
  { code:'CCUL-1142', name:'Tasa de erosión', unit:'t/ha·año', factor:'1142', factorName:'Erosión/sedimentación',
    min:0, max:30, curveType:'curve',
    points:[[0,1],[1,0.99],[3,0.93],[6,0.8],[12,0.55],[20,0.25],[30,0]],
    description:'Pérdida de suelo por erosión laminar y por surcos.' },
  { code:'CCUL-2121', name:'Visibilidad desde puntos elevados', unit:'puntos', factor:'2121', factorName:'Potencial de vistas',
    min:0, max:30, curveType:'curve',
    points:[[0,0],[5,0.1],[10,0.3],[15,0.55],[20,0.75],[25,0.9],[30,1]],
    description:'Número de puntos de observación con visibilidad amplia.' },
  { code:'CCUL-1211', name:'Cobertura de vegetación natural', unit:'%', factor:'1211', factorName:'Unidades de vegetación',
    min:0, max:5, curveType:'curve',
    points:[[0,0],[0.5,0.05],[1,0.15],[2,0.4],[3,0.65],[4,0.85],[5,1]],
    description:'Índice combinado de cobertura y diversidad vegetal.' },
  { code:'CCUL-1221', name:'Diversidad de hábitats faunísticos', unit:'índice', factor:'1221', factorName:'Hábitats faunísticos',
    min:0, max:5, curveType:'curve',
    points:[[0,0],[0.5,0.05],[1,0.15],[2,0.4],[3,0.65],[4,0.85],[5,1]],
    description:'Índice de calidad y variedad de hábitats para fauna silvestre.' },
  { code:'CCUL-1131', name:'Alteración de la morfología', unit:'% perfil alterado', factor:'1131', factorName:'Relieve y carácter topográfico',
    min:0, max:100, curveType:'curve',
    points:[[0,1],[10,0.95],[25,0.85],[50,0.6],[75,0.3],[100,0]],
    description:'Porcentaje del perfil topográfico original alterado.' },
  { code:'CCUL-1132', name:'Capacidad agrológica conservada', unit:'puntos', factor:'1132', factorName:'Capacidad agrológica del suelo',
    min:0, max:5, curveType:'curve',
    points:[[0,0],[1,0.15],[2,0.35],[3,0.55],[4,0.78],[5,1]],
    description:'Clase agrológica del suelo (0=improductivo, 5=máxima capacidad).' },
  { code:'CCUL-3121', name:'Disponibilidad para caza/adiestramiento', unit:'%', factor:'3121', factorName:'Caza',
    min:0, max:100, curveType:'linear',
    points:[[0,0],[20,0.25],[40,0.5],[60,0.7],[80,0.88],[100,1]],
    description:'Superficie disponible para actividades cinegéticas.' },
  { code:'CCUL-3122', name:'Disponibilidad para recreo', unit:'%', factor:'3122', factorName:'Recreo difuso',
    min:0, max:100, curveType:'linear',
    points:[[0,0],[20,0.25],[40,0.5],[60,0.7],[80,0.88],[100,1]],
    description:'Superficie disponible para actividades de ocio al aire libre.' },
  { code:'CCUL-3131', name:'Conectividad de caminos rurales', unit:'%', factor:'3131', factorName:'Caminos rurales',
    min:0, max:100, curveType:'linear',
    points:[[0,0],[20,0.3],[40,0.55],[60,0.75],[80,0.9],[100,1]],
    description:'Continuidad de caminos rurales tradicionales.' },
];

/** Interpola la función de transformación. tipo='linear' o 'curve' (spline cúbico natural). */
export function interpolarFuncionTransformacion(points, x, tipo) {
  if (!points || points.length === 0) return null;
  // Garantizar puntos ordenados por X
  const pts = points.slice().sort((a, b) => a[0] - b[0]);
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  if (tipo === 'curve' && pts.length >= 3) {
    return Math.max(0, Math.min(1, evalCubicSpline(pts, x)));
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) {
      const t = (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Devuelve los coeficientes (segundas derivadas M[]) del spline cúbico natural
 * para una colección de puntos. M[0]=M[n-1]=0 (condiciones de contorno naturales).
 * Sirve tanto para evaluar el spline como para mostrar las fórmulas por tramo.
 */
export function calcularSplineCoefs(points) {
  const pts = points.slice().sort((a, b) => a[0] - b[0]);
  const n = pts.length;
  if (n < 2) return { pts, M: [] };
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const h = []; for (let i = 0; i < n - 1; i++) h.push(xs[i+1] - xs[i]);
  if (n < 3) return { pts, M: new Array(n).fill(0), h };
  const a = new Array(n).fill(0), b = new Array(n).fill(0), c = new Array(n).fill(0), d = new Array(n).fill(0);
  b[0] = 1; b[n-1] = 1;
  for (let i = 1; i < n - 1; i++) {
    a[i] = h[i-1]; b[i] = 2 * (h[i-1] + h[i]); c[i] = h[i];
    d[i] = 6 * ((ys[i+1] - ys[i]) / h[i] - (ys[i] - ys[i-1]) / h[i-1]);
  }
  for (let i = 1; i < n; i++) {
    const m = a[i] / b[i-1];
    b[i] -= m * c[i-1]; d[i] -= m * d[i-1];
  }
  const M = new Array(n);
  M[n-1] = d[n-1] / b[n-1];
  for (let i = n - 2; i >= 0; i--) M[i] = (d[i] - c[i] * M[i+1]) / b[i];
  return { pts, M, h };
}

/**
 * Genera una representación humana (string array) de las fórmulas que describen
 * la función de transformación. Para 'linear' devuelve la ecuación de cada
 * segmento; para 'curve' devuelve el polinomio cúbico por tramo (forma local).
 */
export function generarFormulasFT(points, tipo = 'linear') {
  const fmt = (v) => {
    if (!isFinite(v)) return '0';
    const a = Math.abs(v);
    if (a === 0) return '0';
    if (a < 0.001) return v.toExponential(2);
    if (a >= 100) return v.toFixed(2);
    if (a >= 1) return v.toFixed(3);
    return v.toFixed(4);
  };
  const fmtSigned = (v, leading = false) => {
    if (v === 0) return leading ? '0' : '';
    const sign = v < 0 ? '−' : (leading ? '' : '+');
    return ` ${sign} ${fmt(Math.abs(v))}`;
  };
  const pts = (points || []).slice().sort((a, b) => a[0] - b[0]);
  if (pts.length < 2) return [];

  if (tipo === 'curve' && pts.length >= 3) {
    const { M, h } = calcularSplineCoefs(pts);
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const x0 = pts[i][0], x1 = pts[i+1][0], y0 = pts[i][1], y1 = pts[i+1][1];
      const hi = h[i];
      // Forma local: y(x) = a + b·(x−xᵢ) + c·(x−xᵢ)² + d·(x−xᵢ)³
      const A = y0;
      const B = (y1 - y0) / hi - hi * (2 * M[i] + M[i+1]) / 6;
      const C = M[i] / 2;
      const D = (M[i+1] - M[i]) / (6 * hi);
      out.push(
        `Tramo ${i+1}: x ∈ [${fmt(x0)}, ${fmt(x1)}]\n` +
        `  y(x) = ${fmt(A)}${fmtSigned(B)}·(x − ${fmt(x0)})` +
        `${C !== 0 ? `${fmtSigned(C)}·(x − ${fmt(x0)})²` : ''}` +
        `${D !== 0 ? `${fmtSigned(D)}·(x − ${fmt(x0)})³` : ''}`
      );
    }
    return out;
  }
  // Lineal por tramos: y = m·x + b
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i+1];
    const dx = (x1 - x0) || 1;
    const m = (y1 - y0) / dx;
    const b = y0 - m * x0;
    out.push(
      `Tramo ${i+1}: x ∈ [${fmt(x0)}, ${fmt(x1)}]\n` +
      `  y(x) = ${fmt(m)}·x${fmtSigned(b)}`
    );
  }
  return out;
}

/** Spline cúbico natural — interpolación suave entre puntos. */
function evalCubicSpline(pts, xq) {
  const n = pts.length;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const h = []; for (let i = 0; i < n - 1; i++) h.push(xs[i+1] - xs[i]);
  // Sistema tridiagonal para segundas derivadas (BC naturales: M[0]=M[n-1]=0)
  const a = new Array(n).fill(0), b = new Array(n).fill(0), c = new Array(n).fill(0), d = new Array(n).fill(0);
  b[0] = 1; b[n-1] = 1;
  for (let i = 1; i < n - 1; i++) {
    a[i] = h[i-1]; b[i] = 2 * (h[i-1] + h[i]); c[i] = h[i];
    d[i] = 6 * ((ys[i+1] - ys[i]) / h[i] - (ys[i] - ys[i-1]) / h[i-1]);
  }
  for (let i = 1; i < n; i++) {
    const m = a[i] / b[i-1];
    b[i] -= m * c[i-1]; d[i] -= m * d[i-1];
  }
  const M = new Array(n);
  M[n-1] = d[n-1] / b[n-1];
  for (let i = n - 2; i >= 0; i--) M[i] = (d[i] - c[i] * M[i+1]) / b[i];
  // Localizar segmento
  let i = 0;
  while (i < n - 1 && xs[i+1] < xq) i++;
  const dx = xq - xs[i], hi = h[i];
  return ys[i]
       + dx * ((ys[i+1] - ys[i]) / hi - hi * (2 * M[i] + M[i+1]) / 6)
       + dx * dx * (M[i] / 2 + dx * (M[i+1] - M[i]) / (6 * hi));
}

/** Calcula magnitud cuantitativa a partir de un indicador. */
export function calcularMagnitudCuantitativa(indicador, valorSin, valorCon) {
  if (indicador == null || valorSin == null || valorCon == null) return null;
  const tipo = indicador.curveType || 'linear';
  const calidadSin = interpolarFuncionTransformacion(indicador.points, valorSin, tipo);
  const calidadCon = interpolarFuncionTransformacion(indicador.points, valorCon, tipo);
  if (calidadSin == null || calidadCon == null) return null;
  return { calidadSin, calidadCon, magnitud: calidadCon - calidadSin };
}

export function indicadoresPorFactor(codigoFactor) {
  return getAllIndicadores().filter(i => i.factor === codigoFactor);
}
export function getIndicador(code) {
  return getAllIndicadores().find(i => i.code === code);
}

/** Busca indicadores por texto libre en nombre, código, unidad o factor. */
export function buscarIndicadores(query) {
  const q = (query || '').toLowerCase().trim();
  const all = getAllIndicadores();
  if (!q) return all;
  const words = q.split(/\s+/).filter(Boolean);
  return all.filter(ind => {
    const hay = (ind.code + ' ' + ind.name + ' ' + (ind.unit || '') + ' ' + (ind.factorName || '') + ' ' + (ind.factor || '') + ' ' + (ind.description || '')).toLowerCase();
    return words.every(w => hay.includes(w));
  });
}

// === Indicadores originales de IMPRO3 (cargados en runtime desde data/indicadores-impro3.json) ===
let _IMPRO3_INDICADORES = [];
export async function loadIndicadoresImpro3() {
  if (_IMPRO3_INDICADORES.length > 0) return _IMPRO3_INDICADORES;
  try {
    const r = await fetch('data/indicadores-impro3.json');
    const d = await r.json();
    _IMPRO3_INDICADORES = (d.indicadores || []).map(i => Object.assign({}, i, { source: 'impro3' }));
    console.log('[Impro] Cargados', _IMPRO3_INDICADORES.length, 'indicadores originales IMPRO3.');
  } catch (e) { console.warn('No se cargaron indicadores IMPRO3:', e.message); }
  return _IMPRO3_INDICADORES;
}

// === Localise methodology labels (attribute names, judgment categories, etc.) to EN ===
// Called from app.js at bootstrap when IMPRO5_LANG === 'en'. Mutates the exported arrays
// in place so every view that reads `.label` automatically shows the EN string.
export function localizeMethodologyLabels() {
  const en = {
    momento: 'Moment',
    momento_largo_plazo: 'Long term',
    momento_medio_plazo: 'Medium term',
    momento_corto_plazo: 'Short term / immediate',
    inmediatez: 'Immediacy',
    inmediatez_indirecto: 'Indirect',
    inmediatez_directo:   'Direct',
    persistencia: 'Persistence',
    persistencia_temporal:   'Temporary',
    persistencia_permanente: 'Permanent',
    reversibilidad: 'Reversibility',
    reversibilidad_reversible:    'Reversible',
    reversibilidad_irreversible:  'Irreversible',
    recuperabilidad: 'Recoverability',
    recuperabilidad_recuperable:   'Recoverable',
    recuperabilidad_irrecuperable: 'Unrecoverable',
    acumulacion: 'Accumulation',
    acumulacion_simple:      'Simple',
    acumulacion_acumulativo: 'Cumulative',
    sinergia: 'Synergy',
    sinergia_sin_sinergia: 'Non-synergistic',
    sinergia_sinergico:    'Synergistic',
    periodicidad: 'Periodicity',
    periodicidad_irregular: 'Irregular',
    periodicidad_periodico: 'Periodic',
    periodicidad_continuo:  'Continuous',
  };
  // Attributes
  for (const [attr, cfg] of Object.entries(ATRIBUTOS_INCIDENCIA)) {
    if (en[attr]) cfg.label = en[attr];
    for (const opt of cfg.options) {
      const k = attr + '_' + opt.value;
      if (en[k]) opt.label = en[k];
    }
  }
  // Quality scale 1-5
  const calEn = ['Very low','Low','Medium','High','Very high'];
  for (const s of ESCALA_CALIDAD) s.label = calEn[s.value - 1] || s.label;
  // Judgment categories
  const catsEn = { positivo:'Positive', compatible:'Compatible', moderado:'Moderate', severo:'Severe', critico:'Critical' };
  for (const c of CATEGORIAS_JUICIO) if (catsEn[c.value]) c.label = catsEn[c.value];
  // Measure types
  const medEn = { preventiva:'Preventive', correctora:'Corrective', compensatoria:'Compensatory', mitigadora:'Mitigating' };
  for (const m of TIPOS_MEDIDA) if (medEn[m.value]) m.label = medEn[m.value];
  // Efficacy
  const efEn = { baja:'Low (<30%)', media:'Medium (30–60%)', alta:'High (60–90%)', muy_alta:'Very high (>90%)' };
  for (const e of EFICACIA_MEDIDA) if (efEn[e.value]) e.label = efEn[e.value];
  // Signs
  const signEn = { positivo:'Positive', negativo:'Negative', indeterminado:'Indeterminate' };
  for (const s of SIGNOS) if (signEn[s.value]) s.label = signEn[s.value];
  // Project phases
  const phaseEn = { planificacion:'Planning', construccion:'Construction', funcionamiento:'Operation', explotacion:'Operation', abandono:'Decommissioning' };
  for (const p of FASES_PROYECTO) if (phaseEn[p.value]) p.label = phaseEn[p.value];
  // Temporal evolution
  const evoEn = {
    constante:   'Constant (fixed intensity)',
    creciente:   'Increasing (cumulative)',
    decreciente: 'Decreasing (attenuating)',
    pico:        'Peak (maximum at onset)',
    periodico:   'Periodic (seasonal/cyclic)',
  };
  for (const ev of EVOLUCION_TEMPORAL) if (evoEn[ev.value]) ev.label = evoEn[ev.value];
  // Overlap types
  const ovEn = {
    suma:               'Simple sum (no overlap)',
    maximo:             'Maximum (full overlap)',
    media:              'Average of impacts',
    media_importantes:  'Average of important impacts',
    porcentaje:         'Percentage overlap',
  };
  for (const ov of TIPOS_SOLAPAMIENTO) if (ovEn[ov.value]) ov.label = ovEn[ov.value];
  // Incompatibility severity / types
  const sevEn = {
    alerta:    'Alert (review)',
    conflicto: 'Conflict (resolve)',
    critica:   'Critical (blocking)',
  };
  for (const s of SEVERIDAD_INCOMPATIBILIDAD) if (sevEn[s.value]) s.label = sevEn[s.value];
  const ticEn = {
    'accion-accion': 'Action ⟷ Action',
    'factor-factor': 'Factor ⟷ Factor',
    'accion-factor': 'Action ⟷ Factor',
  };
  for (const ti of TIPOS_INCOMPATIBILIDAD) if (ticEn[ti.value]) ti.label = ticEn[ti.value];
  console.log('[Impro] Methodology labels localised to EN.');
}

// === English overrides for the built-in CCUL indicators (applied at runtime when lang=en) ===
export async function applyEnglishOverridesToCculIndicators() {
  try {
    const r = await fetch('data/indicadores-ccul-en.json');
    const d = await r.json();
    const overrides = d.overrides || {};
    let applied = 0;
    for (const ind of INDICADORES) {
      const ov = overrides[ind.code];
      if (!ov) continue;
      if (ov.name)        ind.name = ov.name;
      if (ov.factorName)  ind.factorName = ov.factorName;
      if (ov.description) ind.description = ov.description;
      applied++;
    }
    console.log('[Impro] Applied EN overrides to', applied, 'CCUL indicators.');
  } catch (e) { console.warn('Could not load CCUL EN overrides:', e.message); }
}
export function getImpro3Indicadores() { return _IMPRO3_INDICADORES.slice(); }

// === Indicadores personalizados (cargados del fichero del usuario) ===
let _CUSTOM_INDICADORES = [];
export function getAllIndicadores() { return [..._CUSTOM_INDICADORES, ...INDICADORES, ..._IMPRO3_INDICADORES]; }
export function getCustomIndicadores() { return _CUSTOM_INDICADORES.slice(); }
export function setCustomIndicadores(list) { _CUSTOM_INDICADORES = (list || []).map(i => Object.assign({}, i, { custom: true })); }
export async function loadCustomIndicadoresFromFile(file) {
  if (!file) { _CUSTOM_INDICADORES = []; return; }
  try {
    const list = await file.getAll('indicadores');
    setCustomIndicadores(list);
  } catch (e) { console.warn('No custom indicadores:', e.message); _CUSTOM_INDICADORES = []; }
}

/* ---------- Clonado de alternativas ---------- */
// Copia todas las entidades asociadas a una alternativa origen hacia otra alternativa
// destino (ya existente). Preserva la jerarquía de acciones y remapea accionId en efectos.
//
// Opciones:
//   atenuarFn(car)  → función opcional que modifica la caracterización clonada
//                     (p.ej. simular un escenario de "menor impacto").
//
// Devuelve: { acciones: Map<oldId,newId>, efectos: Map<oldId,newId> }
export async function clonarAlternativa(handle, { codpro, codaltOrigen, codaltDestino, atenuarFn }) {
  // 1) Copiar árbol de acciones (topológico: padres antes que hijos)
  const accionesOrig = (await handle.getAll('acciones'))
    .filter(a => a.codpro === codpro && a.codalt === codaltOrigen);
  const accionIdMap = new Map();
  const pendientes = [...accionesOrig];
  const maxIter = Math.max(1, pendientes.length) * 3;
  let iter = 0;
  while (pendientes.length > 0 && iter < maxIter) {
    iter++;
    for (let i = pendientes.length - 1; i >= 0; i--) {
      const a = pendientes[i];
      const padreOk = a.parentId == null || accionIdMap.has(a.parentId);
      if (!padreOk) continue;
      const newA = Object.assign({}, a);
      delete newA.id;
      newA.codalt = codaltDestino;
      newA.parentId = a.parentId == null ? null : accionIdMap.get(a.parentId);
      const newId = await handle.put('acciones', newA);
      accionIdMap.set(a.id, newId);
      pendientes.splice(i, 1);
    }
  }

  // 2) Copiar efectos (con remapeo de accionId) + sus caracterizaciones y juicios
  const efectoIdMap = new Map();
  const efOrig = (await handle.getAll('efectos'))
    .filter(e => e.codalt === codaltOrigen && (codpro == null || e.codpro === codpro));
  for (const ef of efOrig) {
    const newEf = Object.assign({}, ef);
    delete newEf.id;
    newEf.codalt = codaltDestino;
    if (accionIdMap.has(newEf.accionId)) newEf.accionId = accionIdMap.get(newEf.accionId);
    const newId = await handle.put('efectos', newEf);
    efectoIdMap.set(ef.id, newId);

    const carOrig = await handle.get('caracterizaciones', ef.id);
    if (carOrig) {
      const newCar = Object.assign({}, carOrig, { efectoId: newId });
      if (typeof atenuarFn === 'function') atenuarFn(newCar);
      await handle.put('caracterizaciones', newCar);
    }
    const juiOrig = await handle.get('juicios', ef.id);
    if (juiOrig) {
      const newJui = Object.assign({}, juiOrig, { efectoId: newId });
      await handle.put('juicios', newJui);
    }
  }
  return { acciones: accionIdMap, efectos: efectoIdMap };
}
