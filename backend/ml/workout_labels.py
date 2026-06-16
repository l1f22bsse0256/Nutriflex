"""
Derive structured workout labels from gym-recommendations.json rows.
Used only for training targets — not for runtime rule-based inference.
"""
from __future__ import annotations

CARDIO_KEYWORDS = ("walk", "cycl", "swim", "run", "danc", "yoga")


def normalize_exercises_key(exercises: str) -> str:
    return " ".join(str(exercises or "").lower().split())


def row_workout_type(row: dict) -> str:
    ft = row.get("fitnessType") or ""
    if ft == "Cardio Fitness":
        return "cardio"
    ex = normalize_exercises_key(row.get("exercises", ""))
    if any(k in ex for k in CARDIO_KEYWORDS) and "squat" not in ex and "deadlift" not in ex:
        return "cardio"
    return "strength"


def row_intensity(row: dict) -> str:
    if row.get("hypertension") == "Yes" or row.get("diabetes") == "Yes":
        return "low"
    level = row.get("level") or "Normal"
    age = float(row.get("age") or 30)
    if level == "Obese" or age >= 55:
        return "low"
    if level in ("Overweight",) or age >= 45:
        return "moderate"
    return "high"


def row_split(row: dict) -> str:
    wt = row_workout_type(row)
    if wt == "cardio":
        return "cardio_only"
    goal = row.get("fitnessGoal") or ""
    if goal == "Weight Gain":
        return "push_pull_legs"
    if goal == "Weight Loss":
        return "full_body"
    return "upper_lower"


def row_days_per_week(row: dict) -> str:
    goal = row.get("fitnessGoal") or ""
    level = row.get("level") or "Normal"
    if row.get("hypertension") == "Yes" or row.get("diabetes") == "Yes":
        return "3"
    if goal == "Weight Gain":
        return "5"
    if goal == "Weight Loss":
        return "4" if level == "Obese" else "5"
    return "4"


def row_focus(row: dict) -> str:
    goal = row.get("fitnessGoal") or ""
    if goal == "Weight Loss":
        return "fat_loss"
    if goal == "Weight Gain":
        return "muscle_gain"
    if row_workout_type(row) == "cardio":
        return "endurance"
    return "general_health"


def row_calorie_burn_level(row: dict) -> str:
    wt = row_workout_type(row)
    intensity = row_intensity(row)
    if wt == "cardio" and intensity == "high":
        return "high"
    if wt == "cardio":
        return "medium"
    if intensity == "low":
        return "low"
    if intensity == "high" and wt == "strength":
        return "medium"
    return "medium"


TARGET_FIELDS = [
    "workoutType",
    "intensity",
    "split",
    "daysPerWeek",
    "focus",
    "calorieBurnLevel",
]


def label_row(row: dict) -> dict[str, str]:
    return {
        "workoutType": row_workout_type(row),
        "intensity": row_intensity(row),
        "split": row_split(row),
        "daysPerWeek": row_days_per_week(row),
        "focus": row_focus(row),
        "calorieBurnLevel": row_calorie_burn_level(row),
    }


def label_dataframe(df):
    labels = df.apply(lambda r: label_row(r.to_dict()), axis=1, result_type="expand")
    return labels[TARGET_FIELDS]
