import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import mean_absolute_error, r2_score

from xgboost import XGBRegressor


# =========================
# 1. LOAD DATA
# =========================
df = pd.read_csv("dataset.csv")

print("Dataset shape:", df.shape)


# =========================
# 2. FEATURE ENGINEERING (IMPORTANT)
# =========================

# Avoid division by zero
df["stress_per_intensity"] = df["avgStress"] / (df["intensity"] + 1)

# Derived behavioral feature
df["stress_gap"] = df["peakStress"] - df["avgStress"]

# Normalize readiness influence
df["readiness_scaled"] = df["readiness"] / 5.0


# =========================
# 3. ENCODE CATEGORICAL DATA
# =========================

le_tech = LabelEncoder()
le_scen = LabelEncoder()

df["technique"] = le_tech.fit_transform(df["technique"])
df["scenario"] = le_scen.fit_transform(df["scenario"])


# =========================
# 4. FEATURES & TARGET
# =========================

X = df.drop("target", axis=1)
y = df["target"]


# =========================
# 5. TRAIN / TEST SPLIT
# =========================

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)


# =========================
# 6. MODEL (OPTIMIZED)
# =========================

model = XGBRegressor(
    n_estimators=300,
    max_depth=6,
    learning_rate=0.05,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42
)

model.fit(X_train, y_train)


# =========================
# 7. EVALUATION
# =========================

y_pred = model.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print("\nModel Performance:")
print("MAE:", round(mae, 2))
print("R2 Score:", round(r2, 3))


# =========================
# 8. FEATURE IMPORTANCE
# =========================

importance = model.feature_importances_
features = X.columns

print("\nFeature Importance:")
for f, imp in sorted(zip(features, importance), key=lambda x: -x[1]):
    print(f"{f}: {round(imp, 3)}")


# =========================
# 9. SAVE MODEL + ENCODERS
# =========================

joblib.dump(model, "model.pkl")
joblib.dump(le_tech, "le_tech.pkl")
joblib.dump(le_scen, "le_scen.pkl")

print("\nModel and encoders saved successfully!")