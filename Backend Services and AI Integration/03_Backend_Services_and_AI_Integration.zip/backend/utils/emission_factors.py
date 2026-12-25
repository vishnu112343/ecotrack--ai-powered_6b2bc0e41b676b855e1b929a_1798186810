"""
Curated predefined CO2e emission factors (fallback & local calculation reference).
All factors return kg CO2e per unit.
Sources: UK DEFRA/DESNZ Conversion Factors, US EPA Emission Factors Hub, IPCC AR6 / Our World in Data.
"""

EMISSION_FACTORS = {
    "transportation": {
        "car": {
            "label": "Car",
            "unit": "km",
            "requires_fuel": True,
            "fuels": {
                "petrol": {"label": "Petrol / Gasoline", "factor": 0.171},
                "diesel": {"label": "Diesel", "factor": 0.168},
                "hybrid": {"label": "Hybrid", "factor": 0.109},
                "electric": {"label": "Electric (EV)", "factor": 0.053},
                "cng": {"label": "CNG", "factor": 0.140},
            },
            "default_fuel": "petrol",
            "source_ref": "DEFRA / EPA passenger car average (kg CO2e/km)",
        },
        "bike": {
            "label": "Motorbike / Scooter",
            "unit": "km",
            "requires_fuel": True,
            "fuels": {
                "petrol": {"label": "Petrol", "factor": 0.103},
                "electric": {"label": "Electric Scooter", "factor": 0.025},
            },
            "default_fuel": "petrol",
            "source_ref": "DEFRA average motorcycle (kg CO2e/km)",
        },
        "bus": {
            "label": "Bus",
            "unit": "km",
            "requires_fuel": False,
            "fuels": {
                "diesel": {"label": "Diesel Bus", "factor": 0.089},
                "cng": {"label": "CNG Bus", "factor": 0.072},
                "electric": {"label": "Electric Bus", "factor": 0.032},
            },
            "default_fuel": "diesel",
            "source_ref": "DEFRA local bus per passenger-km",
        },
        "train": {
            "label": "Train / Metro",
            "unit": "km",
            "requires_fuel": False,
            "fuels": {
                "electric": {"label": "Electric Rail / Metro", "factor": 0.035},
                "diesel": {"label": "Diesel Rail", "factor": 0.049},
            },
            "default_fuel": "electric",
            "source_ref": "DEFRA national rail per passenger-km",
        },
        "bicycle": {
            "label": "Bicycle",
            "unit": "km",
            "requires_fuel": False,
            "fuels": {
                "none": {"label": "Human-powered", "factor": 0.0},
            },
            "default_fuel": "none",
            "source_ref": "Zero direct emissions",
        },
        "walking": {
            "label": "Walking",
            "unit": "km",
            "requires_fuel": False,
            "fuels": {
                "none": {"label": "Human-powered", "factor": 0.0},
            },
            "default_fuel": "none",
            "source_ref": "Zero direct emissions",
        },
    },
    "food": {
        "vegan_meal": {
            "label": "Vegan Meal",
            "unit": "meal",
            "factor": 0.70,
            "source_ref": "Poore & Nemecek / OWID estimate (kg CO2e/meal)",
        },
        "vegetarian_meal": {
            "label": "Vegetarian Meal",
            "unit": "meal",
            "factor": 1.35,
            "source_ref": "Poore & Nemecek / OWID estimate (kg CO2e/meal)",
        },
        "non_vegetarian_meal": {
            "label": "Non-Vegetarian Meal (Mixed/Poultry)",
            "unit": "meal",
            "factor": 2.90,
            "source_ref": "Poore & Nemecek / OWID average poultry/fish/meat meal (kg CO2e/meal)",
        },
        "red_meat_meal": {
            "label": "Red Meat Meal (Beef/Lamb)",
            "unit": "meal",
            "factor": 5.50,
            "source_ref": "Poore & Nemecek / OWID estimate (kg CO2e/meal)",
        },
        "dairy": {
            "label": "Dairy Consumption",
            "unit": "serving",
            "factor": 0.65,
            "source_ref": "Milk/cheese/yogurt average per serving (kg CO2e/serving)",
        },
        "seafood_meal": {
            "label": "Seafood Meal",
            "unit": "meal",
            "factor": 2.10,
            "source_ref": "Farmed & wild seafood average (kg CO2e/meal)",
        },
        "processed_snacks": {
            "label": "Packaged / Processed Snacks",
            "unit": "serving",
            "factor": 0.45,
            "source_ref": "Processed food lifecycle estimate (kg CO2e/serving)",
        },
        "hot_beverage": {
            "label": "Coffee / Tea (with milk)",
            "unit": "cup",
            "factor": 0.25,
            "source_ref": "Beverage lifecycle estimate (kg CO2e/cup)",
        },
    },
    "energy": {
        "electricity": {
            "label": "Electricity",
            "unit": "kWh",
            "factor": 0.475,
            "source_ref": "IEA global average grid intensity (kg CO2e/kWh)",
        },
        "lpg": {
            "label": "LPG (Cooking Gas)",
            "unit": "kg",
            "factor": 2.983,
            "source_ref": "DEFRA / IPCC LPG combustion (kg CO2e/kg)",
        },
        "natural_gas": {
            "label": "Natural Gas",
            "unit": "m³",
            "factor": 2.02,
            "source_ref": "DEFRA natural gas combustion (kg CO2e/m³)",
        },
        "heating_oil": {
            "label": "Heating Oil",
            "unit": "liter",
            "factor": 2.54,
            "source_ref": "DEFRA heating oil combustion (kg CO2e/liter)",
        },
        "water_heating_electric": {
            "label": "Electric Water Heating",
            "unit": "kWh",
            "factor": 0.475,
            "source_ref": "IEA global average grid intensity (kg CO2e/kWh)",
        },
        "renewable_electricity": {
            "label": "Solar / Renewable Electricity",
            "unit": "kWh",
            "factor": 0.041,
            "source_ref": "IPCC lifecycle solar PV (kg CO2e/kWh)",
        },
    },
}


def get_factor_catalog():
    """Return a clean JSON-serializable catalog for the frontend."""
    return EMISSION_FACTORS
