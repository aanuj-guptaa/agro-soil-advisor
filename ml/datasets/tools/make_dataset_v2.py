"""
Punjab crop recommendation dataset, v2 (synthetic, ~12,000 rows).

Each row simulates one farmer using the advisor around the time a crop should be sown:
  - soil test values (N, P, K on the soil-health "ratio" scale used by the website form, and pH),
  - the weather the website would fetch at that moment (current temperature and humidity,
    total rainfall over the previous 30 days),
  - the district / agro-climatic zone,
  - the crop that suits that field and season (label).

How values are generated
  Soil:     per-crop normal distributions (typical soil-test levels for fields where the crop
            does well), plus a zone shift for pH (south-west soils are more alkaline,
            sub-mountain soils less). Ranges are loosely informed by PAU package-of-practices
            nutrient needs and by Punjab soil surveys (alkaline alluvial soils, pH 7-8.5).
  Weather:  a query date is drawn from 3 weeks before the crop's sowing window to the end of
            its late-sowing window (calendar mirrors src/data/calendar.js on the website).
            Temperature / humidity / 30-day rain come from monthly Punjab climate normals
            (Ludhiana-type central plain), adjusted per zone, with day-to-day noise.
  Realism:  5% of rows get doubled noise ("unusual field"), crops with similar seasons overlap
            (wheat / barley / mustard, chickpea / lentil), so the task is not trivially separable.

Run:  python3 make_dataset_v2.py  -> ../punjab_crop_v2.csv
"""

import csv
import datetime as dt
import math
import random
import re
from pathlib import Path

SEED = 2026
ROWS_PER_CROP = 1000
HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "punjab_crop_v2.csv"
REGIONS = HERE.parents[2] / "src" / "data" / "regions.js"  # repo/src/data/regions.js

rng = random.Random(SEED)

# ---------------------------------------------------------------- climate normals
# month: (mean temperature °C, mean relative humidity %, monthly rainfall mm)  central plain
CLIMATE = {
    1: (13.0, 76, 25), 2: (16.0, 68, 30), 3: (21.0, 58, 25), 4: (27.5, 40, 12),
    5: (32.0, 35, 15), 6: (33.0, 50, 75), 7: (31.0, 75, 210), 8: (30.0, 80, 190),
    9: (29.0, 72, 100), 10: (25.0, 62, 12), 11: (19.0, 65, 5), 12: (14.0, 72, 12),
}
# zone adjustments: temperature offset, humidity offset, rainfall multiplier, pH shift
ZONE_ADJ = {
    "sub": (-1.2, +6, 1.55, -0.45),
    "central": (0.0, 0, 1.0, 0.0),
    "sw": (+1.2, -8, 0.55, +0.35),
}
ZONE_NAME = {"sub": "Sub-mountain undulating", "central": "Central plain", "sw": "South-western arid"}

# ---------------------------------------------------------------- crop profiles
# soil: (mean, sd) for N, P, K, pH;  zones: share of rows per zone;  sow window + late date (month, day)
CROPS = {
    "Rice":      dict(N=(85, 15), P=(45, 10), K=(40, 8),  pH=(7.4, .40), zones=dict(central=.6, sub=.3, sw=.1),  sow=((6, 15), (7, 15)), late=(7, 31), season="Kharif"),
    "Wheat":     dict(N=(80, 15), P=(45, 10), K=(45, 10), pH=(7.6, .40), zones=dict(central=.5, sw=.3, sub=.2),  sow=((10, 25), (11, 20)), late=(12, 31), season="Rabi"),
    "Maize":     dict(N=(78, 15), P=(50, 10), K=(25, 7),  pH=(7.0, .40), zones=dict(sub=.5, central=.4, sw=.1),  sow=((5, 25), (6, 30)), late=(7, 10), season="Kharif"),
    "Cotton":    dict(N=(115, 15), P=(45, 10), K=(22, 6), pH=(7.9, .35), zones=dict(sw=.85, central=.15),         sow=((4, 15), (5, 15)), late=(5, 31), season="Kharif"),
    "Sugarcane": dict(N=(100, 15), P=(30, 8), K=(50, 10), pH=(7.2, .40), zones=dict(sub=.5, central=.5),          sow=((2, 15), (3, 31)), late=None, season="Annual"),
    "Mustard":   dict(N=(60, 12), P=(40, 8),  K=(30, 7),  pH=(7.8, .35), zones=dict(sw=.5, central=.4, sub=.1),  sow=((10, 1), (10, 31)), late=(11, 15), season="Rabi"),
    "Chickpea":  dict(N=(35, 10), P=(65, 10), K=(80, 8),  pH=(7.5, .40), zones=dict(sw=.6, sub=.25, central=.15), sow=((10, 10), (11, 10)), late=(11, 25), season="Rabi"),
    "Moong":     dict(N=(22, 7),  P=(47, 8),  K=(20, 5),  pH=(7.3, .40), zones=dict(central=.5, sw=.4, sub=.1),  sow=((3, 20), (4, 15)), late=(4, 30), season="Zaid"),
    "Potato":    dict(N=(95, 15), P=(60, 10), K=(75, 12), pH=(6.9, .40), zones=dict(central=.7, sub=.3),          sow=((9, 25), (10, 25)), late=(11, 10), season="Rabi"),
    "Sunflower": dict(N=(60, 12), P=(50, 10), K=(40, 8),  pH=(7.4, .40), zones=dict(central=.6, sub=.3, sw=.1),  sow=((1, 15), (2, 15)), late=None, season="Spring"),
    "Lentil":    dict(N=(22, 7),  P=(65, 10), K=(20, 5),  pH=(7.1, .40), zones=dict(sub=.6, central=.3, sw=.1),  sow=((10, 15), (11, 15)), late=(11, 30), season="Rabi"),
    "Barley":    dict(N=(50, 12), P=(35, 8),  K=(30, 7),  pH=(8.0, .35), zones=dict(sw=.7, central=.3),          sow=((10, 15), (11, 15)), late=(11, 30), season="Rabi"),
}

LIMITS = dict(N=(0, 140), P=(5, 145), K=(5, 205), pH=(3.5, 9.9))  # website form limits


def load_districts():
    text = REGIONS.read_text()
    out = {"sub": [], "central": [], "sw": []}
    for m in re.finditer(r"name: '([^']+)'.*?zone: '(\w+)'.*?lat: ([\d.]+), lon: ([\d.]+)", text):
        out[m.group(2)].append((m.group(1), float(m.group(3)), float(m.group(4))))
    assert all(out.values()), "could not read districts from regions.js"
    return out


def climate_on(day: dt.date):
    """Linearly interpolated climate normals for a calendar day (mid-month anchors)."""
    m = day.month
    frac = (day.day - 15) / 30.0
    other = m + 1 if frac >= 0 else m - 1
    other = 12 if other == 0 else 1 if other == 13 else other
    w = abs(frac)
    a, b = CLIMATE[m], CLIMATE[other]
    return tuple(a[i] * (1 - w) + b[i] * w for i in range(3))


def rain_last_30(day: dt.date, mult: float):
    """Total rain over the 30 days before `day`: climate expectation, very noisy (gamma)."""
    expected = sum(climate_on(day - dt.timedelta(days=k))[2] / 30.0 for k in range(1, 31)) * mult
    shape = 1.6
    return rng.gammavariate(shape, max(expected, 0.5) / shape)


def query_date(sow, late):
    (sm, sd), (em, ed) = sow
    year = 2025
    start = dt.date(year, sm, sd) - dt.timedelta(days=21)
    end_m, end_d = late if late else (em, ed)
    end = dt.date(year, end_m, end_d)
    if end < start:
        end = dt.date(year + 1, end_m, end_d)
    return start + dt.timedelta(days=rng.randint(0, (end - start).days))


def clip(v, lo, hi):
    return max(lo, min(hi, v))


def make_rows():
    districts = load_districts()
    rows = []
    for crop, c in CROPS.items():
        zones = list(c["zones"])
        weights = [c["zones"][z] for z in zones]
        for _ in range(ROWS_PER_CROP):
            noisy = rng.random() < 0.05
            k = 2.0 if noisy else 1.0
            zone = rng.choices(zones, weights)[0]
            district, lat, lon = rng.choice(districts[zone])
            t_off, h_off, r_mult, ph_shift = ZONE_ADJ[zone]

            day = query_date(c["sow"], c["late"])
            t_mean, h_mean, _ = climate_on(day)
            temperature = rng.gauss(t_mean + t_off, 3.5 * k)
            humidity = clip(rng.gauss(h_mean + h_off, 10 * k), 12, 100)
            rainfall = clip(rain_last_30(day, r_mult) * (rng.uniform(0.5, 1.8) if noisy else 1), 0, 600)

            soil = {f: rng.gauss(c[f][0], c[f][1] * k) for f in ("N", "P", "K", "pH")}
            soil["pH"] += ph_shift * 0.6
            rows.append({
                "district": district,
                "zone": zone,
                "zone_name": ZONE_NAME[zone],
                "query_date": day.strftime("%m-%d"),
                "season": c["season"],
                "N": round(clip(soil["N"], *LIMITS["N"])),
                "P": round(clip(soil["P"], *LIMITS["P"])),
                "K": round(clip(soil["K"], *LIMITS["K"])),
                "ph": round(clip(soil["pH"], *LIMITS["pH"]), 2),
                "temperature": round(temperature, 1),
                "humidity": round(humidity),
                "rainfall": round(rainfall),
                "label": crop,
                "source": "synthetic-v2",
            })
    rng.shuffle(rows)
    return rows


if __name__ == "__main__":
    rows = make_rows()
    with OUT.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f"wrote {len(rows)} rows to {OUT}")
