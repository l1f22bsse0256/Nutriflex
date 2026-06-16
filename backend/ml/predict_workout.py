"""
Multi-output workout ML inference.
Input JSON on stdin → full structure + workoutWeek + workout on stdout.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import joblib
import numpy as np
import pandas as pd

from workout_labels import TARGET_FIELDS
from workout_structure import build_workout_week, find_nearest_row

ROOT = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT / "models" / "workout_mo.joblib"
DATA_PATH = ROOT / "data" / "gym-recommendations.json"

CAT_FEATURES = ["sex", "hypertension", "diabetes", "level", "fitnessGoal"]
NUM_FEATURES = ["age", "height", "weight", "bmi"]
FEATURES = CAT_FEATURES + NUM_FEATURES

_BUNDLE = None
_DATASET = None


def warm_cache() -> None:
    """Load model + dataset once (called at worker startup)."""
    global _BUNDLE, _DATASET
    if _BUNDLE is None:
        _BUNDLE = _load_bundle_from_disk()
    if _DATASET is None:
        _DATASET = _load_dataset_from_disk()


def _load_bundle_from_disk():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model not found: {MODEL_PATH}. Run: cd backend && npm run train-ml"
        )
    return joblib.load(MODEL_PATH)


def _load_dataset_from_disk() -> list[dict]:
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


def load_bundle():
    if _BUNDLE is None:
        warm_cache()
    return _BUNDLE


def load_dataset() -> list[dict]:
    if _DATASET is None:
        warm_cache()
    return _DATASET


def normalize_height(height: float) -> float:
    h = float(height)
    return round(h / 100.0, 4) if h > 3 else h


def compute_field_confidence(pipeline, X, field_idx: int) -> float:
    """Per-field confidence from underlying RandomForest estimators."""
    est = pipeline.named_steps["classifier"].estimators_[field_idx]
    preprocessor = pipeline.named_steps["preprocessor"]
    X_t = preprocessor.transform(X)
    proba = est.predict_proba(X_t)[0]
    return float(proba.max())


def predict(payload: dict) -> dict:
    bundle = load_bundle()
    pipeline = bundle["pipeline"]
    encoders: dict = bundle["output_encoders"]

    row = {
        "sex": "Female" if payload.get("sex") == "Female" else "Male",
        "age": float(payload["age"]),
        "height": normalize_height(payload["height"]),
        "weight": float(payload["weight"]),
        "hypertension": "Yes" if payload.get("hypertension") == "Yes" else "No",
        "diabetes": "Yes" if payload.get("diabetes") == "Yes" else "No",
        "bmi": float(payload["bmi"]),
        "level": str(payload["level"]),
        "fitnessGoal": str(payload["fitnessGoal"]),
    }
    X = pd.DataFrame([row])[FEATURES]
    y_pred = pipeline.predict(X)
    y_pred = np.asarray(y_pred)[0]

    structure = {}
    field_confidence = {}
    confidences = []
    for i, field in enumerate(TARGET_FIELDS):
        value = str(encoders[field].inverse_transform([int(y_pred[i])])[0])
        structure[field] = value
        fc = compute_field_confidence(pipeline, X, i)
        field_confidence[field] = round(fc, 4)
        confidences.append(fc)

    overall_confidence = round(float(np.mean(confidences)), 4)

    profile = {"age": row["age"], "bmi": row["bmi"]}
    dataset = load_dataset()
    nearest = find_nearest_row(dataset, structure, profile) or dataset[0]

    raw_exercises = nearest.get("exercises") or ""
    equipment = nearest.get("equipment") or "Gym basics"
    diet_plan = nearest.get("diet") or ""
    recommendation = nearest.get("recommendation") or ""

    day_index = int(payload.get("dayIndex") or 0)
    built = build_workout_week(
        structure,
        raw_exercises=raw_exercises,
        equipment=equipment,
        active_day_index=day_index,
    )

    return {
        "model": bundle.get("model_type", "MultiOutputClassifier(RandomForestClassifier)"),
        "confidence": overall_confidence,
        "structure": structure,
        "fieldConfidence": field_confidence,
        "workoutWeek": built["workoutWeek"],
        "workout": built["workout"],
        "diet": {"plan": diet_plan, "recommendation": recommendation},
        "nearestRow": {
            "fitnessType": nearest.get("fitnessType"),
            "exercises": raw_exercises,
            "equipment": equipment,
        },
    }


def main() -> int:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        if not payload:
            print(json.dumps({"error": "Empty input"}))
            return 1
        result = predict(payload)
        print(json.dumps(result))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}))
        return 1


if __name__ == "__main__":
    sys.exit(main())
