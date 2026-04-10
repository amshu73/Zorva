def assess_fatigue(hours_worked_today: float, current_hour: int, acceptance_rate: float) -> dict:
    risk_score = 0
    if hours_worked_today >= 8:
        risk_score += 20
    if hours_worked_today >= 10:
        risk_score += 30
    if hours_worked_today >= 12:
        risk_score += 40
    if current_hour in [0, 1, 2, 3, 4]:
        risk_score += 30
    if acceptance_rate < 0.6:
        risk_score += 20

    if risk_score >= 60:
        level = "HIGH"
        recommendation = "Take a 30-minute break immediately, hydrate, and avoid high-speed routes."
    elif risk_score >= 35:
        level = "MEDIUM"
        recommendation = "Plan a short rest stop within the next hour and avoid low-value trips."
    else:
        level = "LOW"
        recommendation = "Fatigue risk is manageable. Maintain hydration and monitor breaks."

    return {
        "risk_level": level,
        "risk_score": risk_score,
        "hours_worked": hours_worked_today,
        "recommendation": recommendation,
        "nearest_rest_stops": [
            {"name": "Cafe Coffee Day - Koramangala", "distance_km": 0.3},
            {"name": "Petrol Bunk Rest Area - 100 Ft Road", "distance_km": 0.8},
        ],
        "should_alert": level == "HIGH",
    }
