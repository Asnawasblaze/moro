"""
MORO AI - Model 2: Threat & Safety Detection (OPTIMIZED)
=========================================================
Highly optimized threat detection - runs YOLO only ONCE per frame.
"""

import cv2
import numpy as np
from datetime import datetime
from ultralytics import YOLO

class ThreatDetector:
    """
    Optimized Threat & Safety Detection Model.
    Key optimization: Single YOLO inference per frame.
    """
    
    def __init__(self, camera_location="Main Camera"):
        self.camera_location = camera_location
        
        # Load YOLO model ONCE
        print("Loading Threat Detection Model...")
        try:
            self.model = YOLO('yolov8n.pt')
            self.model_available = True
            print("✓ YOLO model loaded for threat detection")
        except Exception as e:
            print(f"✗ Could not load YOLO: {e}")
            self.model_available = False
        
        # ==========================================
        # THREAT CATEGORIES (for classification)
        # ==========================================
        self.dangerous_animals = {'bear', 'elephant', 'tiger', 'lion', 'wolf'}
        self.farm_animals = {'cow', 'horse', 'sheep', 'goat'}
        self.common_animals = {'dog', 'cat', 'bird'}
        self.weapons = {'knife', 'scissors', 'baseball bat'}
        
        # ==========================================
        # FIRE/SMOKE DETECTION (simplified)
        # ==========================================
        self.fire_counter = 0
        self.smoke_counter = 0
        self.FIRE_THRESHOLD = 10
        self.SMOKE_THRESHOLD = 8
        self.last_fire_bbox = None
        
        # Background subtractor (shared)
        self.fgbg = cv2.createBackgroundSubtractorMOG2(
            history=150, varThreshold=50, detectShadows=False
        )
        
        # ==========================================
        # VIOLENCE DETECTION (motion-based)
        # ==========================================
        self.prev_gray = None
        self.violence_score = 0
        self.VIOLENCE_THRESHOLD = 0.5
        
        # ==========================================
        # CROWD DETECTION
        # ==========================================
        self.CROWD_THRESHOLD = 5
        
        # ==========================================
        # ALERT STATE & COOLDOWNS
        # ==========================================
        self.active_threats = {
            'fire': {'detected': False, 'bbox': None},
            'smoke': {'detected': False},
            'animals': [],
            'weapons': [],
            'violence': {'detected': False, 'confidence': 0},
            'crowd': {'detected': False, 'count': 0}
        }
        
        self.alert_cooldowns = {
            'fire': 0, 'smoke': 0, 'animal': 0,
            'weapon': 0, 'violence': 0, 'crowd': 0
        }
        self.COOLDOWN_FRAMES = 50  # ~2.5 seconds
        
        # ==========================================
        # CACHED YOLO RESULTS (key optimization!)
        # ==========================================
        self.cached_persons = []
        self.cached_animals = []
        self.cached_weapons = []
        
    def _run_yolo_once(self, frame, conf_threshold=0.35):
        """
        Run YOLO detection ONCE and categorize all results.
        This is the key optimization - single inference for all detections.
        """
        persons = []
        animals = []
        weapons = []
        
        if not self.model_available:
            return persons, animals, weapons
        
        try:
            results = self.model(frame, verbose=False, conf=conf_threshold)[0]
            
            if results.boxes:
                for box in results.boxes:
                    cls_idx = int(box.cls[0])
                    cls_name = self.model.names[cls_idx].lower()
                    conf = float(box.conf[0])
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    bbox = (x1, y1, x2, y2)
                    
                    detection = {
                        'class': cls_name,
                        'confidence': conf,
                        'bbox': bbox
                    }
                    
                    # Categorize
                    if cls_name == 'person':
                        persons.append(bbox)
                    elif cls_name in self.weapons:
                        detection['danger_level'] = 'CRITICAL'
                        weapons.append(detection)
                    elif cls_name in self.dangerous_animals:
                        detection['danger_level'] = 'HIGH'
                        animals.append(detection)
                    elif cls_name in self.farm_animals:
                        detection['danger_level'] = 'MEDIUM'
                        animals.append(detection)
                    elif cls_name in self.common_animals:
                        detection['danger_level'] = 'LOW'
                        animals.append(detection)
            
        except Exception as e:
            print(f"YOLO detection error: {e}")
        
        return persons, animals, weapons
    
    def _detect_fire_fast(self, frame, face_regions=None):
        """Optimized fire detection using simple color thresholding."""
        try:
            # Convert to HSV (faster than YCrCb for simple detection)
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # Fire color range in HSV (red-orange-yellow)
            lower1 = np.array([0, 100, 150])
            upper1 = np.array([15, 255, 255])
            lower2 = np.array([165, 100, 150])
            upper2 = np.array([180, 255, 255])
            
            mask1 = cv2.inRange(hsv, lower1, upper1)
            mask2 = cv2.inRange(hsv, lower2, upper2)
            fire_mask = cv2.bitwise_or(mask1, mask2)
            
            # Motion check
            fgmask = self.fgbg.apply(frame, learningRate=0.01)
            fire_mask = cv2.bitwise_and(fire_mask, fgmask)
            
            # Exclude face regions
            if face_regions:
                for (fx, fy, fw, fh) in face_regions:
                    m = int(max(fw, fh) * 0.5)
                    fire_mask[max(0,fy-m):fy+fh+m, max(0,fx-m):fx+fw+m] = 0
            
            # Find significant fire regions
            contours, _ = cv2.findContours(fire_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            for cnt in contours:
                area = cv2.contourArea(cnt)
                if area > 3000:
                    x, y, w, h = cv2.boundingRect(cnt)
                    # Check if region is actually bright/red
                    roi = frame[y:y+h, x:x+w]
                    if roi.size > 0:
                        mean_b, mean_g, mean_r = cv2.mean(roi)[:3]
                        if mean_r > 180 and mean_r > mean_b + 60:
                            self.fire_counter = min(self.fire_counter + 2, self.FIRE_THRESHOLD + 3)
                            self.last_fire_bbox = (x, y, x+w, y+h)
                            break
            else:
                self.fire_counter = max(0, self.fire_counter - 1)
            
            detected = self.fire_counter >= self.FIRE_THRESHOLD
            return detected, self.last_fire_bbox if detected else None
            
        except:
            return False, None
    
    def _detect_smoke_fast(self, frame):
        """Optimized smoke detection."""
        try:
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # Smoke: low saturation, medium-high value
            lower = np.array([0, 0, 100])
            upper = np.array([180, 50, 220])
            smoke_mask = cv2.inRange(hsv, lower, upper)
            
            # Combine with motion
            fgmask = self.fgbg.apply(frame, learningRate=0.005)
            smoke_mask = cv2.bitwise_and(smoke_mask, fgmask)
            
            # Check for large smoke regions
            if np.sum(smoke_mask) > 50000:  # Significant area
                self.smoke_counter = min(self.smoke_counter + 1, self.SMOKE_THRESHOLD + 2)
            else:
                self.smoke_counter = max(0, self.smoke_counter - 1)
            
            return self.smoke_counter >= self.SMOKE_THRESHOLD
            
        except:
            return False
    
    def _detect_violence_fast(self, frame, person_boxes):
        """Optimized violence detection based on motion in person areas."""
        if len(person_boxes) < 2:
            self.violence_score = max(0, self.violence_score - 0.1)
            return False, self.violence_score
        
        try:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            gray = cv2.GaussianBlur(gray, (15, 15), 0)
            
            if self.prev_gray is None:
                self.prev_gray = gray
                return False, 0
            
            # Frame difference
            diff = cv2.absdiff(self.prev_gray, gray)
            _, thresh = cv2.threshold(diff, 30, 255, cv2.THRESH_BINARY)
            
            # Calculate motion in person regions
            total_motion = 0
            for (x1, y1, x2, y2) in person_boxes:
                region = thresh[y1:y2, x1:x2]
                if region.size > 0:
                    total_motion += np.mean(region)
            
            avg_motion = total_motion / len(person_boxes)
            
            # Check proximity
            close_pairs = 0
            for i, b1 in enumerate(person_boxes):
                for b2 in person_boxes[i+1:]:
                    c1 = ((b1[0]+b1[2])/2, (b1[1]+b1[3])/2)
                    c2 = ((b2[0]+b2[2])/2, (b2[1]+b2[3])/2)
                    dist = np.sqrt((c1[0]-c2[0])**2 + (c1[1]-c2[1])**2)
                    avg_size = ((b1[2]-b1[0]) + (b2[2]-b2[0])) / 2
                    if dist < avg_size * 1.5:
                        close_pairs += 1
            
            # Violence score
            if close_pairs > 0 and avg_motion > 30:
                self.violence_score = min(1.0, self.violence_score + 0.15)
            else:
                self.violence_score = max(0, self.violence_score - 0.05)
            
            self.prev_gray = gray
            return self.violence_score > self.VIOLENCE_THRESHOLD, self.violence_score
            
        except:
            return False, 0
    
    def process_frame(self, frame, face_regions=None):
        """
        Main processing function - OPTIMIZED.
        Runs YOLO only ONCE per frame.
        """
        # Decrement cooldowns
        for key in self.alert_cooldowns:
            self.alert_cooldowns[key] = max(0, self.alert_cooldowns[key] - 1)
        
        # ===== SINGLE YOLO INFERENCE =====
        persons, animals, weapons = self._run_yolo_once(frame)
        
        # Cache results
        self.cached_persons = persons
        self.cached_animals = animals
        self.cached_weapons = weapons
        
        # ===== FIRE DETECTION (no YOLO) =====
        fire_detected, fire_bbox = self._detect_fire_fast(frame, face_regions)
        self.active_threats['fire'] = {'detected': fire_detected, 'bbox': fire_bbox}
        
        # ===== SMOKE DETECTION (no YOLO) =====
        smoke_detected = self._detect_smoke_fast(frame)
        self.active_threats['smoke'] = {'detected': smoke_detected}
        
        # ===== ANIMAL & WEAPON DETECTION (from cached YOLO) =====
        self.active_threats['animals'] = animals
        self.active_threats['weapons'] = weapons
        
        # ===== CROWD DETECTION (from cached YOLO) =====
        person_count = len(persons)
        is_crowd = person_count >= self.CROWD_THRESHOLD
        self.active_threats['crowd'] = {
            'detected': is_crowd and self.alert_cooldowns['crowd'] <= 0,
            'count': person_count
        }
        if is_crowd and self.alert_cooldowns['crowd'] <= 0:
            self.alert_cooldowns['crowd'] = self.COOLDOWN_FRAMES * 3
        
        # ===== VIOLENCE DETECTION (uses cached persons) =====
        violence_detected, violence_conf = self._detect_violence_fast(frame, persons)
        self.active_threats['violence'] = {
            'detected': violence_detected,
            'confidence': violence_conf
        }
        
        # Compile alerts
        alerts = self._compile_alerts()
        
        return {
            'threats': self.active_threats,
            'alerts': alerts,
            'person_count': person_count,
            'has_critical_threat': len(weapons) > 0 or fire_detected or violence_detected
        }
    
    def _compile_alerts(self):
        """Compile alerts with voice messages."""
        alerts = []
        
        # Fire
        if self.active_threats['fire']['detected'] and self.alert_cooldowns['fire'] <= 0:
            alerts.append({
                'type': 'FIRE', 'priority': 'CRITICAL',
                'message': f"🔥 Fire detected in {self.camera_location}!",
                'voice_message': f"Warning! Fire detected in {self.camera_location}.",
                'action': 'evacuate'
            })
            self.alert_cooldowns['fire'] = self.COOLDOWN_FRAMES * 2
        
        # Smoke
        if self.active_threats['smoke']['detected'] and self.alert_cooldowns['smoke'] <= 0:
            alerts.append({
                'type': 'SMOKE', 'priority': 'HIGH',
                'message': f"💨 Smoke detected in {self.camera_location}!",
                'voice_message': f"Smoke detected in {self.camera_location}.",
                'action': 'investigate'
            })
            self.alert_cooldowns['smoke'] = self.COOLDOWN_FRAMES * 2
        
        # Weapons
        for weapon in self.active_threats['weapons']:
            if self.alert_cooldowns['weapon'] <= 0:
                alerts.append({
                    'type': 'WEAPON', 'priority': 'CRITICAL',
                    'message': f"🔪 {weapon['class'].upper()} detected!",
                    'voice_message': f"Danger! A {weapon['class']} has been detected.",
                    'action': 'alert_security'
                })
                self.alert_cooldowns['weapon'] = self.COOLDOWN_FRAMES
                break
        
        # Dangerous animals
        for animal in self.active_threats['animals']:
            if animal.get('danger_level') in ['HIGH', 'CRITICAL'] and self.alert_cooldowns['animal'] <= 0:
                alerts.append({
                    'type': 'WILD_ANIMAL', 'priority': 'HIGH',
                    'message': f"🐾 {animal['class'].upper()} detected!",
                    'voice_message': f"Warning! A {animal['class']} detected. Stay inside.",
                    'action': 'stay_inside'
                })
                self.alert_cooldowns['animal'] = self.COOLDOWN_FRAMES * 3
                break
        
        # Violence
        if self.active_threats['violence']['detected'] and self.alert_cooldowns['violence'] <= 0:
            alerts.append({
                'type': 'VIOLENCE', 'priority': 'CRITICAL',
                'message': f"⚠️ Fight detected in {self.camera_location}!",
                'voice_message': f"Alert! Fight detected in {self.camera_location}.",
                'action': 'activate_siren'
            })
            self.alert_cooldowns['violence'] = self.COOLDOWN_FRAMES * 3
        
        # Crowd
        if self.active_threats['crowd']['detected']:
            count = self.active_threats['crowd']['count']
            alerts.append({
                'type': 'CROWD', 'priority': 'MEDIUM',
                'message': f"👥 Crowd of {count} people in {self.camera_location}",
                'voice_message': f"Crowd of {count} people detected.",
                'action': 'monitor'
            })
        
        return alerts
    
    def draw_threats_on_frame(self, frame):
        """Draw detected threats on frame."""
        h, w = frame.shape[:2]
        
        # Fire
        if self.active_threats['fire']['detected'] and self.active_threats['fire']['bbox']:
            bbox = self.active_threats['fire']['bbox']
            cv2.rectangle(frame, (bbox[0], bbox[1]), (bbox[2], bbox[3]), (0, 0, 255), 3)
            cv2.putText(frame, "FIRE!", (bbox[0], bbox[1]-10), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 255), 2)
        
        # Smoke
        if self.active_threats['smoke']['detected']:
            cv2.putText(frame, "SMOKE", (10, 35), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (128, 128, 255), 2)
        
        # Weapons
        for weapon in self.active_threats['weapons']:
            bbox = weapon['bbox']
            cv2.rectangle(frame, (bbox[0], bbox[1]), (bbox[2], bbox[3]), (0, 0, 255), 3)
            cv2.putText(frame, f"WEAPON: {weapon['class'].upper()}", (bbox[0], bbox[1]-10), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        
        # Animals
        for animal in self.active_threats['animals']:
            bbox = animal['bbox']
            dl = animal.get('danger_level', 'LOW')
            color = (0, 0, 255) if dl in ['HIGH', 'CRITICAL'] else (0, 165, 255) if dl == 'MEDIUM' else (0, 255, 255)
            cv2.rectangle(frame, (bbox[0], bbox[1]), (bbox[2], bbox[3]), color, 2)
            cv2.putText(frame, animal['class'].upper(), (bbox[0], bbox[1]-10), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
        
        # Violence
        if self.active_threats['violence']['detected']:
            cv2.putText(frame, "FIGHT!", (w//2-60, 40), 
                        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 0, 255), 3)
        
        # Crowd
        if self.active_threats['crowd']['count'] >= self.CROWD_THRESHOLD:
            cv2.putText(frame, f"CROWD: {self.active_threats['crowd']['count']}", (10, h-30), 
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 165, 0), 2)
        
        return frame
