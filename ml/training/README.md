# Crop model training

`python3 ml/training/train.py` (run from the repo root; about 1 minute on a laptop) does everything:

1. Loads `ml/datasets/punjab_crop_v2.csv`, adds zone one-hot columns and the time of year (day of year as sin/cos).
2. Splits 85% train / 15% test (stratified).
3. Compares 7 algorithms with 5-fold cross-validation: Logistic Regression, Naive Bayes, k-NN, Decision Tree, SVM, Random Forest, Gradient Boosting.
4. Trains the deployed model: Random Forest, 40 trees, max depth 10, min 15 samples per leaf (kept small so it loads fast in the browser).
5. Saves plots and metrics to `ml/training/results/`, and exports the model to `public/model/` (`model.json` trees + `meta.json` accuracy, crop profiles).
6. Checks that the exported JSON gives the same predictions as scikit-learn.

## Results (12,000 rows, 12 crops)

| Model | 5-fold CV accuracy | Top-3 accuracy |
|---|---|---|
| **Random Forest** | **92.2%** | 99.9% |
| Gradient Boosting | 91.6% | 99.8% |
| Logistic Regression | 91.5% | 99.9% |
| SVM (RBF) | 91.1% | 99.8% |
| k-Nearest Neighbours | 89.6% | 99.6% |
| Decision Tree | 89.1% | 96.9% |
| Naive Bayes | 82.6% | 99.5% |

**Deployed model (compact Random Forest), held-out test set of 1,800 rows:** accuracy 90.8%, macro F1 90.7%, macro precision 90.8%, macro recall 90.8%, top-3 accuracy 99.9%. File size 311 KB (about 90 KB compressed).

Weakest crops: Mustard (F1 0.67) and Barley (0.75), which are confused with each other. Both are rabi crops sown in Oct–Nov on similar alkaline soils. Moong, Chickpea, Lentil, Sugarcane and Cotton are above 0.98.

Before the time-of-year feature was added, accuracy was about 82% and wheat was often confused with sugarcane and sunflower (similar cool-season weather). Adding the date, which the website always knows, fixed this.

## Plots (`results/`)

- `model_comparison.png`: accuracy and top-3 accuracy for all 7 models
- `confusion_matrix.png`: which crops get confused
- `feature_importance.png`: which inputs matter most (permutation importance)
- `learning_curve.png`: accuracy vs number of training rows (levels off around 6,000)

## Swapping in another model

Any model can be used by the website if it is exported in the same `model.json` format (random forest trees) or if `src/lib/engine.js` `predictProba()` is adapted. Keep `meta.json`'s `features` order identical to the vector built in `featureVector()`.
