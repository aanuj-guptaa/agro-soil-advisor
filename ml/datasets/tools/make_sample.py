"""Generate a synthetic, Punjab-flavoured crop recommendation dataset.

SAMPLE DATA ONLY: values are drawn from hand-set ranges per crop and zone,
not from field measurements. Same columns as the Kaggle set, plus
district / zone / season. Run: python3 make_sample.py  (seeded, reproducible)
"""
import csv, random, os

random.seed(42)
ROWS_PER_CROP = 100

ZONES = {
    "Sub-mountainous": ["Pathankot", "Gurdaspur", "Hoshiarpur", "SBS Nagar", "Rupnagar", "SAS Nagar"],
    "Central plain": ["Amritsar", "Tarn Taran", "Kapurthala", "Jalandhar", "Moga", "Ludhiana",
                      "Fatehgarh Sahib", "Barnala", "Malerkotla", "Patiala", "Sangrur"],
    "South-western": ["Ferozepur", "Faridkot", "Fazilka", "Sri Muktsar Sahib", "Bathinda", "Mansa"],
}
# zone shifts: (rain multiplier, temp offset, pH offset, K offset)
ZONE_FX = {"Sub-mountainous": (1.35, -1.5, -0.4, 8), "Central plain": (1.0, 0, 0, 0),
           "South-western": (0.6, 1.8, 0.5, -10)}

# crop: season, zone weights (sub, central, sw), N, P, K, temp C, humidity %, pH, seasonal rain mm
CROPS = {
    "wheat":     ("Rabi",   (3, 5, 3), (100, 140), (45, 65), (30, 50), (12, 22), (50, 70), (6.5, 8.0), (60, 150)),
    "rice":      ("Kharif", (2, 6, 1), (90, 130),  (35, 55), (35, 50), (26, 34), (75, 90), (6.0, 7.5), (500, 900)),
    "maize":     ("Kharif", (6, 3, 1), (80, 120),  (40, 60), (30, 50), (24, 32), (60, 80), (5.8, 7.2), (400, 700)),
    "cotton":    ("Kharif", (0, 1, 8), (100, 140), (35, 55), (15, 30), (28, 38), (45, 65), (7.0, 8.4), (200, 400)),
    "sugarcane": ("Kharif", (5, 4, 1), (110, 150), (50, 70), (40, 60), (24, 33), (65, 85), (6.2, 7.6), (650, 1100)),
    "potato":    ("Rabi",   (2, 6, 1), (110, 150), (60, 90), (80, 130), (14, 22), (60, 80), (5.6, 7.0), (40, 120)),
    "mustard":   ("Rabi",   (1, 3, 6), (60, 90),   (30, 45), (15, 30), (12, 24), (40, 60), (7.0, 8.4), (40, 120)),
    "mungbean":  ("Kharif", (1, 3, 5), (15, 35),   (35, 55), (15, 30), (27, 36), (55, 75), (6.5, 7.8), (250, 450)),
    "chickpea":  ("Rabi",   (1, 2, 6), (15, 35),   (50, 75), (15, 30), (15, 25), (35, 55), (6.6, 8.0), (40, 100)),
    "barley":    ("Rabi",   (1, 2, 6), (50, 80),   (25, 40), (20, 35), (12, 22), (40, 60), (7.2, 8.6), (40, 110)),
    "bajra":     ("Kharif", (0, 1, 8), (40, 70),   (20, 35), (15, 30), (28, 38), (40, 60), (7.0, 8.5), (150, 350)),
    "groundnut": ("Kharif", (2, 2, 5), (15, 30),   (40, 60), (25, 45), (26, 35), (50, 70), (6.0, 7.5), (300, 550)),
}

def tri(lo, hi):
    """Triangular draw centred in the range, so values cluster but overlap neighbours."""
    return random.triangular(lo - (hi - lo) * 0.1, hi + (hi - lo) * 0.1)

rows = []
for crop, (season, wts, n, p, k, t, h, ph, rain) in CROPS.items():
    zones = random.choices(list(ZONES), weights=wts, k=ROWS_PER_CROP)
    for z in zones:
        rm, to, po, ko = ZONE_FX[z]
        rows.append({
            "district": random.choice(ZONES[z]), "zone": z, "season": season,
            "N": max(0, round(tri(*n))), "P": max(5, round(tri(*p))), "K": max(5, round(tri(*k) + ko)),
            "temperature": round(tri(*t) + to, 2), "humidity": round(min(98, max(15, tri(*h))), 2),
            "ph": round(min(9.5, max(4.5, tri(*ph) + po * 0.5)), 2),
            "rainfall": round(max(10, tri(*rain) * (rm if season == "Kharif" else (rm + 1) / 2)), 2),
            "label": crop,
        })
random.shuffle(rows)
out = os.path.join(os.path.dirname(__file__), "..", "punjab_crop_sample.csv")
with open(out, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0]))
    w.writeheader(); w.writerows(rows)
print(f"wrote {len(rows)} rows -> {os.path.abspath(out)}")
