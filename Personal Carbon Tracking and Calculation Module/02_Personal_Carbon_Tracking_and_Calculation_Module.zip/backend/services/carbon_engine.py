"""
Carbon Footprint Calculation Engine.
Formula: CO2 Emissions (kg CO2e) = Activity Data * Emission Factor
Uses Carbon Interface API when configured and available for supported activities,
with automatic fallback to predefined DEFRA/EPA/IPCC emission factors.
"""

import requests
from config import Config
from utils.emission_factors import EMISSION_FACTORS


def is_carbon_api_configured() -> bool:
    return bool(Config.CARBON_INTERFACE_API_KEY)


def _call_carbon_interface(payload: dict) -> float | None:
    """Call Carbon Interface API and return carbon_kg, or None on failure."""
    if not is_carbon_api_configured():
        return None
    headers = {
        "Authorization": f"Bearer {Config.CARBON_INTERFACE_API_KEY}",
        "Content-Type": "application/json",
    }
    try:
        resp = requests.post(
            Config.CARBON_INTERFACE_API_URL,
            json=payload,
            headers=headers,
            timeout=6,
        )
        if resp.status_code in (200, 201):
            data = resp.json().get("data", {}).get("attributes", {})
            carbon_kg = data.get("carbon_kg")
            if carbon_kg is not None:
                return round(float(carbon_kg), 4)
    except Exception:
        return None
    return None


def calculate_transportation_emission(activity_type: str, distance_km: float, fuel_type: str | None = None) -> dict:
    meta = EMISSION_FACTORS["transportation"][activity_type]
    fuel = fuel_type or meta["default_fuel"]
    fuel_meta = meta["fuels"][fuel]
    fallback_factor = fuel_meta["factor"]

    # Zero-emission active transport
    if activity_type in ("bicycle", "walking"):
        return {
            "category": "transportation",
            "activity_type": activity_type,
            "activity_label": meta["label"],
            "fuel_type": fuel,
            "fuel_label": fuel_meta["label"],
            "quantity": round(distance_km, 3),
            "unit": meta["unit"],
            "emission_factor": 0.0,
            "co2_kg": 0.0,
            "emission_source": "predefined_factor",
            "source_verified": False,
            "source_detail": meta["source_ref"],
        }

    # Try Carbon Interface API for fuel combustion when fuel maps cleanly
    # Note: Carbon Interface supports electricity, flight, shipping, fuel_combustion, vehicle (by model_id).
    # For distance-based travel without a vehicle_model_id, we use fuel-volume equivalent if configured.
    api_kg = None
    if is_carbon_api_configured() and activity_type == "car" and fuel in ("petrol", "diesel"):
        # Approximate average fuel consumption (liters/km) to query fuel_combustion estimate
        liters_per_km = 0.075 if fuel == "petrol" else 0.062
        ci_fuel_source = "gasoline" if fuel == "petrol" else "diesel"
        api_kg = _call_carbon_interface({
            "type": "fuel_combustion",
            "fuel_source_type": ci_fuel_source,
            "fuel_source_unit": "liter",
            "fuel_source_value": round(distance_km * liters_per_km, 3),
        })

    if api_kg is not None:
        effective_factor = round(api_kg / distance_km, 4) if distance_km > 0 else fallback_factor
        return {
            "category": "transportation",
            "activity_type": activity_type,
            "activity_label": meta["label"],
            "fuel_type": fuel,
            "fuel_label": fuel_meta["label"],
            "quantity": round(distance_km, 3),
            "unit": meta["unit"],
            "emission_factor": effective_factor,
            "co2_kg": round(api_kg, 3),
            "emission_source": "carbon_interface_api",
            "source_verified": True,
            "source_detail": "Carbon Interface API (fuel combustion estimate)",
        }

    co2_kg = round(distance_km * fallback_factor, 3)
    return {
        "category": "transportation",
        "activity_type": activity_type,
        "activity_label": meta["label"],
        "fuel_type": fuel,
        "fuel_label": fuel_meta["label"],
        "quantity": round(distance_km, 3),
        "unit": meta["unit"],
        "emission_factor": fallback_factor,
        "co2_kg": co2_kg,
        "emission_source": "predefined_factor",
        "source_verified": False,
        "source_detail": meta["source_ref"],
    }


def calculate_food_emission(activity_type: str, quantity: float) -> dict:
    meta = EMISSION_FACTORS["food"][activity_type]
    factor = meta["factor"]
    co2_kg = round(quantity * factor, 3)
    return {
        "category": "food",
        "activity_type": activity_type,
        "activity_label": meta["label"],
        "fuel_type": None,
        "fuel_label": None,
        "quantity": round(quantity, 3),
        "unit": meta["unit"],
        "emission_factor": factor,
        "co2_kg": co2_kg,
        "emission_source": "predefined_factor",
        "source_verified": False,
        "source_detail": meta["source_ref"],
    }


def calculate_energy_emission(activity_type: str, quantity: float) -> dict:
    meta = EMISSION_FACTORS["energy"][activity_type]
    fallback_factor = meta["factor"]

    api_kg = None
    if is_carbon_api_configured():
        if activity_type in ("electricity", "water_heating_electric"):
            api_kg = _call_carbon_interface({
                "type": "electricity",
                "electricity_unit": "kwh",
                "electricity_value": quantity,
                "country": Config.CARBON_INTERFACE_COUNTRY,
            })
        elif activity_type == "natural_gas":
            api_kg = _call_carbon_interface({
                "type": "fuel_combustion",
                "fuel_source_type": "nat",
                "fuel_source_unit": "m3",
                "fuel_source_value": quantity,
            })
        elif activity_type == "lpg":
            # 1 kg LPG ~ 1.96 liters
            api_kg = _call_carbon_interface({
                "type": "fuel_combustion",
                "fuel_source_type": "lpg",
                "fuel_source_unit": "liter",
                "fuel_source_value": round(quantity * 1.96, 3),
            })

    if api_kg is not None:
        effective_factor = round(api_kg / quantity, 4) if quantity > 0 else fallback_factor
        return {
            "category": "energy",
            "activity_type": activity_type,
            "activity_label": meta["label"],
            "fuel_type": None,
            "fuel_label": None,
            "quantity": round(quantity, 3),
            "unit": meta["unit"],
            "emission_factor": effective_factor,
            "co2_kg": round(api_kg, 3),
            "emission_source": "carbon_interface_api",
            "source_verified": True,
            "source_detail": f"Carbon Interface API ({Config.CARBON_INTERFACE_COUNTRY.upper()} grid/fuel)",
        }

    co2_kg = round(quantity * fallback_factor, 3)
    return {
        "category": "energy",
        "activity_type": activity_type,
        "activity_label": meta["label"],
        "fuel_type": None,
        "fuel_label": None,
        "quantity": round(quantity, 3),
        "unit": meta["unit"],
        "emission_factor": fallback_factor,
        "co2_kg": co2_kg,
        "emission_source": "predefined_factor",
        "source_verified": False,
        "source_detail": meta["source_ref"],
    }


def calculate_emission(category: str, activity_type: str, quantity: float, fuel_type: str | None = None) -> dict:
    if category == "transportation":
        return calculate_transportation_emission(activity_type, quantity, fuel_type)
    if category == "food":
        return calculate_food_emission(activity_type, quantity)
    if category == "energy":
        return calculate_energy_emission(activity_type, quantity)
    raise ValueError(f"Unsupported category: {category}")
