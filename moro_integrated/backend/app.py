from flask import Flask, Response, jsonify, request, send_from_directory
from flask_cors import CORS
import threading
import time
import os
import sqlite3
import json
from datetime import datetime, timedelta
import cv2
import base64
import sys

# Fire Detection - Roboflow Inference SDK
try:
    from inference_sdk import InferenceHTTPClient
    ROBOFLOW_AVAILABLE = True
except ImportError:
    ROBOFLOW_AVAILABLE = False
    print("⚠️ inference_sdk not installed. Fire detection will be disabled.")

# Add src to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from src.face_manager import FaceManager
from src.pet_manager import PetManager
from src.detector import ObjectDetector
from src.threat_detector import ThreatDetector
from src.audio_monitor import AudioMonitor

app = Flask(__name__, static_folder='../frontend/dist', static_url_path='')
CORS(app, resources={r"/api/*": {"origins": "*"}})

# ============================================
# GLOBAL STATE
# ============================================

system_state = {
    "current_people": 0,
    "total_visitors": 0,
    "last_alert": "None",
    "hazard_detected": False,
    "violence_detected": False,
    "crowd_detected": False,
    "objects_in_scene": [],
    "active_faces": [],
    "face_roles": [],
    "pets_detected": [],
    "detected_weapons": [],
    "detected_animals": [],
    "threat_alerts": [],  # NEW: Threat-specific alerts with voice messages
    "alerts": [],
    "audio_status": "Idle",
    "active_models": {
        "MODEL_1_SECURITY": True,
        "MODEL_2_THREAT": False,
        "MODEL_3_DASHCAM": False,
        "MODEL_4_ANALYTICS": False,
        "MODEL_5_ASSETS": False
    },
    "siren_active": False,
    "camera_active": False
}

latest_frame = None
frame_lock = threading.Lock()
db_path = "logs/surveillance.db"

# Initialize managers
face_manager = FaceManager(faces_dir="faces")
pet_manager = PetManager(pets_dir="pets")
object_detector = None
threat_detector = None
audio_monitor = None
camera = None
camera_thread = None
running = False

# Fire Detection - Roboflow Client
fire_detector = None
FIRE_MODEL_ID = "moro-ai/2"
FIRE_API_URL = "https://serverless.roboflow.com"
FIRE_API_KEY = "yGASWRk81ktUKfSf95GS"
fire_last_alert_time = 0
FIRE_ALERT_COOLDOWN = 30  # 30 seconds between fire alerts (message + voice)

# Alert cooldown system - 30 seconds between same type alerts
alert_cooldowns = {}  # {alert_type: last_alert_timestamp}
voice_alert_cooldowns = {}  # {alert_type: last_voice_alert_timestamp}
ALERT_COOLDOWN_SECONDS = 30  # 30 seconds cooldown for each alert type
voice_enrollment_state = {
    "active": False,
    "step": "idle",
    "name": "",
    "language": "en"
}

# ============================================
# DATABASE SETUP
# ============================================

def init_db():
    """Initialize SQLite database with all required tables."""
    os.makedirs("logs", exist_ok=True)
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Events table (alerts, detections)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT,
            message TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            snapshot_path TEXT,
            priority INTEGER,
            model TEXT
        )
    ''')
    
    # Visitors table (entry/exit tracking)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS visitors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            role TEXT,
            status TEXT,
            entry_time DATETIME,
            exit_time DATETIME,
            date TEXT
        )
    ''')
    
    # Staff attendance table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            check_in DATETIME,
            check_out DATETIME,
            date TEXT,
            total_hours REAL
        )
    ''')
    
    # Trips table (for dashcam)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS trips (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            start_time DATETIME,
            end_time DATETIME,
            distance_km REAL,
            safety_score INTEGER,
            incidents TEXT
        )
    ''')
    
    conn.commit()
    conn.close()

init_db()

# ============================================
# CAMERA & DETECTION LOOP
# ============================================

def camera_loop():
    """Main camera processing loop with optimized performance."""
    global latest_frame, running, camera, object_detector, threat_detector, fire_detector, fire_last_alert_time
    
    print("Starting camera loop...")
    camera = cv2.VideoCapture(0)
    
    if not camera.isOpened():
        print("Error: Could not open camera")
        system_state["camera_active"] = False
        return
    
    system_state["camera_active"] = True
    
    # Initialize detectors once (not every frame!)
    object_detector = ObjectDetector()
    
    # Only initialize threat detector if Model 2 is enabled (lazy loading)
    threat_detector = None
    
    # Pre-load face cascade ONCE (not inside loop!)
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    
    print("✓ Core detection models initialized")
    
    # Frame counters for skipping heavy operations
    frame_count = 0
    FACE_DETECT_INTERVAL = 2      # Run face detection every 2 frames
    THREAT_DETECT_INTERVAL = 3    # Run threat detection every 3 frames
    OBJECT_DETECT_INTERVAL = 3    # Run object detection every 3 frames
    
    # Cache for detection results
    cached_face_locs = []
    cached_face_names = []
    cached_face_roles = []
    cached_face_regions = []
    
    while running:
        ret, frame = camera.read()
        if not ret:
            time.sleep(0.1)
            continue
        
        frame_count += 1
        processed_frame = frame.copy()
        
        # ========================================
        # Model 1 & 4: Face Recognition (every 2 frames)
        # ========================================
        if system_state["active_models"]["MODEL_1_SECURITY"] or system_state["active_models"]["MODEL_4_ANALYTICS"]:
            if frame_count % FACE_DETECT_INTERVAL == 0:
                face_locs, face_names, face_roles = face_manager.identify_faces(frame)
                cached_face_locs = face_locs
                cached_face_names = face_names
                cached_face_roles = face_roles
                system_state["active_faces"] = face_names
                system_state["face_roles"] = face_roles
                
                # Cache face regions for threat detector
                cached_face_regions = []
                for (top, right, bottom, left) in face_locs:
                    cached_face_regions.append((left, top, right - left, bottom - top))
            
            # Always draw cached faces
            for (top, right, bottom, left), name, role in zip(cached_face_locs, cached_face_names, cached_face_roles):
                color = (0, 255, 0) if name != "Unknown" else (0, 0, 255)
                cv2.rectangle(processed_frame, (left, top), (right, bottom), color, 2)
                label = f"{name} ({role})" if name != "Unknown" else "UNKNOWN"
                cv2.putText(processed_frame, label, (left, top-10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
                
                # Log unknown detections (message alert only - NO VOICE)
                if name == "Unknown" and frame_count % FACE_DETECT_INTERVAL == 0:
                    add_alert("UNKNOWN_PERSON", "⚠️ Unknown person detected", priority=True, model="SECURITY")
                    # Voice alert intentionally removed per user request
        
        # ========================================
        # Model 2: Threat Detection + Fire Detection (every 3 frames)
        # ========================================
        if system_state["active_models"]["MODEL_2_THREAT"]:
            # Lazy initialize threat detector only when needed
            if threat_detector is None:
                print("Initializing Threat Detector (on-demand)...")
                threat_detector = ThreatDetector(camera_location="Main Camera")
                print("✓ Threat Detector initialized")
            
            # Lazy initialize fire detector (Roboflow model)
            if fire_detector is None and ROBOFLOW_AVAILABLE:
                print("Initializing Fire Detector (Roboflow moro-ai/2)...")
                fire_detector = InferenceHTTPClient(
                    api_url=FIRE_API_URL,
                    api_key=FIRE_API_KEY
                )
                print("✓ Fire Detector initialized")
            
            if frame_count % THREAT_DETECT_INTERVAL == 0:
                # Use cached face regions if available, otherwise detect
                face_regions = cached_face_regions if cached_face_regions else []
                
                # Process frame with threat detector
                threat_result = threat_detector.process_frame(frame, face_regions)
                
                # Update system state
                threats = threat_result['threats']
                system_state["hazard_detected"] = threat_result['has_critical_threat']
                system_state["violence_detected"] = threats['violence']['detected']
                system_state["crowd_detected"] = threats['crowd']['detected']
                system_state["detected_weapons"] = [w['class'] for w in threats['weapons']]
                system_state["detected_animals"] = [a['class'] for a in threats['animals']]
                system_state["current_people"] = threat_result['person_count']
                
                # ========================================
                # Fire/Smoke Detection using Roboflow
                # ========================================
                if fire_detector and ROBOFLOW_AVAILABLE:
                    try:
                        # Encode frame for Roboflow API
                        _, fire_buffer = cv2.imencode('.jpg', frame)
                        fire_img_b64 = base64.b64encode(fire_buffer).decode('utf-8')
                        
                        # Run inference with Roboflow model
                        fire_result = fire_detector.infer(fire_img_b64, model_id=FIRE_MODEL_ID)
                        fire_predictions = fire_result.get("predictions", [])
                        
                        # Process fire/smoke detections
                        if fire_predictions:
                            current_time = time.time()
                            
                            # Draw fire/smoke detections on frame
                            for pred in fire_predictions:
                                x, y, w, h = int(pred["x"]), int(pred["y"]), int(pred["width"]), int(pred["height"])
                                x1, y1 = x - w // 2, y - h // 2
                                x2, y2 = x + w // 2, y + h // 2
                                
                                # Red boxes for fire/smoke
                                cv2.rectangle(processed_frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
                                label = f'{pred["class"]} {pred["confidence"]:.2f}'
                                cv2.putText(processed_frame, label, (x1, y1 - 10), 
                                           cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)
                            
                            # Send alert with cooldown (both message and voice use add_voice_alert cooldown)
                            fire_classes = [p["class"] for p in fire_predictions]
                            fire_message = f"🔥 Fire/Smoke detected: {', '.join(fire_classes)}"
                            
                            # Use add_alert for message (has its own 30s cooldown)
                            add_alert("FIRE_DETECTED", fire_message, priority=True, model="THREAT")
                            system_state["hazard_detected"] = True
                            
                            # Use add_voice_alert for voice (has its own 30s cooldown)
                            add_voice_alert(
                                "FIRE_DETECTED", 
                                fire_message, 
                                'Fire alert! Fire or smoke has been detected. Please evacuate immediately.',
                                priority='CRITICAL',
                                action='activate_siren'
                            )
                            
                            # Auto-activate siren for fire
                            if not system_state['siren_active']:
                                system_state['siren_active'] = True
                                add_alert("SIREN", "Siren auto-activated due to fire detection", priority=True, model="THREAT")
                                
                    except Exception as e:
                        print(f"Fire detection error: {e}")
                
                # Process regular threat alerts
                for alert in threat_result['alerts']:
                    add_alert(alert['type'], alert['message'], priority=True, model="THREAT")
                    
                    # Use add_voice_alert for voice (has 30s cooldown)
                    if 'voice_message' in alert:
                        add_voice_alert(
                            alert['type'],
                            alert['message'],
                            alert['voice_message'],
                            priority=alert['priority'],
                            action=alert.get('action', 'none')
                        )
                    
                    if alert.get('action') == 'activate_siren' and not system_state['siren_active']:
                        system_state['siren_active'] = True
                        add_alert("SIREN", "Siren auto-activated", priority=True, model="THREAT")
            
            # Always draw threats from cache
            if threat_detector:
                processed_frame = threat_detector.draw_threats_on_frame(processed_frame)
        
        # ========================================
        # Model 5: Object Detection (every 3 frames)
        # ========================================
        if system_state["active_models"]["MODEL_5_ASSETS"]:
            if frame_count % OBJECT_DETECT_INTERVAL == 0:
                detections, total_v, current_p, pets = object_detector.detect_and_track(frame)
                system_state["total_visitors"] = total_v
                system_state["current_people"] = current_p
                system_state["pets_detected"] = pets
                system_state["objects_in_scene"] = list(set([d['class'] for d in detections]))
                
                # Store for drawing
                system_state["_cached_detections"] = detections
            
            # Always draw cached detections
            for d in system_state.get("_cached_detections", []):
                x1, y1, x2, y2 = d['bbox']
                color = (0, 0, 255) if d['is_danger'] else (255, 200, 0) if d['is_pet'] else (255, 0, 0)
                cv2.rectangle(processed_frame, (x1, y1), (x2, y2), color, 2)
                cv2.putText(processed_frame, d['class'], (x1, y1-10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
        
        # ========================================
        # Timestamp and Frame Encoding
        # ========================================
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cv2.putText(processed_frame, timestamp, (10, frame.shape[0] - 10), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        
        # Encode frame (slightly lower quality for speed)
        _, buffer = cv2.imencode('.jpg', processed_frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
        with frame_lock:
            latest_frame = buffer.tobytes()
        
        # Target ~20 FPS for smoother performance
        time.sleep(0.05)
    
    camera.release()
    system_state["camera_active"] = False

def add_alert(alert_type, message, priority=False, model=""):
    """Add alert to system state and database with 30-second cooldown."""
    global alert_cooldowns
    
    current_timestamp = time.time()
    current_time_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Check 30-second cooldown for this alert type
    if alert_type in alert_cooldowns:
        time_since_last = current_timestamp - alert_cooldowns[alert_type]
        if time_since_last < ALERT_COOLDOWN_SECONDS:
            # Skip this alert - still in cooldown period
            return
    
    # Update cooldown timestamp
    alert_cooldowns[alert_type] = current_timestamp
    
    alert_data = {
        "type": alert_type,
        "message": message,
        "time": current_time_str,
        "priority": priority,
        "model": model
    }
    
    system_state['alerts'].insert(0, alert_data)
    system_state['alerts'] = system_state['alerts'][:20]
    
    print(f"📢 Alert: {alert_type} - {message}")
    
    # Save to database
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO events (type, message, timestamp, priority, model)
            VALUES (?, ?, ?, ?, ?)
        ''', (alert_type, message, current_time_str, 1 if priority else 0, model))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"DB Error: {e}")

def add_voice_alert(alert_type, message, voice_message, priority='HIGH', action='none'):
    """Add voice alert to threat_alerts with 30-second cooldown."""
    global voice_alert_cooldowns
    
    current_timestamp = time.time()
    
    # Check 30-second cooldown for this voice alert type
    if alert_type in voice_alert_cooldowns:
        time_since_last = current_timestamp - voice_alert_cooldowns[alert_type]
        if time_since_last < ALERT_COOLDOWN_SECONDS:
            # Skip this voice alert - still in cooldown period
            return False
    
    # Update cooldown timestamp
    voice_alert_cooldowns[alert_type] = current_timestamp
    
    voice_alert = {
        'type': alert_type,
        'message': message,
        'voice_message': voice_message,
        'action': action,
        'priority': priority,
        'timestamp': datetime.now().isoformat()
    }
    system_state["threat_alerts"] = [voice_alert] + system_state.get("threat_alerts", [])[:4]
    
    print(f"🔊 Voice Alert: {alert_type} - {voice_message}")
    return True

# ============================================
# API ROUTES
# ============================================

# --- Serve Frontend ---
@app.route('/')
def serve_frontend():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    if os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

# --- Camera Feed ---
@app.route('/api/video_feed')
def video_feed():
    def generate():
        while True:
            with frame_lock:
                if latest_frame is None:
                    time.sleep(0.1)
                    continue
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + latest_frame + b'\r\n')
            time.sleep(0.04)
    
    return Response(generate(), mimetype='multipart/x-mixed-replace; boundary=frame')

# --- System State ---
@app.route('/api/stats')
def get_stats():
    return jsonify(system_state)

# --- Camera Control ---
@app.route('/api/camera/start', methods=['POST'])
def start_camera():
    global running, camera_thread
    if not running:
        running = True
        camera_thread = threading.Thread(target=camera_loop, daemon=True)
        camera_thread.start()
        return jsonify({"success": True, "message": "Camera started"})
    return jsonify({"success": False, "message": "Camera already running"})

@app.route('/api/camera/stop', methods=['POST'])
def stop_camera():
    global running, camera, camera_thread
    running = False
    
    # Wait for the camera thread to finish (max 3 seconds)
    if camera_thread and camera_thread.is_alive():
        camera_thread.join(timeout=3.0)
    
    # Force release camera if still open
    if camera is not None:
        try:
            camera.release()
            camera = None
        except:
            pass
    
    system_state["camera_active"] = False
    print("✓ Camera stopped and released")
    return jsonify({"success": True, "message": "Camera stopped"})

# --- Model Toggle ---
@app.route('/api/models/toggle', methods=['POST'])
def toggle_model():
    data = request.json
    model = data.get('model')
    enabled = data.get('enabled', False)
    
    if model in system_state['active_models']:
        system_state['active_models'][model] = enabled
        return jsonify({"success": True, "model": model, "enabled": enabled})
    return jsonify({"success": False, "error": "Invalid model"})

@app.route('/api/models/status')
def get_models_status():
    return jsonify(system_state['active_models'])

# --- Face Enrollment ---
@app.route('/api/faces/enroll', methods=['POST'])
def enroll_face():
    data = request.json
    image = data.get('image')
    name = data.get('name')
    role = data.get('role', 'Guest')
    
    if not image or not name:
        return jsonify({"success": False, "error": "Image and name required"})
    
    result = face_manager.enroll_face_from_base64(image, name, role)
    return jsonify(result)

@app.route('/api/faces/enroll-multiple', methods=['POST'])
def enroll_multiple_faces():
    """Enroll multiple face images at once for better recognition."""
    data = request.json
    images = data.get('images', [])
    name = data.get('name')
    role = data.get('role', 'Guest')
    
    if not images or not name:
        return jsonify({"success": False, "error": "Images array and name required"})
    
    if len(images) < 1:
        return jsonify({"success": False, "error": "At least 1 image required"})
    
    result = face_manager.enroll_multiple_faces(images, name, role)
    return jsonify(result)

@app.route('/api/faces/list')
def list_faces():
    faces = face_manager.get_enrolled_faces()
    return jsonify({"success": True, "faces": faces})

@app.route('/api/faces/delete', methods=['POST'])
def delete_face():
    data = request.json
    name = data.get('name')
    
    if not name:
        return jsonify({"success": False, "error": "Name required"})
    
    result = face_manager.delete_face(name)
    return jsonify(result)

@app.route('/api/faces/reload', methods=['POST'])
def reload_faces():
    """Reload and retrain the face recognition model with all enrolled faces."""
    try:
        face_manager.load_known_faces()
        enrolled_count = len(face_manager.get_enrolled_faces())
        return jsonify({
            "success": True, 
            "message": f"Face model reloaded with {enrolled_count} enrolled faces",
            "enrolled_count": enrolled_count,
            "is_trained": face_manager.is_trained
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

# --- Pet Enrollment ---
@app.route('/api/pets/enroll', methods=['POST'])
def enroll_pet():
    data = request.json
    image = data.get('image')
    name = data.get('name')
    pet_type = data.get('type', 'dog')
    restricted = data.get('restricted_area', True)
    
    if not image or not name:
        return jsonify({"success": False, "error": "Image and name required"})
    
    result = pet_manager.enroll_pet_from_base64(image, name, pet_type, restricted)
    return jsonify(result)

@app.route('/api/pets/list')
def list_pets():
    pets = pet_manager.get_enrolled_pets()
    return jsonify({"success": True, "pets": pets})

@app.route('/api/pets/delete', methods=['POST'])
def delete_pet():
    data = request.json
    name = data.get('name')
    
    if not name:
        return jsonify({"success": False, "error": "Name required"})
    
    result = pet_manager.delete_pet(name)
    return jsonify(result)

# --- Siren Control ---
@app.route('/api/siren/toggle', methods=['POST'])
def toggle_siren():
    system_state['siren_active'] = not system_state['siren_active']
    status = "activated" if system_state['siren_active'] else "deactivated"
    add_alert("SIREN", f"Siren {status}", priority=True, model="SECURITY")
    return jsonify({"success": True, "siren_active": system_state['siren_active']})

# --- Alerts & History ---
@app.route('/api/alerts')
def get_alerts():
    return jsonify({"success": True, "alerts": system_state['alerts']})

@app.route('/api/threat-alerts')
def get_threat_alerts():
    """Get threat alerts with voice messages for TTS."""
    alerts = system_state.get('threat_alerts', [])
    # Clear alerts after fetching
    system_state['threat_alerts'] = []
    return jsonify({
        "success": True, 
        "alerts": alerts,
        "violence_detected": system_state.get('violence_detected', False),
        "crowd_detected": system_state.get('crowd_detected', False),
        "hazard_detected": system_state.get('hazard_detected', False),
        "siren_active": system_state.get('siren_active', False)
    })

@app.route('/api/history/events')
def get_event_history():
    limit = request.args.get('limit', 50, type=int)
    model = request.args.get('model', '')
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    if model:
        cursor.execute('SELECT * FROM events WHERE model = ? ORDER BY timestamp DESC LIMIT ?', (model, limit))
    else:
        cursor.execute('SELECT * FROM events ORDER BY timestamp DESC LIMIT ?', (limit,))
    
    events = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify({"success": True, "events": events})

@app.route('/api/history/visitors')
def get_visitor_history():
    date = request.args.get('date', datetime.now().strftime('%Y-%m-%d'))
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM visitors WHERE date = ? ORDER BY entry_time DESC', (date,))
    visitors = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify({"success": True, "visitors": visitors})

@app.route('/api/history/attendance')
def get_attendance():
    date = request.args.get('date', datetime.now().strftime('%Y-%m-%d'))
    
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM attendance WHERE date = ? ORDER BY check_in DESC', (date,))
    records = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify({"success": True, "attendance": records})

# --- Snapshots ---
@app.route('/snapshots/<path:filename>')
def get_snapshot(filename):
    return send_from_directory('snapshots', filename)

# ============================================
# VOICE ENROLLMENT (from moro_final/enroll_face.py)
# ============================================

@app.route('/api/voice/init', methods=['POST'])
def init_voice():
    """Initialize audio monitor for voice-guided enrollment."""
    global audio_monitor
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        return jsonify({"success": True, "message": "Audio initialized"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

@app.route('/api/voice/speak', methods=['POST'])
def voice_speak():
    """Speak text using TTS."""
    global audio_monitor
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        
        data = request.json
        text = data.get('text', '')
        lang = data.get('lang', 'en')
        
        if text:
            audio_monitor.speak(text, lang)
            return jsonify({"success": True})
        return jsonify({"success": False, "error": "No text provided"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

@app.route('/api/voice/listen', methods=['POST'])
def voice_listen():
    """Listen for speech and transcribe."""
    global audio_monitor
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        
        data = request.json
        seconds = data.get('seconds', 4)
        
        text, lang = audio_monitor._record_and_transcribe(seconds=seconds)
        return jsonify({
            "success": True if text else False,
            "text": text,
            "language": lang
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e), "text": "", "language": "en"})

@app.route('/api/voice/enroll/start', methods=['POST'])
def start_voice_enrollment():
    """Start voice-guided enrollment process."""
    global audio_monitor, voice_enrollment_state
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        
        voice_enrollment_state["active"] = True
        voice_enrollment_state["step"] = "welcome"
        
        # Welcome message
        audio_monitor.speak("Welcome to enrollment. What is your name?")
        
        voice_enrollment_state["step"] = "listening_name"
        
        return jsonify({
            "success": True, 
            "step": "listening_name",
            "message": "Listening for name..."
        })
    except Exception as e:
        voice_enrollment_state["active"] = False
        return jsonify({"success": False, "error": str(e)})

@app.route('/api/voice/enroll/get-name', methods=['POST'])
def voice_get_name():
    """Listen for person's name via voice."""
    global audio_monitor, voice_enrollment_state
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        
        # Listen for name
        name, lang = audio_monitor._record_and_transcribe(seconds=4)
        
        if not name or name.strip() == "":
            name = f"Guest_{int(time.time())}"
            print(f"No name detected, using default: {name}")
        else:
            name = name.replace(".", "").strip()
            print(f"Enrolling: {name}")
        
        voice_enrollment_state["name"] = name
        voice_enrollment_state["language"] = lang
        voice_enrollment_state["step"] = "capturing"
        
        # Provide feedback
        audio_monitor.speak(f"Okay {name}. Please look at the camera to capture your face.")
        
        return jsonify({
            "success": True,
            "name": name,
            "language": lang,
            "step": "capturing"
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

@app.route('/api/voice/enroll/confirm', methods=['POST'])
def voice_confirm_enrollment():
    """Confirm successful enrollment with voice feedback."""
    global audio_monitor, voice_enrollment_state
    try:
        if audio_monitor is None:
            audio_monitor = AudioMonitor()
        
        data = request.json
        name = data.get('name', voice_enrollment_state.get("name", "Person"))
        success = data.get('success', True)
        
        if success:
            audio_monitor.speak(f"Success. {name} has been added to the system.")
            voice_enrollment_state["step"] = "complete"
        else:
            error_msg = data.get('error', 'Face not clear')
            audio_monitor.speak(f"Error. {error_msg}. Please try again.")
            voice_enrollment_state["step"] = "error"
        
        return jsonify({
            "success": True,
            "step": voice_enrollment_state["step"]
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

@app.route('/api/voice/enroll/cancel', methods=['POST'])
def cancel_voice_enrollment():
    """Cancel voice enrollment process."""
    global voice_enrollment_state
    voice_enrollment_state = {
        "active": False,
        "step": "idle",
        "name": "",
        "language": "en"
    }
    return jsonify({"success": True})

@app.route('/api/voice/status')
def get_voice_status():
    """Get current voice enrollment state."""
    return jsonify({
        "success": True,
        "state": voice_enrollment_state
    })

@app.route('/api/voice/stop', methods=['POST'])
def stop_voice():
    """Stop audio monitor."""
    global audio_monitor
    try:
        if audio_monitor:
            audio_monitor.stop()
            audio_monitor = None
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)})

# ============================================
# MAIN
# ============================================

if __name__ == '__main__':
    print("\n" + "="*50)
    print("  MORO AI - Integrated Surveillance System")
    print("="*50)
    print("\n📡 Starting server on http://localhost:5001")
    print("📹 Camera will start when you click 'Start Camera' in the dashboard")
    print("\nPress Ctrl+C to stop\n")
    
    app.run(host='0.0.0.0', port=5001, debug=False, threaded=True)
