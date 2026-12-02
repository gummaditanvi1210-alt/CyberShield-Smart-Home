
from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from pathlib import Path
from datetime import datetime

app = Flask(__name__)
CORS(app)

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "cybershield.db"


# Database connection
def get_db_connection():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


# Create database table
def initialize_database():
    with get_db_connection() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                message TEXT NOT NULL,
                location TEXT DEFAULT 'Home',
                timestamp TEXT NOT NULL,
                ai_result TEXT DEFAULT 'Pending'
            )
        """)


# Home route
@app.route("/")
def home():
    return jsonify({
        "project": "CyberShield",
        "message": "CyberShield Flask API is ready.",
        "status": "running"
    })


# System status
@app.route("/api/status", methods=["GET"])
def status():
    return jsonify({
        "backend": "online",
        "database": "connected",
        "esp32": "not_connected",
        "camera": "not_connected",
        "ai_model": "pending"
    })


# Get all motion events
@app.route("/api/events", methods=["GET"])
def get_events():
    with get_db_connection() as connection:
        rows = connection.execute("""
            SELECT * FROM events
            ORDER BY id DESC
            LIMIT 100
        """).fetchall()

    return jsonify({
        "count": len(rows),
        "events": [dict(row) for row in rows]
    })


# Receive motion event (real or simulated)
@app.route("/api/motion", methods=["POST"])
def add_motion_event():
    data = request.get_json(silent=True) or {}

    event_type = data.get("event_type", "Motion Detected")
    message = data.get(
        "message",
        "PIR sensor detected movement."
    )
    location = data.get("location", "Home")

    if not isinstance(event_type, str) or not isinstance(message, str):
        return jsonify({
            "success": False,
            "message": "Invalid event data."
        }), 400

    if not isinstance(location, str):
        return jsonify({
            "success": False,
            "message": "Invalid location."
        }), 400

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    with get_db_connection() as connection:
        cursor = connection.execute("""
            INSERT INTO events
            (event_type, message, location, timestamp, ai_result)
            VALUES (?, ?, ?, ?, ?)
        """, (
            event_type,
            message,
            location,
            timestamp,
            "Pending"
        ))

        event_id = cursor.lastrowid

    return jsonify({
        "success": True,
        "message": "Motion event saved.",
        "event_id": event_id
    }), 201


# Get suspicious activity alerts only
@app.route("/api/alerts", methods=["GET"])
def get_alerts():
    with get_db_connection() as connection:
        rows = connection.execute("""
            SELECT * FROM events
            WHERE ai_result = 'Suspicious'
            ORDER BY id DESC
            LIMIT 100
        """).fetchall()

    return jsonify({
        "count": len(rows),
        "alerts": [dict(row) for row in rows]
    })


# Update AI result for an event
@app.route("/api/ai-result", methods=["POST"])
def update_ai_result():
    data = request.get_json(silent=True) or {}

    event_id = data.get("event_id")
    result = data.get("result")

    allowed_results = ["Pending", "Safe", "Suspicious"]

    if event_id is None or not result:
        return jsonify({
            "success": False,
            "message": "event_id and result are required."
        }), 400

    if not isinstance(result, str) or result not in allowed_results:
        return jsonify({
            "success": False,
            "message": "Result must be Pending, Safe, or Suspicious."
        }), 400

    try:
        event_id = int(event_id)
    except (ValueError, TypeError):
        return jsonify({
            "success": False,
            "message": "Invalid event ID."
        }), 400

    with get_db_connection() as connection:
        cursor = connection.execute(
            """
            UPDATE events
            SET ai_result = ?
            WHERE id = ?
            """,
            (result, event_id)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "success": False,
                "message": "Event not found."
            }), 404

    return jsonify({
        "success": True,
        "message": "AI result updated."
    })


# Start Flask server
if __name__ == "__main__":
    initialize_database()
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
