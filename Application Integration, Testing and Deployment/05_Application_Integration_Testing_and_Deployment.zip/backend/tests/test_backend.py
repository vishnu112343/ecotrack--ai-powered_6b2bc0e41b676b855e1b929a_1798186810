import os
import sys
import tempfile
import unittest
from datetime import date, timedelta

# Point to backend root
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, BACKEND_DIR)

# Use an isolated temporary JSON store for tests so user data is never polluted
_tmp_dir = tempfile.mkdtemp(prefix="ecotrack_test_")
from config import Config  # noqa: E402
Config.LOCAL_DATA_DIR = _tmp_dir
Config.LOCAL_STORE_PATH = os.path.join(_tmp_dir, "test_store.json")
Config.FIREBASE_CREDENTIALS_PATH = ""
Config.FIREBASE_SERVICE_ACCOUNT_JSON = ""
Config.GROQ_API_KEY = ""
Config.CARBON_INTERFACE_API_KEY = ""

from app import create_app  # noqa: E402
from services.carbon_engine import calculate_emission  # noqa: E402


class EcoTrackBackendTestCase(unittest.TestCase):
    def setUp(self):
        if os.path.exists(Config.LOCAL_STORE_PATH):
            os.remove(Config.LOCAL_STORE_PATH)
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def _register(self, name, email, password="password123"):
        resp = self.client.post("/api/auth/register", json={
            "name": name,
            "email": email,
            "password": password,
        })
        return resp

    def _auth_header(self, token):
        return {"Authorization": f"Bearer {token}"}

    def test_health_endpoint(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        body = res.get_json()
        self.assertEqual(body["status"], "ok")
        self.assertIn("firebase", body["integrations"])
        self.assertIn("groq_ai", body["integrations"])
        self.assertIn("carbon_interface", body["integrations"])

    def test_carbon_calculation_engine_exact_math(self):
        t = calculate_emission("transportation", "car", 10, "petrol")
        self.assertAlmostEqual(t["co2_kg"], 1.71, places=3)
        self.assertEqual(t["unit"], "km")
        self.assertFalse(t["source_verified"])

        walk = calculate_emission("transportation", "walking", 5, "none")
        self.assertEqual(walk["co2_kg"], 0.0)

        f = calculate_emission("food", "vegan_meal", 2)
        self.assertAlmostEqual(f["co2_kg"], 1.40, places=3)
        self.assertEqual(f["unit"], "meal")

        e = calculate_emission("energy", "electricity", 10)
        self.assertAlmostEqual(e["co2_kg"], 4.75, places=3)
        self.assertEqual(e["unit"], "kWh")

        lpg = calculate_emission("energy", "lpg", 2)
        self.assertAlmostEqual(lpg["co2_kg"], 5.966, places=3)

    def test_auth_flow_and_user_isolation(self):
        # Protected route rejects missing token
        unauth = self.client.get("/api/dashboard")
        self.assertEqual(unauth.status_code, 401)

        # Register Alice
        r1 = self._register("Alice Green", "alice@ecotrack.test")
        self.assertEqual(r1.status_code, 201)
        alice_token = r1.get_json()["token"]

        # Duplicate email rejected
        dup = self._register("Alice Again", "alice@ecotrack.test")
        self.assertEqual(dup.status_code, 409)

        # Login with wrong password fails
        bad = self.client.post("/api/auth/login", json={
            "email": "alice@ecotrack.test", "password": "wrong"
        })
        self.assertEqual(bad.status_code, 401)

        # Valid login succeeds
        good = self.client.post("/api/auth/login", json={
            "email": "alice@ecotrack.test", "password": "password123"
        })
        self.assertEqual(good.status_code, 200)

        # Register Bob
        r2 = self._register("Bob Solar", "bob@ecotrack.test")
        self.assertEqual(r2.status_code, 201)
        bob_token = r2.get_json()["token"]

        # Alice creates an activity
        created = self.client.post(
            "/api/activities",
            headers=self._auth_header(alice_token),
            json={
                "category": "transportation",
                "activity_type": "car",
                "fuel_type": "petrol",
                "quantity": 10,
                "activity_date": date.today().isoformat(),
                "notes": "Morning commute",
            },
        )
        self.assertEqual(created.status_code, 201)
        act_id = created.get_json()["activity"]["id"]

        # Bob cannot see, edit, or delete Alice's activity
        bob_list = self.client.get("/api/activities", headers=self._auth_header(bob_token))
        self.assertEqual(bob_list.get_json()["count"], 0)

        bob_edit = self.client.put(
            f"/api/activities/{act_id}",
            headers=self._auth_header(bob_token),
            json={"quantity": 99},
        )
        self.assertEqual(bob_edit.status_code, 403)

        bob_del = self.client.delete(
            f"/api/activities/{act_id}",
            headers=self._auth_header(bob_token),
        )
        self.assertEqual(bob_del.status_code, 403)

    def test_full_activity_budget_history_ai_and_gamification_flow(self):
        res = self._register("Maya Leaf", "maya@ecotrack.test")
        token = res.get_json()["token"]
        hdr = self._auth_header(token)

        # Empty dashboard has zero fake data
        dash0 = self.client.get("/api/dashboard", headers=hdr).get_json()
        self.assertFalse(dash0["has_data"])
        self.assertEqual(dash0["today_co2_kg"], 0)
        self.assertEqual(dash0["total_activities"], 0)

        # Invalid activity rejected
        bad_act = self.client.post("/api/activities", headers=hdr, json={
            "category": "transportation",
            "activity_type": "car",
            "quantity": -5,
        })
        self.assertEqual(bad_act.status_code, 400)

        today = date.today()
        # Log 3 consecutive days across all 3 categories
        entries = [
            (today, "transportation", "car", "petrol", 20),           # 3.42 kg
            (today, "food", "non_vegetarian_meal", None, 1),           # 2.90 kg
            (today, "energy", "electricity", None, 10),                # 4.75 kg
            (today - timedelta(days=1), "transportation", "bicycle", "none", 6),  # 0.0 kg
            (today - timedelta(days=1), "food", "vegan_meal", None, 2),           # 1.40 kg
            (today - timedelta(days=2), "transportation", "walking", "none", 3),  # 0.0 kg
            (today - timedelta(days=2), "energy", "lpg", None, 1),                # 2.983 kg
        ]
        created_ids = []
        for d, cat, atype, fuel, qty in entries:
            r = self.client.post("/api/activities", headers=hdr, json={
                "category": cat,
                "activity_type": atype,
                "fuel_type": fuel,
                "quantity": qty,
                "activity_date": d.isoformat(),
            })
            self.assertEqual(r.status_code, 201)
            created_ids.append(r.get_json()["activity"]["id"])

        # Update first activity (20 km -> 30 km = 5.13 kg)
        upd = self.client.put(f"/api/activities/{created_ids[0]}", headers=hdr, json={"quantity": 30})
        self.assertEqual(upd.status_code, 200)
        self.assertAlmostEqual(upd.get_json()["activity"]["co2_kg"], 5.13, places=2)

        # Lower budget to trigger alert (today total = 5.13 + 2.90 + 4.75 = 12.78 kg)
        b_res = self.client.put("/api/budget", headers=hdr, json={
            "daily_budget_kg": 10.0,
            "monthly_budget_kg": 300.0,
            "weekly_goal_days": 3,
            "alerts_enabled": True,
        })
        self.assertEqual(b_res.status_code, 200)
        budget = b_res.get_json()["budget"]
        self.assertTrue(budget["daily_exceeded"])
        self.assertGreaterEqual(len(budget["alerts"]), 1)

        # Dashboard reflects exact real numbers
        dash = self.client.get("/api/dashboard", headers=hdr).get_json()
        self.assertTrue(dash["has_data"])
        self.assertAlmostEqual(dash["today_co2_kg"], 12.78, places=2)

        # History endpoint & heatmap
        hist = self.client.get("/api/history?heatmap_days=28", headers=hdr).get_json()
        self.assertEqual(hist["summary"]["count"], 7)
        self.assertEqual(len(hist["heatmap"]), 28)

        # Recommendations (rule-based fallback since GROQ_API_KEY empty)
        rec = self.client.post("/api/recommendations/generate", headers=hdr, json={"focus": "all"})
        self.assertEqual(rec.status_code, 201)
        rec_body = rec.get_json()["result"]
        self.assertEqual(rec_body["source"], "rule_based_fallback")
        self.assertFalse(rec_body["ai_configured"])
        self.assertIsNotNone(rec_body["notice"])
        self.assertGreaterEqual(len(rec_body["recommendations"]), 1)

        # Achievements & streaks
        ach = self.client.get("/api/achievements", headers=hdr).get_json()
        self.assertEqual(ach["streaks"]["current_streak"], 3)
        unlocked = {b["id"] for b in ach["badges"] if b["unlocked"]}
        self.assertIn("first_step", unlocked)
        self.assertIn("green_starter", unlocked)
        self.assertIn("full_tracker", unlocked)

        # Delete activity and verify count decreases
        d_res = self.client.delete(f"/api/activities/{created_ids[-1]}", headers=hdr)
        self.assertEqual(d_res.status_code, 200)
        after = self.client.get("/api/activities", headers=hdr).get_json()
        self.assertEqual(after["count"], 6)

    def test_demo_seed_and_clear(self):
        res = self._register("Demo User", "demo@ecotrack.test")
        hdr = self._auth_header(res.get_json()["token"])

        seed = self.client.post("/api/demo/seed", headers=hdr)
        self.assertEqual(seed.status_code, 201)
        self.assertGreater(seed.get_json()["created_count"], 10)

        dash = self.client.get("/api/dashboard", headers=hdr).get_json()
        self.assertTrue(dash["has_demo_data"])

        clear = self.client.delete("/api/demo/clear", headers=hdr)
        self.assertEqual(clear.status_code, 200)
        dash_after = self.client.get("/api/dashboard", headers=hdr).get_json()
        self.assertFalse(dash_after["has_demo_data"])
        self.assertEqual(dash_after["total_activities"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
