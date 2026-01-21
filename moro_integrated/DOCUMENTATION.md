# Moro AI - Complete Documentation

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Overview](#2-system-overview)
3. [Architecture](#3-architecture)
4. [AI Models Detailed Description](#4-ai-models-detailed-description)
5. [Web Application Features](#5-web-application-features)
6. [Backend Components](#6-backend-components)
7. [Frontend Components](#7-frontend-components)
8. [API Reference](#8-api-reference)
9. [Database Schema](#9-database-schema)
10. [Security & Privacy](#10-security--privacy)
11. [Technology Stack](#11-technology-stack)
12. [Future Roadmap](#12-future-roadmap)

---

## 1. Introduction

### What is Moro AI?

Moro AI is a unified computer vision platform that transforms standard camera feeds (CCTV or laptop webcams) into an intelligent monitoring system. The project uses a **Modular Micro-Model Architecture**, allowing users to toggle specific AI capabilities on and off independently via a centralized web dashboard.

### Key Philosophy

The core philosophy behind Moro AI is **"One Camera, Infinite Intelligence"**. Instead of requiring expensive specialized security hardware, Moro AI adds intelligence to any existing camera through software. Users can selectively enable only the features they need, optimizing both performance and resource usage.

### Target Users

- **Home Owners**: For family security and intrusion detection
- **Small Businesses**: For visitor management and theft prevention
- **Vehicle Owners**: For dashcam intelligence and road safety
- **Offices**: For staff attendance and occupancy monitoring

---

## 2. System Overview

### The Toggle & Replicate Logic

Moro AI features a unique "side-by-side replicated view" system. Even though only one camera is used, enabling a toggle creates a new neighboring camera window in the UI that displays the specific overlays for that model.

**How it works:**
- When you enable Model 1 (Security), you see the camera feed with face recognition overlays
- When you also enable Model 2 (Threat), a second view appears showing threat detection overlays
- All views show the same camera feed but with different AI processing visualizations
- This allows you to see exactly what each AI model is detecting simultaneously

### Modular Activation

Features only consume processing power when their respective toggle is ON. This means:
- If you only need face recognition, enable just Model 1
- If you need everything, enable all models
- The system dynamically adjusts resource usage based on active models

---

## 3. Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        WEB BROWSER                               │
│                    http://localhost:3000                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  Dashboard  │  │  Enrollment │  │  History & Settings     │  │
│  │   (Live)    │  │   Pages     │  │       Pages             │  │
│  └──────┬──────┘  └──────┬──────┘  └───────────┬─────────────┘  │
└─────────┼────────────────┼─────────────────────┼────────────────┘
          │                │                     │
          └────────────────┼─────────────────────┘
                           │ HTTP/REST API
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      FLASK BACKEND                               │
│                    http://localhost:5000                         │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    API Endpoints                             │ │
│  │  /api/stats  /api/video_feed  /api/faces/*  /api/pets/*    │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                           │                                      │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                  PROCESSING MODULES                          │ │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────────┐  │ │
│  │  │   Face   │ │  Object  │ │  Hazard  │ │     Audio      │  │ │
│  │  │ Manager  │ │ Detector │ │ Detector │ │    Monitor     │  │ │
│  │  └──────────┘ └──────────┘ └──────────┘ └────────────────┘  │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                           │                                      │
│                           ▼                                      │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    DATA STORAGE                              │ │
│  │  faces/     pets/      logs/surveillance.db    snapshots/   │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
               ┌───────────────────────┐
               │       WEBCAM          │
               │   (Video Capture)     │
               └───────────────────────┘
```

### Data Flow

1. **Camera Capture**: OpenCV captures frames from the webcam at ~25 FPS
2. **AI Processing**: Each active model processes the frame:
   - Face Manager identifies known/unknown faces
   - Object Detector finds people, objects, weapons, pets
   - Hazard Detector checks for fire/smoke
   - Audio Monitor listens for distress signals
3. **Frame Annotation**: Bounding boxes and labels are drawn on the frame
4. **Streaming**: Annotated frames are encoded as MJPEG and streamed to the frontend
5. **Event Logging**: Detected events are stored in SQLite database
6. **Frontend Display**: React app displays the live feed and updates stats every 2 seconds

---

## 4. AI Models Detailed Description

### Model 1: Home & Small Business Security

**Purpose**: Detect people entering view and identify them as known or unknown.

**Features:**

| Feature | Description |
|---------|-------------|
| **Human Detection** | Uses YOLO to detect all persons in the camera view |
| **Face Recognition** | LBPH algorithm identifies faces against enrolled database |
| **Unknown Person Alert** | Triggers alert when an unrecognized face is detected |
| **Two-Way Talk** | Speak through your device speaker to people near the camera |
| **Siren/Alarm Trigger** | Manually or automatically activate a siren alarm |

**How Face Recognition Works:**
1. User enrolls faces via the web interface (webcam capture or file upload)
2. Each face image is processed to extract facial features
3. The LBPH recognizer is trained on all enrolled faces
4. During live monitoring, detected faces are compared against the trained model
5. If confidence is below threshold (70%), the person is identified; otherwise marked as "Unknown"

**Use Cases:**
- Know when family members arrive home
- Get alerts when unknown visitors approach
- Deter intruders with siren functionality

---

### Model 2: Threat & Safety Detection

**Purpose**: Monitor for dangerous situations and emergency conditions.

**Features:**

| Feature | Description |
|---------|-------------|
| **Fire Detection** | YCbCr color space analysis + motion detection for flame identification |
| **Smoke Detection** | Grayscale analysis with motion to detect smoke patterns |
| **Wild Animal Detection** | YOLO-based detection for dogs, cats, wild animals |
| **Fight/Violence Detection** | Weapon detection (knife, bat, scissors) as violence indicators |
| **Audio Distress Detection** | Speech recognition for keywords: "help", "bachao", "fire", "emergency" |

**Fire Detection Algorithm:**
1. Convert frame to YCbCr color space (better for fire than HSV)
2. Apply fire detection rules based on research heuristics
3. Combine with motion detection (fire always flickers/moves)
4. Filter by area and brightness
5. Require persistence (8 consecutive frames) to confirm fire

**Use Cases:**
- Early fire/smoke warning before it spreads
- Alert when dangerous animals are near your property
- Emergency audio detection for elderly or vulnerable persons

---

### Model 3: Dashcam & Road Safety Mode

**Purpose**: Transform your camera into an intelligent dashcam.

**Features:**

| Feature | Description |
|---------|-------------|
| **Continuous Recording** | Records the entire journey |
| **Speed Display** | Shows current speed (requires GPS integration) |
| **Location Display** | Shows current location coordinates |
| **Front Vehicle Distance** | Estimates distance to vehicle ahead using bounding box analysis |
| **SOS Trigger** | Emergency button sends location and video to emergency contacts |
| **AI Voice Agent** | Speaks calming messages: "Help is on the way", "Be calm" |

**Distance Calculation:**
The system uses the apparent size of detected vehicles to estimate distance. When a vehicle's bounding box gets larger, it means the vehicle is getting closer. This is calculated using:
```
distance = (known_vehicle_width * focal_length) / perceived_width_in_pixels
```

**Use Cases:**
- Safe driving assistance
- Evidence in case of accidents
- Emergency response with location sharing

---

### Model 4: Smart Human Analytics

**Purpose**: Advanced analytics for businesses and organizations.

**Features:**

| Feature | Description |
|---------|-------------|
| **Face Recognition** | Same as Model 1 but with extended analytics |
| **Entry/Exit Count** | Tracks total number of people entering/leaving |
| **Occupancy Tracking** | Real-time count of people currently in the area |
| **Visitor Log** | Maintains history of who visited and when |
| **Staff Attendance** | Automatic check-in/check-out for staff members |

**Staff Attendance Logic:**
1. When enrolling a face, user marks them as "Staff"
2. First detection of a staff member each day = Check In
3. Last detection before end of day = Check Out
4. System calculates total hours automatically

**Use Cases:**
- Retail stores tracking customer footfall
- Offices tracking employee attendance
- Events monitoring crowd density

---

### Model 5: Object & Asset Monitoring

**Purpose**: Track objects, vehicles, and pets.

**Features:**

| Feature | Description |
|---------|-------------|
| **Object Detection** | Identifies vehicles, packages, tools, furniture |
| **Pet Detection** | Recognizes dogs, cats, birds with alerts |
| **Pet Boundary Alerts** | Notifies when pet leaves restricted area |
| **Theft Detection** | Alerts when unknown person moves registered objects |

**Pet Tracking:**
1. User enrolls pet photos with names and type (dog/cat/bird)
2. User can enable "Restricted Area Alerts"
3. When pet of matching type is detected, system tracks it
4. If pet moves outside defined boundaries, alert is triggered

**Use Cases:**
- Know when your pet goes outside
- Prevent package theft from porch
- Track valuable objects in warehouse

---

## 5. Web Application Features

### Dashboard (Main Screen)

The dashboard is the command center of Moro AI with the following sections:

**Header Section:**
- Application title: "Live Operations Center"
- Camera control buttons (Start/Stop Camera)
- Model toggle buttons

**Model Toggle Bar:**
Five toggle cards that enable/disable each AI model:
- Security (indigo color)
- Threat (red color)
- Dashcam (orange color)
- Analytics (blue color)
- Assets (green color)

**Camera Grid:**
Grid of camera feed windows, one for each active model. Each window shows:
- Live indicator (red pulsing dot when streaming)
- Model name in the header
- AI detection overlays (bounding boxes, labels)
- Model-specific controls (Talk, Siren, SOS buttons)

**Live Insights Section:**
Expandable accordion panels showing:
- Recent alerts with timestamps
- Model-specific statistics
- Charts and graphs for analytics
- Status indicators

---

### Face Enrollment Page

**Left Panel - Capture/Upload:**
- Live webcam preview
- "Open Camera" button to start webcam
- "Upload Photo" button for file selection
- "Capture Photo" button to take snapshot
- Name input field
- Role selector (Family / Staff / Guest)
- "Enroll Face" submit button

**Right Panel - Enrolled Faces:**
- Grid of enrolled faces with thumbnails
- Name and role displayed for each
- Delete button (appears on hover)
- Count of total enrolled faces

---

### Pet Enrollment Page

Similar to Face Enrollment with:
- Pet name input
- Pet type selector (Dog / Cat / Bird)
- "Restricted Area Alerts" toggle
- Grid of enrolled pets

---

### History Page

**Three Tabs:**
1. **Events Tab**: All detection events with type, message, timestamp, priority
2. **Visitors Tab**: Table of all visitors with entry/exit times
3. **Attendance Tab**: Staff check-in/check-out records with hours

**Features:**
- Filter by event type
- Date selection
- Refresh button
- Export functionality (future)

---

### Settings Page

**Sections:**

**Camera Settings:**
- Camera status indicator
- Low light mode toggle
- Record on alert toggle

**Notification Settings:**
- Push notifications toggle
- Sound alerts toggle
- Auto-siren toggle

**Security & Privacy:**
- Privacy information
- Data storage locations
- Danger zone (clear logs, delete all faces)

---

## 6. Backend Components

### app.py (Main Server)

The Flask application that serves as the central hub. Key responsibilities:
- Serving the frontend static files
- Providing REST API endpoints
- Managing the camera capture thread
- Coordinating all AI modules
- Storing events in the database

**Key Functions:**
- `camera_loop()`: Main processing loop running in a background thread
- `add_alert()`: Logs events to in-memory state and SQLite database
- `generate_frames()`: MJPEG streaming generator function

---

### face_manager.py

Handles all face recognition operations:

**FaceManager Class:**
- `__init__()`: Initializes LBPH recognizer and Haar cascade detector
- `load_known_faces()`: Loads face images and trains the recognizer
- `identify_faces(frame)`: Detects and identifies faces in a frame
- `enroll_face_from_base64()`: Enrolls face from web-uploaded image
- `get_enrolled_faces()`: Returns list of all enrolled faces with thumbnails
- `delete_face()`: Removes a face and retrains the model

**Technical Details:**
- Uses OpenCV's `cv2.face.LBPHFaceRecognizer`
- Face detection via `haarcascade_frontalface_default.xml`
- Confidence threshold: 70 (lower is better match)

---

### pet_manager.py

Manages pet enrollment and tracking:

**PetManager Class:**
- `enroll_pet_from_base64()`: Saves pet image and metadata
- `get_enrolled_pets()`: Returns list of enrolled pets
- `delete_pet()`: Removes a pet from the system
- `is_known_pet()`: Checks if detected pet matches enrolled pets

---

### detector.py

YOLO-based object detection:

**ObjectDetector Class:**
- Uses YOLOv8 nano model for speed
- Detects 80 COCO classes including persons, vehicles, animals
- Tracks unique person IDs for visitor counting
- Identifies dangerous objects (knife, bat, scissors)

---

### hazard.py

Fire and smoke detection:

**HazardDetector Class:**
- `detect_fire()`: Multi-stage fire detection algorithm
- `detect_smoke()`: Smoke detection using grayscale + motion

---

### audio_monitor.py

Voice and audio detection:

**AudioMonitor Class:**
- Continuous background listening for distress keywords
- Two-way conversation capability with TTS
- Supports English and Hindi languages

---

## 7. Frontend Components

### Page Components

| Component | Path | Purpose |
|-----------|------|---------|
| Dashboard | `/app` | Main monitoring interface |
| EnrollFaces | `/app/enroll-faces` | Face enrollment |
| EnrollPets | `/app/enroll-pets` | Pet enrollment |
| History | `/app/history` | Event and visitor logs |
| Settings | `/app/settings` | Configuration |
| Landing | `/` | Public landing page |
| Pricing | `/pricing` | Subscription plans |
| Docs | `/docs` | Documentation |
| Auth | `/auth` | Login/Signup |

### UI Components

| Component | Purpose |
|-----------|---------|
| Button | Reusable button with variants (primary, secondary, danger, etc.) |
| Toggle | On/off switch for settings |
| Card | Container with header and content |
| Sidebar | Navigation sidebar for app pages |
| Navbar | Top navigation bar |
| ThemeToggle | Dark/light mode switcher |

### Services

**api.ts**: Centralized API client with functions for:
- Camera control (start/stop)
- System stats fetching
- Model toggling
- Face/pet enrollment
- History retrieval

---

## 8. API Reference

### Camera Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/camera/start` | Start camera capture and processing |
| POST | `/api/camera/stop` | Stop camera capture |
| GET | `/api/video_feed` | MJPEG video stream |

### System Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stats` | Get current system state |
| GET | `/api/models/status` | Get status of all models |
| POST | `/api/models/toggle` | Enable/disable a model |

**Toggle Model Request Body:**
```json
{
  "model": "MODEL_1_SECURITY",
  "enabled": true
}
```

### Face Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/faces/enroll` | Enroll a new face |
| GET | `/api/faces/list` | Get all enrolled faces |
| POST | `/api/faces/delete` | Delete an enrolled face |

**Enroll Face Request Body:**
```json
{
  "image": "data:image/jpeg;base64,...",
  "name": "John Doe",
  "role": "Family"
}
```

### Pet Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/pets/enroll` | Enroll a new pet |
| GET | `/api/pets/list` | Get all enrolled pets |
| POST | `/api/pets/delete` | Delete an enrolled pet |

### Alert & History Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/alerts` | Get recent alerts |
| POST | `/api/siren/toggle` | Toggle siren on/off |
| GET | `/api/history/events` | Get event history |
| GET | `/api/history/visitors` | Get visitor log |
| GET | `/api/history/attendance` | Get staff attendance |

---

## 9. Database Schema

### Events Table
```sql
CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT,           -- Event type: FIRE, UNKNOWN_PERSON, etc.
    message TEXT,        -- Human-readable message
    timestamp DATETIME,  -- When the event occurred
    snapshot_path TEXT,  -- Path to captured image
    priority INTEGER,    -- 0 = normal, 1 = priority
    model TEXT          -- Which model detected this
);
```

### Visitors Table
```sql
CREATE TABLE visitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,          -- Visitor name (or "Unknown #X")
    role TEXT,          -- Family, Staff, Guest, Unknown
    status TEXT,        -- "In" or "Out"
    entry_time DATETIME,
    exit_time DATETIME,
    date TEXT           -- YYYY-MM-DD for easy filtering
);
```

### Attendance Table
```sql
CREATE TABLE attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,           -- Staff member name
    check_in DATETIME,   -- First seen today
    check_out DATETIME,  -- Last seen today
    date TEXT,           -- YYYY-MM-DD
    total_hours REAL     -- Calculated hours worked
);
```

---

## 10. Security & Privacy

### Local Processing

**All AI processing happens locally on your device.** Your video feed is never sent to any external server. This ensures:

- Complete privacy of your camera footage
- No internet dependency for AI features
- No monthly cloud processing fees
- Full data ownership

### Data Storage

| Data Type | Location | Format |
|-----------|----------|--------|
| Enrolled Faces | `backend/faces/` | JPEG images |
| Face Metadata | `backend/faces/metadata.json` | JSON |
| Enrolled Pets | `backend/pets/` | JPEG images |
| Pet Metadata | `backend/pets/metadata.json` | JSON |
| Event Logs | `backend/logs/surveillance.db` | SQLite |
| Alert Snapshots | `backend/snapshots/` | JPEG images |

### Network Security

- Backend runs on localhost by default
- CORS enabled only for local development
- No external API calls except for speech recognition (if enabled)

---

## 11. Technology Stack

### Backend

| Technology | Purpose |
|------------|---------|
| Python 3.8+ | Programming language |
| Flask | Web framework |
| Flask-CORS | Cross-origin resource sharing |
| OpenCV | Image/video processing |
| OpenCV Contrib | Face recognition (LBPH) |
| Ultralytics YOLOv8 | Object detection |
| SQLite | Database |
| PyAudio | Audio capture |
| SpeechRecognition | Voice-to-text |
| gTTS | Text-to-speech |

### Frontend

| Technology | Purpose |
|------------|---------|
| React 18 | UI framework |
| TypeScript | Type-safe JavaScript |
| Vite | Build tool |
| TailwindCSS | Styling |
| React Router | Navigation |
| Recharts | Charts and graphs |
| Lucide React | Icons |

---

## 12. Future Roadmap

### Planned Features

| Feature | Priority | Description |
|---------|----------|-------------|
| RTSP Support | High | Connect to IP cameras and NVRs |
| Mobile App | High | React Native companion app |
| Cloud Backup | Medium | Optional encrypted backup of logs |
| Multi-Camera | Medium | Support multiple camera feeds |
| Zone Definition | Medium | Draw zones for specific alerts |
| License Plate | Low | Vehicle license plate recognition |
| Emotion Detection | Low | Detect emotional states |

### Performance Improvements

- GPU acceleration with CUDA
- Model quantization for faster inference
- WebRTC for lower latency streaming

---

## Conclusion

Moro AI represents a comprehensive approach to intelligent surveillance that prioritizes:

1. **Modularity**: Use only what you need
2. **Privacy**: All processing stays local
3. **Accessibility**: Web-based interface works on any device
4. **Extensibility**: Easy to add new AI models and features

The system is designed to grow with your needs, from a simple home security setup to a full-featured business analytics platform.

---

*Documentation Version: 1.0*
*Last Updated: December 30, 2025*
*Project: Moro AI - Integrated Surveillance System*
