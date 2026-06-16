"""
Train multi-output RandomForest workout recommender.
Targets: workoutType, intensity, split, daysPerWeek, focus, calorieBurnLevel
Run: cd backend && npm run train-ml
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.multioutput import MultiOutputClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler

from workout_labels import TARGET_FIELDS, label_dataframe

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "gym-recommendations.json"
MODEL_PATH = ROOT / "models" / "workout_mo.joblib"
METRICS_PATH = ROOT / "models" / "workout_mo_metrics.json"

CAT_FEATURES = ["sex", "hypertension", "diabetes", "level", "fitnessGoal"]
NUM_FEATURES = ["age", "height", "weight", "bmi"]
FEATURES = CAT_FEATURES + NUM_FEATURES


def load_dataset() -> pd.DataFrame:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Dataset not found: {DATA_PATH}. Run: npm run import-data")
    rows = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    return pd.DataFrame(rows)


def build_pipeline() -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                CAT_FEATURES,
            ),
            ("num", StandardScaler(), NUM_FEATURES),
        ]
    )
    base = RandomForestClassifier(
        n_estimators=100,
        random_state=42,
        class_weight="balanced",
        n_jobs=-1,
    )
    return Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", MultiOutputClassifier(base)),
        ]
    )


def encode_targets(y_df: pd.DataFrame) -> tuple[np.ndarray, dict[str, LabelEncoder]]:
    encoders: dict[str, LabelEncoder] = {}
    cols = []
    for field in TARGET_FIELDS:
        le = LabelEncoder()
        cols.append(le.fit_transform(y_df[field].astype(str)))
        encoders[field] = le
    return np.column_stack(cols), encoders


def decode_targets(y_encoded: np.ndarray, encoders: dict[str, LabelEncoder]) -> pd.DataFrame:
    data = {}
    for i, field in enumerate(TARGET_FIELDS):
        data[field] = encoders[field].inverse_transform(y_encoded[:, i].astype(int))
    return pd.DataFrame(data)


def per_field_metrics(y_true: np.ndarray, y_pred: np.ndarray, encoders: dict[str, LabelEncoder]) -> dict:
    out = {}
    for i, field in enumerate(TARGET_FIELDS):
        acc = accuracy_score(y_true[:, i], y_pred[:, i])
        f1 = f1_score(y_true[:, i], y_pred[:, i], average="weighted")
        out[field] = {"accuracy": round(float(acc), 6), "f1": round(float(f1), 6)}
    return out


def main() -> int:
    df = load_dataset()
    y_df = label_dataframe(df)
    X = df[FEATURES]
    y, output_encoders = encode_targets(y_df)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y[:, 0]
    )

    pipeline = build_pipeline()
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    y_pred = np.asarray(y_pred)

    # Exact match on all 6 fields
    exact = float(np.mean(np.all(y_pred == y_test, axis=1)))
    avg_acc = float(np.mean([accuracy_score(y_test[:, i], y_pred[:, i]) for i in range(len(TARGET_FIELDS))]))
    avg_f1 = float(np.mean([f1_score(y_test[:, i], y_pred[:, i], average="weighted") for i in range(len(TARGET_FIELDS))]))
    field_metrics = per_field_metrics(y_test, y_pred, output_encoders)

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    bundle = {
        "pipeline": pipeline,
        "output_encoders": output_encoders,
        "features": FEATURES,
        "target_fields": TARGET_FIELDS,
        "cat_features": CAT_FEATURES,
        "num_features": NUM_FEATURES,
        "model_type": "MultiOutputClassifier(RandomForestClassifier)",
    }
    joblib.dump(bundle, MODEL_PATH)

    metrics = {
        "model": "MultiOutputClassifier(RandomForestClassifier)",
        "exact_match_all_fields": round(exact, 6),
        "avg_accuracy": round(avg_acc, 6),
        "avg_f1_score": round(avg_f1, 6),
        "field_metrics": field_metrics,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "target_fields": TARGET_FIELDS,
    }
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print(f"Model saved -> {MODEL_PATH}")
    print(f"Metrics saved -> {METRICS_PATH}")
    print(f"EXACT MATCH (all 6 fields): {exact:.4f}")
    print(f"AVG ACCURACY: {avg_acc:.4f}")
    print(f"AVG F1 SCORE: {avg_f1:.4f}")
    for field in TARGET_FIELDS:
        fm = field_metrics[field]
        print(f"  {field}: acc={fm['accuracy']:.4f} f1={fm['f1']:.4f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
