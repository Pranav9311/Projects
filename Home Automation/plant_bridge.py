"""
Smart Plant Watering System — Python Serial Bridge
===================================================
Reads JSON sensor data from Arduino over Serial,
then pushes it to Firebase Firestore in real-time.

Works in two modes:
  1. LIVE  — reads from actual Arduino on a COM port
  2. DEMO  — generates simulated data (--demo flag)

Install dependencies:
  pip install pyserial firebase-admin

Usage:
  python plant_bridge.py --port COM3          (Windows)
  python plant_bridge.py --port /dev/ttyUSB0  (Linux/Mac)
  python plant_bridge.py --demo               (no hardware needed)
"""

import argparse
import json
import random
import sys
import time
import threading
from datetime import datetime, timezone

# ── Optional: Serial ──────────────────────────────────────────
try:
    import serial
    SERIAL_AVAILABLE = True
except ImportError:
    SERIAL_AVAILABLE = False

# ── Optional: Firebase Admin ──────────────────────────────────
try:
    import firebase_admin
    from firebase_admin import credentials, firestore
    FIREBASE_AVAILABLE = True
except ImportError:
    FIREBASE_AVAILABLE = False

# ── Configuration ─────────────────────────────────────────────
BAUD_RATE        = 9600
READ_TIMEOUT_SEC = 5
DEMO_INTERVAL    = 30          # seconds between demo readings
MAX_HISTORY      = 200         # documents kept in history subcollection

# ── Firebase initialisation ───────────────────────────────────

def init_firebase(service_account_path: str):
    """Initialise Firebase Admin SDK from a service-account JSON file."""
    if not FIREBASE_AVAILABLE:
        print("[Firebase] firebase-admin not installed. Run: pip install firebase-admin")
        return None

    try:
        cred = credentials.Certificate(service_account_path)
        firebase_admin.initialize_app(cred)
        db = firestore.client()
        print("[Firebase] Connected to Firestore.")
        return db
    except Exception as e:
        print(f"[Firebase] Init failed: {e}")
        return None


def push_to_firestore(db, data: dict):
    """
    Write to two places:
      plant_data/latest       ← single doc, always overwritten
      plant_data/history/{id} ← appended log entry
    """
    if db is None:
        return

    try:
        now_ts = datetime.now(timezone.utc)
        payload = {
            "soilMoisture": data["soilMoisture"],
            "temperature":  data["temperature"],
            "humidity":     data["humidity"],
            "pumpStatus":   data["pumpStatus"],
            "lastWatered":  data.get("lastWatered", 0),
            "updatedAt":    now_ts,
        }

        # latest doc (real-time dashboard reads this)
        db.collection("plant_data").document("latest").set(payload)

        # history subcollection
        db.collection("plant_data").document("latest") \
          .collection("history").add(payload)

        print(f"[Firebase] Pushed: moisture={payload['soilMoisture']}% "
              f"temp={payload['temperature']}°C "
              f"pump={'ON' if payload['pumpStatus'] else 'OFF'}")

    except Exception as e:
        print(f"[Firebase] Push error: {e}")


# ── Serial reader ─────────────────────────────────────────────

def read_serial_loop(port: str, db):
    """Continuously read JSON lines from Arduino Serial."""
    if not SERIAL_AVAILABLE:
        print("[Serial] pyserial not installed. Run: pip install pyserial")
        sys.exit(1)

    print(f"[Serial] Opening {port} at {BAUD_RATE} baud …")
    try:
        ser = serial.Serial(port, BAUD_RATE, timeout=READ_TIMEOUT_SEC)
    except serial.SerialException as e:
        print(f"[Serial] Could not open port: {e}")
        sys.exit(1)

    print(f"[Serial] Listening for Arduino data on {port} …")
    print("         (Press Ctrl+C to stop)\n")

    buffer = ""
    while True:
        try:
            raw = ser.readline().decode("utf-8", errors="ignore").strip()
        except Exception as e:
            print(f"[Serial] Read error: {e}")
            time.sleep(1)
            continue

        if not raw:
            continue

        # Only process lines that look like JSON sensor output
        if raw.startswith("{") and raw.endswith("}"):
            try:
                data = json.loads(raw)
                print_reading(data)
                push_to_firestore(db, data)
            except json.JSONDecodeError:
                pass
        else:
            # Forward non-JSON lines to stdout for debugging
            print(f"[Arduino] {raw}")


# ── Demo mode ─────────────────────────────────────────────────

def demo_loop(db):
    """Generate simulated sensor data and push to Firestore."""
    print("[Demo] Running in demo mode — simulating sensor data.\n")
    last_watered = 0
    cycle = 0

    while True:
        cycle += 1
        # Simulate gradual drying then watering
        moisture = max(10, 70 - (cycle % 10) * 7 + random.randint(-5, 5))
        temp     = round(22 + random.uniform(-2, 5), 1)
        hum      = round(55 + random.uniform(-10, 15), 1)
        pump     = moisture < 25

        if pump:
            last_watered = int(time.time())

        data = {
            "soilMoisture": moisture,
            "temperature":  temp,
            "humidity":     hum,
            "pumpStatus":   pump,
            "lastWatered":  last_watered,
        }

        print_reading(data)
        push_to_firestore(db, data)
        time.sleep(DEMO_INTERVAL)


# ── Pretty printing ───────────────────────────────────────────

def print_reading(data: dict):
    ts = datetime.now().strftime("%H:%M:%S")
    pump_str = "🟢 ON " if data.get("pumpStatus") else "⚫ OFF"

    print(f"[{ts}] "
          f"Moisture: {data.get('soilMoisture', '?'):3}%  "
          f"Temp: {data.get('temperature', '?')}°C  "
          f"Hum: {data.get('humidity', '?')}%  "
          f"Pump: {pump_str}")

    if data.get("lastWatered") and data["lastWatered"] > 0:
        lw = datetime.fromtimestamp(data["lastWatered"]).strftime("%Y-%m-%d %H:%M:%S")
        print(f"         Last watered: {lw}")


# ── Entry point ───────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(
        description="Smart Plant Watering System — Serial → Firebase Bridge"
    )
    parser.add_argument("--port",           help="Serial port (e.g. COM3 or /dev/ttyUSB0)")
    parser.add_argument("--baud",           type=int, default=BAUD_RATE, help="Baud rate (default 9600)")
    parser.add_argument("--demo",           action="store_true", help="Run in demo/simulation mode")
    parser.add_argument("--service-account",
                        default="serviceAccountKey.json",
                        help="Path to Firebase service-account JSON (default: serviceAccountKey.json)")
    args = parser.parse_args()

    if not args.demo and not args.port:
        parser.print_help()
        print("\n[Error] Provide --port or use --demo mode.")
        sys.exit(1)

    # Firebase
    db = init_firebase(args.service_account)

    print("\n╔══════════════════════════════════════╗")
    print("║  Smart Plant Watering — Bridge v1.0  ║")
    print("╚══════════════════════════════════════╝\n")

    try:
        if args.demo:
            demo_loop(db)
        else:
            read_serial_loop(args.port, db)
    except KeyboardInterrupt:
        print("\n[Bridge] Stopped by user.")


if __name__ == "__main__":
    main()
