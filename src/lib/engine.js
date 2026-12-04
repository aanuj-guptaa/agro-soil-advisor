// ─────────────────────────────────────────────────────────────────────────────
// CROP RECOMMENDATION ENGINE
//
// Runs the trained Random Forest in the browser. The model is exported by
// training/train.py into public/model/:
//   model.json  – the trees (feature index, threshold, children, leaf class probabilities)
//   meta.json   – feature order, crop list, per-crop profiles, accuracy figures
// To swap in a different model, export it in the same format and replace those two
// files; nothing else in the site needs to change.
//
// If the model files cannot be loaded, the simple profile-matching scorer at the
// bottom of this file is used instead and the results are marked `source: 'fallback'`.
// ─────────────────────────────────────────────────────────────────────────────

export const IS_SAMPLE_ENGINE = false

const BASE = import.meta.env.BASE_URL
const NUM = ['n', 'p', 'k', 'ph', 'temperature', 'humidity', 'rainfall']
const DATA_KEY = { n: 'N', p: 'P', k: 'K', ph: 'ph', temperature: 'temperature', humidity: 'humidity', rainfall: 'rainfall' }
const LABEL = { n: 'Nitrogen', p: 'Phosphorus', k: 'Potassium', ph: 'Soil pH', temperature: 'Temperature', humidity: 'Humidity', rainfall: 'Rainfall' }

let loading = null

/** Loads model.json + meta.json once. */
export function loadModel() {
  if (!loading) {
    loading = Promise.all(
      ['model.json', 'meta.json'].map((f) =>
        fetch(`${BASE}model/${f}`).then((r) => {
          if (!r.ok) throw new Error(`${f}: ${r.status}`)
          return r.json()
        }),
      ),
    )
      .then(([model, meta]) => ({ model, meta }))
      .catch((e) => {
        loading = null // allow a retry next time
        throw e
      })
  }
  return loading
}

/** Accuracy figures etc. for display, or null if the model is unavailable. */
export async function modelInfo() {
  try {
    return (await loadModel()).meta
  } catch {
    return null
  }
}

function dayOfYear(d) {
  return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000)
}

/** Builds the feature vector in the exact order the model was trained with. */
function featureVector(features, input, today) {
  const doy = dayOfYear(today)
  const v = {
    N: input.n,
    P: input.p,
    K: input.k,
    ph: input.ph,
    temperature: input.temperature,
    humidity: input.humidity,
    rainfall: input.rainfall,
    season_sin: Math.sin((2 * Math.PI * doy) / 365),
    season_cos: Math.cos((2 * Math.PI * doy) / 365),
    zone_central: input.zone === 'central' ? 1 : 0,
    zone_sub: input.zone === 'sub' ? 1 : 0,
    zone_sw: input.zone === 'sw' ? 1 : 0,
  }
  return features.map((f) => Number(v[f]))
}

/** Average of the leaf class probabilities over all trees (same as sklearn's predict_proba). */
function predictProba(model, x) {
  const out = new Array(model.classes.length).fill(0)
  for (const t of model.trees) {
    let n = 0
    while (t.f[n] !== -1) n = x[t.f[n]] <= t.t[n] ? t.l[n] : t.r[n]
    for (const [c, q] of t.v[n]) out[c] += q / 1000
  }
  return out.map((s) => s / model.trees.length)
}

/** Plain-language reasons: compare the field's values with the crop's typical values in the training data. */
function explain(profile, input) {
  const diffs = NUM.map((f) => {
    const mean = profile.mean[DATA_KEY[f]]
    const sd = profile.std[DATA_KEY[f]] || 1
    const z = (Number(input[f]) - mean) / sd
    return { label: LABEL[f], z, fit: Math.exp(-0.5 * z * z) }
  }).sort((a, b) => b.fit - a.fit)
  return {
    supports: diffs.slice(0, 2).filter((d) => Math.abs(d.z) < 1.2).map((d) => d.label),
    limits: diffs
      .slice(-2)
      .filter((d) => Math.abs(d.z) > 1.5)
      .map((d) => ({ label: d.label, direction: d.z > 0 ? 'high' : 'low' })),
  }
}

/**
 * input: { n, p, k, ph, temperature, humidity, rainfall, zone }
 * returns the top 5 crops: [{ crop, season, probability, match, inZone, supports, limits, source }]
 */
export async function recommend(input, today = new Date()) {
  let loaded
  try {
    loaded = await loadModel()
  } catch {
    return fallbackRecommend(input)
  }
  const { model, meta } = loaded
  const proba = predictProba(model, featureVector(model.features, input, today))
  return model.classes
    .map((crop, i) => ({ crop, probability: proba[i] }))
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 5)
    .map(({ crop, probability }) => {
      const profile = meta.profiles[crop]
      return {
        crop,
        season: profile.season,
        probability,
        match: Math.round(probability * 100),
        inZone: (profile.zones[input.zone] ?? 0) >= 0.15,
        ...explain(profile, input),
        source: 'model',
      }
    })
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback: simple profile matching, used only if the model files fail to load.
// ─────────────────────────────────────────────────────────────────────────────
const FALLBACK = [
  { crop: 'Rice', season: 'Kharif', n: 85, p: 45, k: 40, ph: 7.3, temperature: 32, humidity: 62, rainfall: 90, zones: ['central', 'sub'] },
  { crop: 'Wheat', season: 'Rabi', n: 80, p: 46, k: 45, ph: 7.6, temperature: 19, humidity: 66, rainfall: 22, zones: ['central', 'sw', 'sub'] },
  { crop: 'Maize', season: 'Kharif', n: 79, p: 50, k: 25, ph: 6.9, temperature: 32, humidity: 51, rainfall: 51, zones: ['sub', 'central'] },
  { crop: 'Cotton', season: 'Kharif', n: 114, p: 45, k: 22, ph: 8.1, temperature: 30, humidity: 35, rainfall: 11, zones: ['sw'] },
  { crop: 'Sugarcane', season: 'Annual', n: 100, p: 30, k: 50, ph: 7.1, temperature: 18, humidity: 67, rainfall: 36, zones: ['sub', 'central'] },
  { crop: 'Mustard', season: 'Rabi', n: 60, p: 40, k: 30, ph: 7.9, temperature: 26, humidity: 62, rainfall: 62, zones: ['sw', 'central'] },
  { crop: 'Chickpea', season: 'Rabi', n: 35, p: 65, k: 80, ph: 7.6, temperature: 24, humidity: 62, rainfall: 42, zones: ['sw', 'sub'] },
  { crop: 'Moong', season: 'Zaid', n: 22, p: 47, k: 20, ph: 7.4, temperature: 25, humidity: 47, rainfall: 20, zones: ['central', 'sw'] },
  { crop: 'Potato', season: 'Rabi', n: 95, p: 60, k: 76, ph: 6.8, temperature: 25, humidity: 68, rainfall: 93, zones: ['central', 'sub'] },
  { crop: 'Sunflower', season: 'Spring', n: 61, p: 50, k: 40, ph: 7.3, temperature: 14, humidity: 75, rainfall: 23, zones: ['central', 'sub'] },
  { crop: 'Lentil', season: 'Rabi', n: 22, p: 65, k: 20, ph: 7.0, temperature: 22, humidity: 67, rainfall: 54, zones: ['sub', 'central'] },
  { crop: 'Barley', season: 'Rabi', n: 51, p: 35, k: 30, ph: 8.1, temperature: 23, humidity: 59, rainfall: 27, zones: ['sw', 'central'] },
]
const SCALE = { n: 15, p: 10, k: 10, ph: 0.45, temperature: 6, humidity: 14, rainfall: 45 }

function fallbackRecommend(input) {
  const scored = FALLBACK.map((c) => {
    const diffs = NUM.map((f) => {
      const z = (Number(input[f]) - c[f]) / SCALE[f]
      return { label: LABEL[f], z, fit: Math.exp(-0.5 * z * z) }
    })
    const inZone = c.zones.includes(input.zone)
    const score = Math.exp(-0.5 * (diffs.reduce((s, d) => s + d.z * d.z, 0) / diffs.length)) * (inZone ? 1 : 0.55)
    return { ...c, diffs, inZone, score }
  }).sort((a, b) => b.score - a.score)
  const total = scored.reduce((s, c) => s + c.score, 0) || 1
  return scored.slice(0, 5).map((c) => {
    const sorted = [...c.diffs].sort((a, b) => b.fit - a.fit)
    return {
      crop: c.crop,
      season: c.season,
      probability: c.score / total,
      match: Math.round(c.score * 100),
      inZone: c.inZone,
      supports: sorted.slice(0, 2).map((d) => d.label),
      limits: sorted.slice(-2).filter((d) => d.fit < 0.6).map((d) => ({ label: d.label, direction: d.z > 0 ? 'high' : 'low' })),
      source: 'fallback',
    }
  })
}
