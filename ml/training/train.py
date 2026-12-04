"""
Train and compare crop-recommendation models on datasets/punjab_crop_v2.csv,
then export the chosen model for the website (runs in the browser, no backend).

Outputs
  training/results/model_comparison.csv      5-fold CV + held-out test scores for every model
  training/results/metrics.json              same, plus the deployed model's per-crop report
  training/results/*.png                     plots for the report
  public/model/model.json  Random Forest trees (compact JSON)
  public/model/meta.json   features, crops, crop profiles, accuracy

Run (from the repo root):  python3 ml/training/train.py
"""

import json
import time
from datetime import date
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score, classification_report, confusion_matrix, f1_score, top_k_accuracy_score
from sklearn.model_selection import StratifiedKFold, cross_validate, learning_curve, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

SEED = 42
ML = Path(__file__).resolve().parents[1]          # repo/ml
DATA = ML / "datasets" / "punjab_crop_v2.csv"
RES = ML / "training" / "results"
WEB = ML.parent / "public" / "model"                # served by the website
RES.mkdir(parents=True, exist_ok=True)
WEB.mkdir(parents=True, exist_ok=True)

NUM = ["N", "P", "K", "ph", "temperature", "humidity", "rainfall"]
ZONES = ["central", "sub", "sw"]
SEASON = ["season_sin", "season_cos"]  # time of year (day of year on a circle), the site uses today's date
FEATURES = NUM + SEASON + [f"zone_{z}" for z in ZONES]
PRETTY = {"N": "Nitrogen", "P": "Phosphorus", "K": "Potassium", "ph": "Soil pH", "temperature": "Temperature",
          "humidity": "Humidity", "rainfall": "Rainfall (30 d)", "zone_central": "Zone: central",
          "zone_sub": "Zone: sub-mountain", "zone_sw": "Zone: south-west",
          "season_sin": "Time of year (sin)", "season_cos": "Time of year (cos)"}

# ------------------------------------------------------------------ data
df = pd.read_csv(DATA)
for z in ZONES:
    df[f"zone_{z}"] = (df["zone"] == z).astype(int)
doy = pd.to_datetime("2025-" + df["query_date"]).dt.dayofyear
df["season_sin"] = np.sin(2 * np.pi * doy / 365).round(4)
df["season_cos"] = np.cos(2 * np.pi * doy / 365).round(4)
X = df[FEATURES].to_numpy(dtype=float)
classes = sorted(df["label"].unique())
y = df["label"].map({c: i for i, c in enumerate(classes)}).to_numpy()

X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.15, stratify=y, random_state=SEED)
print(f"rows {len(df)}  train {len(X_tr)}  test {len(X_te)}  crops {len(classes)}")

# ------------------------------------------------------------------ models
MODELS = {
    "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(max_iter=3000)),
    "Naive Bayes": GaussianNB(),
    "k-Nearest Neighbours": make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=15, weights="distance")),
    "Decision Tree": DecisionTreeClassifier(max_depth=12, min_samples_leaf=3, random_state=SEED),
    "Support Vector Machine": make_pipeline(StandardScaler(), SVC(C=10, gamma="scale", probability=True, random_state=SEED)),
    "Random Forest": RandomForestClassifier(n_estimators=200, min_samples_leaf=2, n_jobs=-1, random_state=SEED),
    "Gradient Boosting": HistGradientBoostingClassifier(max_iter=300, learning_rate=0.08, random_state=SEED),
}

cv = StratifiedKFold(5, shuffle=True, random_state=SEED)
scoring = {"acc": "accuracy", "f1": "f1_macro", "top3": "top_k_accuracy"}
rows = []
for name, model in MODELS.items():
    t0 = time.time()
    s = cross_validate(model, X_tr, y_tr, cv=cv, scoring={"acc": "accuracy", "f1": "f1_macro",
                       "top3": lambda m, a, b: top_k_accuracy_score(b, m.predict_proba(a), k=3, labels=range(len(classes)))},
                       n_jobs=1)
    model.fit(X_tr, y_tr)
    t1 = time.time()
    proba = model.predict_proba(X_te)
    pred = proba.argmax(1)
    rows.append({
        "model": name,
        "cv_accuracy": s["test_acc"].mean(), "cv_accuracy_sd": s["test_acc"].std(),
        "cv_f1_macro": s["test_f1"].mean(), "cv_top3": s["test_top3"].mean(),
        "test_accuracy": accuracy_score(y_te, pred), "test_f1_macro": f1_score(y_te, pred, average="macro"),
        "test_top3": top_k_accuracy_score(y_te, proba, k=3, labels=range(len(classes))),
        "train_seconds": round(t1 - t0, 1),
    })
    print(f"{name:24s} cv {s['test_acc'].mean():.3f}  top3 {s['test_top3'].mean():.3f}  test {rows[-1]['test_accuracy']:.3f}")

comp = pd.DataFrame(rows).sort_values("cv_accuracy", ascending=False)
comp.round(4).to_csv(RES / "model_comparison.csv", index=False)

# ------------------------------------------------------------------ deployed model
# Random Forest, size-limited so it can be shipped to the browser.
# Tried 80/14/5 (2.2 MB, 81.4%), 60/12/10, 50/12/15, 40/10/15, 60/10/20: 40 trees, depth 10, leaf 15
# keeps top-3 accuracy at ~98% while the file shrinks ~6x, so that is what the site uses.
N_TREES, DEPTH, LEAF = 40, 10, 15
rf = RandomForestClassifier(n_estimators=N_TREES, max_depth=DEPTH, min_samples_leaf=LEAF, n_jobs=-1, random_state=SEED)
dep_cv = cross_validate(rf, X_tr, y_tr, cv=cv, scoring="accuracy")["test_score"].mean()
rf.fit(X_tr, y_tr)
proba = rf.predict_proba(X_te)
pred = proba.argmax(1)
dep = {
    "model": "Random Forest (deployed)", "trees": N_TREES, "max_depth": DEPTH, "min_samples_leaf": LEAF,
    "cv_accuracy": dep_cv,
    "test_accuracy": accuracy_score(y_te, pred), "test_f1_macro": f1_score(y_te, pred, average="macro"),
    "test_top3": top_k_accuracy_score(y_te, proba, k=3, labels=range(len(classes))),
    "test_precision_macro": precision_score(y_te, pred, average="macro"),
    "test_recall_macro": recall_score(y_te, pred, average="macro"),
}
print("deployed:", {k: round(v, 4) if isinstance(v, float) else v for k, v in dep.items()})
report = classification_report(y_te, pred, target_names=classes, output_dict=True)

# ------------------------------------------------------------------ plots
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.spines.top": False, "axes.spines.right": False})

# 1. model comparison
fig, ax = plt.subplots(figsize=(8, 4.6))
c2 = comp.sort_values("cv_accuracy")
yy = np.arange(len(c2))
ax.barh(yy - 0.2, c2["cv_accuracy"], 0.38, label="Accuracy (top-1)", color="#3F6B3A")
ax.barh(yy + 0.2, c2["cv_top3"], 0.38, label="Top-3 accuracy", color="#D8A23E")
ax.set_yticks(yy, c2["model"])
ax.set_xlim(0.4, 1.0)
ax.set_xlabel("5-fold cross-validation score")
for i, (a, b) in enumerate(zip(c2["cv_accuracy"], c2["cv_top3"])):
    ax.text(a + 0.005, i - 0.2, f"{a:.1%}", va="center", fontsize=8)
    ax.text(b + 0.005, i + 0.2, f"{b:.1%}", va="center", fontsize=8)
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.14), ncol=2, frameon=False)
ax.set_title("Model comparison (12,000 rows, 12 crops)")
fig.tight_layout(); fig.savefig(RES / "model_comparison.png", dpi=160); plt.close(fig)

# 2. confusion matrix (deployed model, normalised by true class)
cm = confusion_matrix(y_te, pred, normalize="true")
fig, ax = plt.subplots(figsize=(7.5, 6.5))
im = ax.imshow(cm, cmap="Greens", vmin=0, vmax=1)
ax.set_xticks(range(len(classes)), classes, rotation=45, ha="right")
ax.set_yticks(range(len(classes)), classes)
for i in range(len(classes)):
    for j in range(len(classes)):
        if cm[i, j] >= 0.02:
            ax.text(j, i, f"{cm[i, j]:.2f}", ha="center", va="center", fontsize=7, color="white" if cm[i, j] > 0.6 else "black")
ax.set_xlabel("Predicted crop"); ax.set_ylabel("True crop")
ax.set_title("Confusion matrix, Random Forest (held-out test set)")
fig.colorbar(im, fraction=0.046); fig.tight_layout(); fig.savefig(RES / "confusion_matrix.png", dpi=160); plt.close(fig)

# 3. feature importance (permutation on the test set)
pi = permutation_importance(rf, X_te, y_te, n_repeats=8, random_state=SEED, n_jobs=-1)
order = np.argsort(pi.importances_mean)
fig, ax = plt.subplots(figsize=(7, 4.2))
ax.barh([PRETTY[FEATURES[i]] for i in order], pi.importances_mean[order], xerr=pi.importances_std[order], color="#3F6B3A")
ax.set_xlabel("Drop in accuracy when the feature is shuffled")
ax.set_title("Which inputs matter most")
fig.tight_layout(); fig.savefig(RES / "feature_importance.png", dpi=160); plt.close(fig)

# 4. learning curve: how much data the model needs
sizes, tr_s, va_s = learning_curve(RandomForestClassifier(n_estimators=N_TREES, max_depth=DEPTH, min_samples_leaf=LEAF, n_jobs=-1, random_state=SEED),
                                   X_tr, y_tr, cv=cv, train_sizes=[0.03, 0.06, 0.12, 0.25, 0.5, 0.75, 1.0], n_jobs=1)
fig, ax = plt.subplots(figsize=(7, 4))
ax.plot(sizes, va_s.mean(1), "o-", color="#3F6B3A", label="Validation accuracy")
ax.fill_between(sizes, va_s.mean(1) - va_s.std(1), va_s.mean(1) + va_s.std(1), color="#3F6B3A", alpha=0.15)
ax.plot(sizes, tr_s.mean(1), "o--", color="#D8A23E", label="Training accuracy")
ax.set_xlabel("Training rows"); ax.set_ylabel("Accuracy"); ax.legend(frameon=False)
ax.set_title("Learning curve: accuracy levels off as data grows")
fig.tight_layout(); fig.savefig(RES / "learning_curve.png", dpi=160); plt.close(fig)
learning = [{"rows": int(s), "val_accuracy": round(float(v), 4)} for s, v in zip(sizes, va_s.mean(1))]

# ------------------------------------------------------------------ export for the browser
def export_tree(est):
    t = est.tree_
    feat, thr, left, right, val = [], [], [], [], []
    for n in range(t.node_count):
        if t.children_left[n] == -1:  # leaf
            p = t.value[n][0]
            p = p / p.sum()
            feat.append(-1); thr.append(0); left.append(-1); right.append(-1)
            val.append([[int(c), int(round(q * 1000))] for c, q in enumerate(p) if q >= 0.0005])
        else:
            feat.append(int(t.feature[n])); thr.append(round(float(t.threshold[n]), 4))
            left.append(int(t.children_left[n])); right.append(int(t.children_right[n])); val.append(0)
    return {"f": feat, "t": thr, "l": left, "r": right, "v": val}

model_json = {"type": "random_forest", "features": FEATURES, "classes": classes, "trees": [export_tree(e) for e in rf.estimators_]}
(WEB / "model.json").write_text(json.dumps(model_json, separators=(",", ":")))

# crop profiles from the training data, used by the site to explain each recommendation
profiles = {}
for c in classes:
    sub = df[df["label"] == c]
    profiles[c] = {
        "season": sub["season"].mode()[0],
        "mean": {f: round(float(sub[f].mean()), 2) for f in NUM},
        "std": {f: round(float(sub[f].std()), 2) for f in NUM},
        "zones": {z: round(float((sub["zone"] == z).mean()), 3) for z in ZONES},
    }

meta = {
    "version": f"rf-v2-{date.today().isoformat()}",
    "trained": date.today().isoformat(),
    "dataset": {"file": DATA.name, "rows": len(df), "crops": len(classes), "train_rows": len(X_tr), "test_rows": len(X_te), "synthetic": True},
    "features": FEATURES, "classes": classes,
    "deployed": {k: (round(v, 4) if isinstance(v, float) else v) for k, v in dep.items()},
    "comparison": [{k: (round(v, 4) if isinstance(v, float) else v) for k, v in r.items()} for r in comp.to_dict("records")],
    "learning_curve": learning,
    "profiles": profiles,
}
(WEB / "meta.json").write_text(json.dumps(meta, indent=1))
(RES / "metrics.json").write_text(json.dumps({**meta, "per_crop": report}, indent=1))

# sanity check: exported JSON reproduces sklearn's probabilities
def js_like_predict(m, x):
    out = np.zeros(len(m["classes"]))
    for tr in m["trees"]:
        n = 0
        while tr["f"][n] != -1:
            n = tr["l"][n] if x[tr["f"][n]] <= tr["t"][n] else tr["r"][n]
        for c, q in tr["v"][n]:
            out[c] += q / 1000
    return out / len(m["trees"])

agree = np.mean([js_like_predict(model_json, x).argmax() == p for x, p in zip(X_te[:500], pred[:500])])
size_kb = (WEB / "model.json").stat().st_size / 1024
print(f"export: {size_kb:.0f} KB, agrees with sklearn on {agree:.1%} of 500 test rows")
