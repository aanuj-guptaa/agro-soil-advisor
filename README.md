# Agro Soil Advisor (website)

Region-aware crop recommendation for Punjab. React + Tailwind CSS + Vite, with Framer Motion and Lenis for animation.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Pages

- `/`: landing page (problem, agro-climatic zones, how it works, soil health, model and data, team)
- `/advisor`: the 3-step tool: district → soil and weather → ranked crops

## Model and data (`ml/`)

The crop recommendations come from a Random Forest trained on a synthetic Punjab dataset. It runs entirely in the
browser; there is no backend.

```bash
python3 ml/datasets/tools/make_dataset_v2.py   # regenerate ml/datasets/punjab_crop_v2.csv (12,000 rows, 12 crops)
python3 ml/training/train.py                   # compare 7 models, write plots + metrics, export public/model/*.json
```

| What | Where |
|---|---|
| Dataset + data card (how it was generated, limitations) | `ml/datasets/punjab_crop_v2.csv`, `ml/datasets/README.md` |
| Training, model comparison, results summary | `ml/training/train.py`, `ml/training/README.md` |
| Plots and metrics (comparison, confusion matrix, feature importance, learning curve) | `ml/training/results/` |
| Exported model used by the site (trees + accuracy, crop profiles) | `public/model/model.json`, `public/model/meta.json` |
| In-browser inference and explanations | `src/lib/engine.js` |

Deployed model: 40-tree Random Forest, 90.8% accuracy and 99.9% top-3 accuracy on a held-out test set of 1,800 rows
(5-fold CV over 7 algorithms in `ml/training/README.md`). The dataset is synthetic, so these figures show the pipeline
works, not real-world accuracy. To use a better model or real data, re-run the two scripts above, or export any
random forest in the same `model.json` format; the site picks it up without code changes.

Inputs: soil N, P, K, pH (from the form), live temperature, humidity and 30-day rainfall (Open-Meteo), the district's
agro-climatic zone, and the time of year.

## Live data

Weather comes from Open-Meteo (free, no API key): current temperature and humidity plus the last 30 days of rain
(`src/lib/weather.js`). If it fails or times out, the form switches to manual entry.
