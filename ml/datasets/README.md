# Data card: Punjab crop dataset v2

**File:** `punjab_crop_v2.csv` · **Generator:** `tools/make_dataset_v2.py` (seed 2026, re-runnable: `python3 ml/datasets/tools/make_dataset_v2.py`)
**Rows:** 12,000 (1,000 per crop) · **Crops (12):** Rice, Wheat, Maize, Cotton, Sugarcane, Mustard, Chickpea, Moong, Potato, Sunflower, Lentil, Barley

> **This dataset is synthetic.** It was generated from published agronomic guidelines and climate normals, not collected from farms. It is meant to build and test the full pipeline (data → model → website). Replace it with real soil-health-card / field records when available; the training script and website do not need to change.

## Columns

| Column | Meaning | Unit / values |
|---|---|---|
| district | Punjab district (from the website's district list) | text |
| zone | Agro-climatic zone | `central`, `sub` (sub-mountain), `sw` (south-western) |
| zone_name | Readable zone name | text |
| query_date | Day the farmer uses the advisor | `MM-DD` |
| season | Crop season | Kharif, Rabi, Zaid, Spring, Annual |
| N, P, K | Soil nitrogen, phosphorus, potassium | soil-test ratio scale, same as the website form (N 0–140, P 5–145, K 5–205) |
| ph | Soil pH | 3.5–9.9 |
| temperature | Air temperature at query time | °C |
| humidity | Relative humidity at query time | % |
| rainfall | Total rain over the previous 30 days | mm |
| label | Recommended crop (target) | one of the 12 crops |
| source | Provenance tag | `synthetic-v2` |

The weather columns deliberately match what the website fetches live from Open-Meteo (current temperature and humidity, 30-day rainfall), so the model sees the same kind of input in training and in use.

## How it was generated

1. **Soil.** Each crop has a typical soil-test profile (normal distribution per nutrient and pH), loosely based on PAU package-of-practices nutrient needs and the alkaline alluvial soils of Punjab (pH ~7–8.5). pH is shifted up in the south-west and down in the sub-mountain zone.
2. **Zone.** Each crop is assigned to zones in proportion to where it is commonly grown (e.g. cotton 85% south-west; potato 70% central plain).
3. **Date and weather.** A query date is drawn from 3 weeks before the crop's sowing window to the end of its late-sowing window (same calendar as `src/data/calendar.js`). Temperature, humidity and 30-day rain come from monthly Punjab climate normals for that date, adjusted per zone (sub-mountain wetter and cooler, south-west drier and hotter), with day-to-day noise. Rainfall uses a gamma distribution, so dry spells and heavy spells both occur.
4. **Realism.** 5% of rows get double noise ("unusual fields"), and crops sown in the same season with similar soils overlap (wheat / barley / mustard, chickpea / lentil), so the task is not trivially separable.

## Known limitations

- Synthetic: the model can only learn the patterns written into the generator. Accuracy figures show the pipeline works, not real-world accuracy.
- One label per row: in reality several crops can suit the same field, so the website shows a ranked shortlist (top-3 accuracy is the more relevant metric).
- Climate normals are for a Ludhiana-type central plain with simple zone offsets, not station-level data.
- No irrigation, previous crop, market price or soil texture information.

## Other files here

- `punjab_crop_sample.csv`: first 1,200-row sample (v1, superseded).
- `Crop_recommendation.csv` (not in git, download from Kaggle): public Kaggle crop-recommendation dataset (2,200 rows, 22 crops, all-India), used only as a reference for value ranges.
- `Crop and fertilizer dataset.csv` (not in git): public dataset for western Maharashtra (4,513 rows), reference only.
