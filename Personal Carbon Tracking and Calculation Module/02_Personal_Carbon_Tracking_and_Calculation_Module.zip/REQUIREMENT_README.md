# 2. Personal Carbon Tracking and Calculation Module

## Objective
Develop the core carbon tracking functionality that enables users to record daily transportation, food consumption, and household energy activities. Implement emission calculation logic using predefined emission factors and provide a real-time breakdown of carbon emissions across different categories.

## Key Features Included
- **Daily Habit Logging (Full CRUD):** Transportation (car petrol/diesel/hybrid/EV/CNG, motorbike, bus, train/metro, bicycle, walking), Food (vegan, vegetarian, non-veg, red meat, seafood, dairy, snacks, hot beverages), and Household Energy (electricity, LPG, natural gas, heating oil, electric water heating, solar/renewable).
- **Calculation Formula:** `CO₂e (kg) = Activity Data × Emission Factor` using curated DEFRA/EPA/IPCC factors (`backend/utils/emission_factors.py`) with Carbon Interface API verification support (`backend/services/carbon_engine.py`).
- **Carbon Budget & Progress:** Daily/monthly `kg CO₂e` limits, live progress gauges, warning (80%) and overrun (>100%) alerts.
- **Streaks & Badges Logic:** Daily tracking streaks, weekly goals, and 8 achievement badges (`backend/services/gamification_service.py`).
