from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split

from config import get_settings


settings = get_settings()
MODEL_PATH = Path(settings.model_path)
MODEL = None
MODEL_SCORE = None

WEIGHTS = {
    "income_consistency": 0.30,
    "delivery_record": 0.20,
    "insurance_history": 0.15,
    "incident_free": 0.15,
    "platform_rating": 0.10,
    "account_age": 0.10,
}


def _generate_synthetic_data(samples: int = 2000):
    rng = np.random.default_rng(42)
    income_consistency = rng.uniform(0.3, 1.0, samples)
    total_deliveries = rng.uniform(0.15, 1.0, samples)
    insurance_payment_history = rng.uniform(0.0, 1.0, samples)
    incident_free = rng.uniform(0.2, 1.0, samples)
    platform_rating_average = rng.uniform(0.4, 1.0, samples)
    account_age_days = rng.uniform(0.05, 1.0, samples)

    features = np.column_stack(
        [
            income_consistency,
            total_deliveries,
            insurance_payment_history,
            incident_free,
            platform_rating_average,
            account_age_days,
        ]
    )

    weighted = (
        income_consistency * WEIGHTS["income_consistency"]
        + total_deliveries * WEIGHTS["delivery_record"]
        + insurance_payment_history * WEIGHTS["insurance_history"]
        + incident_free * WEIGHTS["incident_free"]
        + platform_rating_average * WEIGHTS["platform_rating"]
        + account_age_days * WEIGHTS["account_age"]
    )
    noise = rng.normal(0, 0.04, samples)
    labels = np.clip((weighted + noise) * 900, 0, 900)
    return features, labels


def train_or_load_model() -> tuple[RandomForestRegressor, float]:
    global MODEL, MODEL_SCORE
    if MODEL is not None:
        return MODEL, MODEL_SCORE or 0.0
    if MODEL_PATH.exists():
        bundle = joblib.load(MODEL_PATH)
        MODEL = bundle["model"]
        MODEL_SCORE = bundle.get("score", 0.0)
        return MODEL, MODEL_SCORE

    features, labels = _generate_synthetic_data()
    x_train, x_test, y_train, y_test = train_test_split(features, labels, test_size=0.2, random_state=42)
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(x_train, y_train)
    predictions = model.predict(x_test)
    score = r2_score(y_test, predictions)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "score": score}, MODEL_PATH)
    MODEL = model
    MODEL_SCORE = score
    print(f"Zorva GigScore model trained. R2 accuracy: {score:.3f}")
    return model, score


def _bounded(value: float) -> float:
    return float(max(0.0, min(1.0, value)))


def compute_gigscore(worker_data: dict) -> dict:
    model, _ = train_or_load_model()
    income_consistency = _bounded(worker_data.get("income_consistency", 0.5))
    delivery_record = _bounded(worker_data.get("delivery_record", 0.5))
    insurance_history = _bounded(worker_data.get("insurance_history", 0.5))
    incident_free = _bounded(worker_data.get("incident_free", 0.8))
    platform_rating = _bounded(worker_data.get("platform_rating", 0.8))
    account_age = _bounded(worker_data.get("account_age", 0.5))

    feature_vector = np.array(
        [[income_consistency, delivery_record, insurance_history, incident_free, platform_rating, account_age]]
    )
    base_prediction = float(model.predict(feature_vector)[0])
    weighted_score = (
        income_consistency * WEIGHTS["income_consistency"]
        + delivery_record * WEIGHTS["delivery_record"]
        + insurance_history * WEIGHTS["insurance_history"]
        + incident_free * WEIGHTS["incident_free"]
        + platform_rating * WEIGHTS["platform_rating"]
        + account_age * WEIGHTS["account_age"]
    ) * 900
    final_score = int(round(max(0, min(900, (base_prediction * 0.45) + (weighted_score * 0.55)))))
    return {
        "score": final_score,
        "income_consistency": income_consistency,
        "delivery_record": delivery_record,
        "insurance_history": insurance_history,
        "incident_free": incident_free,
        "platform_rating": platform_rating,
        "account_age": account_age,
        "weights": WEIGHTS,
    }
