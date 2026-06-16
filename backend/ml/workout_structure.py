"""
Build API-ready workout week JSON purely from ML-predicted structure labels.
No rule-based overrides — templates are keyed by ML output fields.
"""
from __future__ import annotations

DAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

SPLIT_THEMES = {
    "cardio_only": [
        "Steady-state cardio",
        "Interval cardio",
        "Low-impact cardio",
        "Active recovery walk",
        "Tempo cardio",
        "Long steady cardio",
        "Mobility & stretch",
    ],
    "full_body": [
        "Full-body circuit",
        "Cardio finisher",
        "Full-body strength",
        "Active recovery",
        "HIIT + core",
        "Full-body endurance",
        "Stretch & core",
    ],
    "push_pull_legs": [
        "Push (chest/shoulders)",
        "Pull (back/biceps)",
        "Legs & glutes",
        "Active recovery",
        "Upper hypertrophy",
        "Lower power",
        "Mobility & abs",
    ],
    "upper_lower": [
        "Upper body",
        "Lower body",
        "Cardio session",
        "Upper strength",
        "Lower strength",
        "Mixed conditioning",
        "Recovery walk",
    ],
}

FOCUS_TITLES = {
    "fat_loss": "Fat Loss & Cardio Program",
    "muscle_gain": "Muscle Building Program",
    "endurance": "Endurance & Cardio Program",
    "general_health": "Balanced Fitness Program",
}

INTENSITY_META = {
    "low": {"durationMin": 35, "difficulty": "Beginner"},
    "moderate": {"durationMin": 45, "difficulty": "Beginner"},
    "high": {"durationMin": 55, "difficulty": "Intermediate"},
}

CALORIE_BURN = {"low": 220, "medium": 280, "high": 350}


def parse_exercise_names(raw: str, workout_type: str) -> list[str]:
    parts = (
        str(raw or "")
        .replace(" or ", ",")
        .replace(" and ", ",")
        .split(",")
    )
    names = []
    for p in parts:
        name = p.strip()
        if not name or len(name) < 2:
            continue
        names.append(name[0].upper() + name[1:])
    return names or (["Brisk walking"] if workout_type == "cardio" else ["Squats"])


def exercise_objects(names: list[str], workout_type: str) -> list[dict]:
    is_cardio = workout_type == "cardio"
    out = []
    for i, name in enumerate(names):
        out.append(
            {
                "id": i + 1,
                "name": name,
                "sets": "1 session" if is_cardio else "4 sets",
                "reps": "20-30 min" if is_cardio else "8-12",
                "level": "Beginner",
                "muscles": "Cardio" if is_cardio else "Strength",
                "done": False,
            }
        )
    return out


def rotate_exercises(exercises: list[dict], day_index: int) -> list[dict]:
    if len(exercises) <= 1:
        return exercises
    offset = day_index % len(exercises)
    rotated = [exercises[(i + offset) % len(exercises)] for i in range(len(exercises))]
    return [{**ex, "id": i + 1, "done": False} for i, ex in enumerate(rotated)]


def build_workout_week(
    structure: dict,
    *,
    raw_exercises: str,
    equipment: str,
    active_day_index: int = 0,
) -> dict:
    split = structure.get("split") or "full_body"
    workout_type = structure.get("workoutType") or "strength"
    intensity = structure.get("intensity") or "moderate"
    focus = structure.get("focus") or "general_health"
    calorie_level = structure.get("calorieBurnLevel") or "medium"

    themes = SPLIT_THEMES.get(split, SPLIT_THEMES["full_body"])
    meta = INTENSITY_META.get(intensity, INTENSITY_META["moderate"])
    calories_burn = CALORIE_BURN.get(calorie_level, 280)
    names = parse_exercise_names(raw_exercises, workout_type)

    days = []
    for i, day_name in enumerate(DAY_NAMES):
        ex = rotate_exercises(exercise_objects(names, workout_type), i)
        days.append(
            {
                "day": i + 1,
                "dayName": day_name,
                "theme": themes[i],
                "subtitle": f"ML {split} · {intensity} intensity · {focus}",
                "durationMin": meta["durationMin"],
                "caloriesBurn": calories_burn,
                "difficulty": meta["difficulty"],
                "exercises": ex,
                "equipment": equipment or "Gym basics",
                "rawExercises": raw_exercises,
                "mlStructure": structure,
            }
        )

    week = {
        "title": FOCUS_TITLES.get(focus, "7-day NutriFlex program"),
        "subtitle": f"Multi-output ML plan · {structure.get('daysPerWeek', '4')} active days/week",
        "days": days,
        "structure": structure,
    }

    active = days[min(active_day_index, len(days) - 1)]
    workout = {
        "title": f"{week['title']} · {active['dayName']}",
        "subtitle": active["subtitle"],
        "durationMin": active["durationMin"],
        "caloriesBurn": active["caloriesBurn"],
        "difficulty": active["difficulty"],
        "exercises": active["exercises"],
        "equipment": active["equipment"],
        "rawExercises": active["rawExercises"],
        "dayIndex": active["day"] - 1,
        "dayName": active["dayName"],
        "theme": active["theme"],
    }
    return {"workoutWeek": week, "workout": workout}


def find_nearest_row(dataset: list[dict], structure: dict, profile: dict) -> dict | None:
    """Pick closest dataset row whose derived labels match ML prediction."""
    from workout_labels import label_row

    best = None
    best_score = float("inf")
    for row in dataset:
        labels = label_row(row)
        mismatch = sum(1 for k in structure if str(labels.get(k)) != str(structure.get(k)))
        score = mismatch * 100
        score += abs(float(row.get("age") or 0) - float(profile.get("age") or 0)) * 2
        score += abs(float(row.get("bmi") or 0) - float(profile.get("bmi") or 0)) * 5
        if score < best_score:
            best_score = score
            best = row
    return best
