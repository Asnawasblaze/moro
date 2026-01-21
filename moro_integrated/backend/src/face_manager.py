import cv2
import os
import numpy as np
import base64
import json
from datetime import datetime

class FaceManager:
    def __init__(self, faces_dir="faces"):
        self.faces_dir = faces_dir
        self.known_face_encodings = []
        self.known_face_names = []
        self.face_metadata = {}  # Store metadata like role, enrollment date
        
        # Using OpenCV's built-in LBPH Face Recognizer with improved parameters
        # Lower radius and more neighbors for better local feature extraction
        self.recognizer = cv2.face.LBPHFaceRecognizer_create(
            radius=2,       # Increased from 1 for better scale invariance
            neighbors=8,
            grid_x=8,
            grid_y=8,
            threshold=150   # Increased threshold for more tolerance (was 100)
        )
        
        # Load multiple cascade classifiers for different face angles
        self.face_cascade_frontal = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        self.face_cascade_frontal_alt = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_alt.xml'
        )
        self.face_cascade_frontal_alt2 = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_alt2.xml'
        )
        self.face_cascade_profile = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_profileface.xml'
        )
        
        # Keep backward compatibility
        self.face_cascade = self.face_cascade_frontal
        
        self.label_map = {}  # Map ID to Name
        self.name_to_id = {}  # Map Name to ID
        self.metadata_file = os.path.join(faces_dir, "metadata.json")
        self.model_file = os.path.join(faces_dir, "face_model.yml")
        self.is_trained = False
        
        self._load_metadata()
        self.load_known_faces()

    def _load_metadata(self):
        """Load face metadata from JSON file."""
        if os.path.exists(self.metadata_file):
            try:
                with open(self.metadata_file, 'r') as f:
                    self.face_metadata = json.load(f)
            except:
                self.face_metadata = {}
        else:
            self.face_metadata = {}

    def _save_metadata(self):
        """Save face metadata to JSON file."""
        os.makedirs(self.faces_dir, exist_ok=True)
        with open(self.metadata_file, 'w') as f:
            json.dump(self.face_metadata, f, indent=2)

    def _preprocess_face(self, face_img, target_size=(100, 100)):
        """Preprocess face image for better recognition."""
        # Resize to consistent size
        resized = cv2.resize(face_img, target_size)
        # Apply histogram equalization for better contrast
        equalized = cv2.equalizeHist(resized)
        return equalized

    def _detect_faces_multi_angle(self, gray, min_size=(30, 30)):
        """
        OPTIMIZED: Detect faces using primary cascade with fallback.
        Reduced from 5 cascades to 1-2 for better performance.
        """
        # Primary detection with default frontal cascade (fastest)
        faces = self.face_cascade_frontal.detectMultiScale(
            gray, 
            scaleFactor=1.15,  # Slightly less sensitive but faster
            minNeighbors=4,    # Balance between speed and accuracy
            minSize=min_size,
            flags=cv2.CASCADE_SCALE_IMAGE
        )
        
        if len(faces) > 0:
            return [tuple(f) for f in faces]
        
        # Fallback: Try alt cascade only if primary found nothing
        faces_alt = self.face_cascade_frontal_alt.detectMultiScale(
            gray,
            scaleFactor=1.2,
            minNeighbors=4,
            minSize=min_size
        )
        
        return [tuple(f) for f in faces_alt]

    def _merge_overlapping_boxes(self, boxes, overlap_threshold=0.5):
        """Merge overlapping bounding boxes using Non-Maximum Suppression."""
        if len(boxes) == 0:
            return []
        
        boxes = np.array(boxes)
        x1 = boxes[:, 0]
        y1 = boxes[:, 1]
        x2 = boxes[:, 0] + boxes[:, 2]
        y2 = boxes[:, 1] + boxes[:, 3]
        areas = boxes[:, 2] * boxes[:, 3]
        
        # Sort by area (largest first)
        indices = np.argsort(areas)[::-1]
        
        keep = []
        while len(indices) > 0:
            i = indices[0]
            keep.append(i)
            
            if len(indices) == 1:
                break
            
            # Calculate overlap with remaining boxes
            xx1 = np.maximum(x1[i], x1[indices[1:]])
            yy1 = np.maximum(y1[i], y1[indices[1:]])
            xx2 = np.minimum(x2[i], x2[indices[1:]])
            yy2 = np.minimum(y2[i], y2[indices[1:]])
            
            w = np.maximum(0, xx2 - xx1)
            h = np.maximum(0, yy2 - yy1)
            
            overlap = (w * h) / areas[indices[1:]]
            
            # Keep boxes with low overlap
            indices = indices[1:][overlap < overlap_threshold]
        
        return [tuple(boxes[i]) for i in keep]

    def _augment_face_for_training(self, face_img):
        """
        Create augmented versions of a face image to improve recognition from different angles.
        Returns list of augmented images.
        """
        augmented = [face_img]
        
        # Horizontal flip (helps with left/right profile recognition)
        flipped = cv2.flip(face_img, 1)
        augmented.append(flipped)
        
        # Slight rotations (-15, -10, -5, 5, 10, 15 degrees)
        h, w = face_img.shape[:2]
        center = (w // 2, h // 2)
        
        for angle in [-15, -10, -5, 5, 10, 15]:
            M = cv2.getRotationMatrix2D(center, angle, 1.0)
            rotated = cv2.warpAffine(face_img, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
            augmented.append(rotated)
            
            # Also add flipped rotated version
            flipped_rotated = cv2.flip(rotated, 1)
            augmented.append(flipped_rotated)
        
        # Brightness variations
        for gamma in [0.8, 1.2]:
            inv_gamma = 1.0 / gamma
            table = np.array([((i / 255.0) ** inv_gamma) * 255 for i in range(256)]).astype("uint8")
            brightened = cv2.LUT(face_img, table)
            augmented.append(brightened)
        
        return augmented

    def load_known_faces(self):
        """Load images and train the LBPH recognizer with multiple images per person and data augmentation."""
        if not os.path.exists(self.faces_dir):
            os.makedirs(self.faces_dir)
            return

        faces = []
        labels = []
        current_id = 0
        self.label_map = {}
        self.name_to_id = {}
        processed_names = set()

        # First, check for person directories (new multi-image format)
        for item in os.listdir(self.faces_dir):
            item_path = os.path.join(self.faces_dir, item)
            
            # Check if it's a directory (person folder)
            if os.path.isdir(item_path) and item != "__pycache__":
                name = item
                if name in processed_names:
                    continue
                    
                processed_names.add(name)
                self.label_map[current_id] = name
                self.name_to_id[name] = current_id
                
                # Load all images from this person's folder
                image_count = 0
                for img_file in os.listdir(item_path):
                    if img_file.endswith((".jpg", ".png", ".jpeg")) and img_file != "thumbnail.jpg":
                        image_path = os.path.join(item_path, img_file)
                        img = cv2.imread(image_path)
                        if img is None:
                            continue
                            
                        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                        
                        # Detect face using multi-angle detection
                        detected_faces = self._detect_faces_multi_angle(gray)
                        
                        if len(detected_faces) == 0:
                            # If no face detected, use the whole image (it might be already cropped)
                            processed_face = self._preprocess_face(gray)
                            
                            # Apply augmentation for better angle tolerance
                            augmented_faces = self._augment_face_for_training(processed_face)
                            for aug_face in augmented_faces:
                                faces.append(aug_face)
                                labels.append(current_id)
                            image_count += 1
                        else:
                            for (x, y, w, h) in detected_faces:
                                face_roi = gray[y:y+h, x:x+w]
                                processed_face = self._preprocess_face(face_roi)
                                
                                # Apply augmentation for better angle tolerance
                                augmented_faces = self._augment_face_for_training(processed_face)
                                for aug_face in augmented_faces:
                                    faces.append(aug_face)
                                    labels.append(current_id)
                                image_count += 1
                
                if image_count > 0:
                    print(f"Loaded {image_count} face images for: {name} (with augmentation: {len([l for l in labels if l == current_id])} samples)")
                current_id += 1
            
            # Also check for legacy single-image format (backward compatibility)
            elif item.endswith((".jpg", ".png", ".jpeg")) and item != "metadata.json":
                name = os.path.splitext(item)[0]
                if name in processed_names:
                    continue
                    
                processed_names.add(name)
                self.label_map[current_id] = name
                self.name_to_id[name] = current_id
                
                image_path = os.path.join(self.faces_dir, item)
                img = cv2.imread(image_path)
                if img is None:
                    continue
                    
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                detected_faces = self._detect_faces_multi_angle(gray)
                
                for (x, y, w, h) in detected_faces:
                    face_roi = gray[y:y+h, x:x+w]
                    processed_face = self._preprocess_face(face_roi)
                    
                    # Apply augmentation
                    augmented_faces = self._augment_face_for_training(processed_face)
                    for aug_face in augmented_faces:
                        faces.append(aug_face)
                        labels.append(current_id)
                    print(f"Loaded face for: {name} (legacy format, with augmentation)")
                
                current_id += 1

        if len(faces) > 0:
            self.recognizer.train(faces, np.array(labels))
            self.is_trained = True
            # Save the trained model
            try:
                self.recognizer.save(self.model_file)
                print(f"Face Recognizer trained with {len(faces)} augmented face samples from {len(self.label_map)} people.")
            except Exception as e:
                print(f"Could not save model: {e}")
        else:
            self.is_trained = False
            print("No faces to train on.")

    def identify_faces(self, frame):
        """OPTIMIZED: Detect and identify faces using single cascade + LBPH."""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Optimized face detection (1-2 cascades instead of 5)
        face_locations = self._detect_faces_multi_angle(gray)

        face_names = []
        face_roles = []
        rescaled_locations = []

        for (x, y, w, h) in face_locations:
            roi_gray = gray[y:y+h, x:x+w]
            
            name = "Unknown"
            role = "Unknown"
            
            if self.is_trained and roi_gray.size > 0:
                try:
                    processed_face = self._preprocess_face(roi_gray)
                    label_id, confidence = self.recognizer.predict(processed_face)
                    
                    # Lower confidence = better match
                    if confidence < 130:  # Slightly stricter for better accuracy
                        name = self.label_map.get(label_id, "Unknown")
                        role = self.face_metadata.get(name, {}).get("role", "Guest")
                except:
                    pass

            face_names.append(name)
            face_roles.append(role)
            rescaled_locations.append((y, x+w, y+h, x))

        return rescaled_locations, face_names, face_roles

    def enroll_face_from_base64(self, base64_image, name, role="Guest"):
        """Enroll a face from base64 encoded image (from web)."""
        try:
            # Decode base64 image
            if ',' in base64_image:
                base64_image = base64_image.split(',')[1]
            
            image_data = base64.b64decode(base64_image)
            np_arr = np.frombuffer(image_data, np.uint8)
            frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            
            if frame is None:
                return {"success": False, "error": "Could not decode image"}
            
            # Detect face using multi-angle detection
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            detected_faces = self._detect_faces_multi_angle(gray)
            
            if len(detected_faces) == 0:
                return {"success": False, "error": "No face detected in the image"}
            
            if len(detected_faces) > 1:
                return {"success": False, "error": "Multiple faces detected. Please use an image with only one face."}
            
            # Create person directory
            safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
            person_dir = os.path.join(self.faces_dir, safe_name)
            os.makedirs(person_dir, exist_ok=True)
            
            # Find next image number
            existing_images = [f for f in os.listdir(person_dir) if f.endswith(('.jpg', '.png', '.jpeg'))]
            next_num = len(existing_images) + 1
            
            # Save image
            image_path = os.path.join(person_dir, f"face_{next_num}.jpg")
            cv2.imwrite(image_path, frame)
            
            # Update metadata
            if safe_name not in self.face_metadata:
                self.face_metadata[safe_name] = {
                    "role": role,
                    "enrolled_at": datetime.now().isoformat(),
                    "original_name": name,
                    "image_count": 1
                }
            else:
                self.face_metadata[safe_name]["image_count"] = next_num
                self.face_metadata[safe_name]["updated_at"] = datetime.now().isoformat()
            
            self._save_metadata()
            
            # Re-train recognizer
            self.load_known_faces()
            
            return {
                "success": True, 
                "name": safe_name, 
                "role": role,
                "image_count": next_num
            }
            
        except Exception as e:
            return {"success": False, "error": str(e)}

    def enroll_multiple_faces(self, base64_images, name, role="Guest"):
        """Enroll multiple face images at once for better recognition.
        
        Following the capture_faces.py pattern from human_analysis_demo:
        - Extract face ROI from detected face
        - Resize to 200x200
        - Apply histogram equalization
        - Save grayscale processed face
        """
        try:
            safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
            person_dir = os.path.join(self.faces_dir, safe_name)
            os.makedirs(person_dir, exist_ok=True)
            
            saved_count = 0
            errors = []
            first_color_frame = None  # Keep one color frame for thumbnail
            
            for i, base64_image in enumerate(base64_images):
                try:
                    # Decode base64 image
                    if ',' in base64_image:
                        base64_image = base64_image.split(',')[1]
                    
                    image_data = base64.b64decode(base64_image)
                    np_arr = np.frombuffer(image_data, np.uint8)
                    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
                    
                    if frame is None:
                        errors.append(f"Image {i+1}: Could not decode")
                        continue
                    
                    # Convert to grayscale for face detection
                    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                    
                    # Use multi-angle face detection
                    detected_faces = self._detect_faces_multi_angle(gray)
                    
                    if len(detected_faces) == 0:
                        errors.append(f"Image {i+1}: No face detected")
                        continue
                    
                    # Get the largest face (most prominent)
                    (x, y, w, h) = max(detected_faces, key=lambda f: f[2] * f[3])
                    
                    # Extract face ROI
                    face_roi = gray[y:y+h, x:x+w]
                    
                    # Resize to fixed size (200x200)
                    face_resized = cv2.resize(face_roi, (200, 200))
                    
                    # Apply histogram equalization
                    face_processed = cv2.equalizeHist(face_resized)
                    
                    # Save the processed grayscale face image
                    image_path = os.path.join(person_dir, f"{saved_count}.jpg")
                    cv2.imwrite(image_path, face_processed)
                    
                    # Keep first color frame for thumbnail display
                    if first_color_frame is None:
                        first_color_frame = frame
                    
                    saved_count += 1
                    
                except Exception as e:
                    errors.append(f"Image {i+1}: {str(e)}")
            
            if saved_count == 0:
                return {"success": False, "error": "No valid faces could be saved", "details": errors}
            
            # Save a color thumbnail for display purposes
            if first_color_frame is not None:
                thumbnail_path = os.path.join(person_dir, "thumbnail.jpg")
                cv2.imwrite(thumbnail_path, first_color_frame)
            
            # Save metadata
            self.face_metadata[safe_name] = {
                "role": role,
                "enrolled_at": datetime.now().isoformat(),
                "original_name": name,
                "image_count": saved_count
            }
            self._save_metadata()
            
            # Re-train recognizer with all faces (including augmentation)
            self.load_known_faces()
            
            print(f"Enrolled {safe_name} with {saved_count} preprocessed face images")
            
            return {
                "success": True,
                "name": safe_name,
                "role": role,
                "image_count": saved_count,
                "errors": errors if errors else None
            }
            
        except Exception as e:
            return {"success": False, "error": str(e)}

    def enroll_face(self, frame, name, role="Guest"):
        """Save a face and re-train."""
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        detected_faces = self._detect_faces_multi_angle(gray)
        
        if len(detected_faces) >= 1:
            safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
            person_dir = os.path.join(self.faces_dir, safe_name)
            os.makedirs(person_dir, exist_ok=True)
            
            # Find next image number
            existing_images = [f for f in os.listdir(person_dir) if f.endswith(('.jpg', '.png', '.jpeg'))]
            next_num = len(existing_images) + 1
            
            image_path = os.path.join(person_dir, f"face_{next_num}.jpg")
            cv2.imwrite(image_path, frame)
            
            # Save metadata
            if safe_name not in self.face_metadata:
                self.face_metadata[safe_name] = {
                    "role": role,
                    "enrolled_at": datetime.now().isoformat(),
                    "original_name": name,
                    "image_count": 1
                }
            else:
                self.face_metadata[safe_name]["image_count"] = next_num
            
            self._save_metadata()
            
            # Re-load and re-train
            self.load_known_faces()
            return True
        return False

    def get_enrolled_faces(self):
        """Get list of all enrolled faces with metadata."""
        enrolled = []
        
        if not os.path.exists(self.faces_dir):
            return enrolled
        
        for item in os.listdir(self.faces_dir):
            item_path = os.path.join(self.faces_dir, item)
            
            # Check for person directories (new format)
            if os.path.isdir(item_path) and item != "__pycache__":
                name = item
                metadata = self.face_metadata.get(name, {})
                
                # Prefer thumbnail.jpg for display, fall back to first numbered image
                thumbnail_b64 = ""
                thumbnail_path = os.path.join(item_path, "thumbnail.jpg")
                
                if os.path.exists(thumbnail_path):
                    img = cv2.imread(thumbnail_path)
                    if img is not None:
                        thumbnail = cv2.resize(img, (100, 100))
                        _, buffer = cv2.imencode('.jpg', thumbnail)
                        thumbnail_b64 = base64.b64encode(buffer).decode('utf-8')
                else:
                    # Fall back to first available image
                    for img_file in sorted(os.listdir(item_path)):
                        if img_file.endswith((".jpg", ".png", ".jpeg")) and img_file != "thumbnail.jpg":
                            image_path = os.path.join(item_path, img_file)
                            img = cv2.imread(image_path)
                            if img is not None:
                                # Resize for thumbnail
                                thumbnail = cv2.resize(img, (100, 100))
                                _, buffer = cv2.imencode('.jpg', thumbnail)
                                thumbnail_b64 = base64.b64encode(buffer).decode('utf-8')
                                break
                
                # Count training images (exclude thumbnail.jpg)
                image_count = len([f for f in os.listdir(item_path) 
                                   if f.endswith((".jpg", ".png", ".jpeg")) and f != "thumbnail.jpg"])
                
                enrolled.append({
                    "name": name,
                    "role": metadata.get("role", "Guest"),
                    "enrolled_at": metadata.get("enrolled_at", "Unknown"),
                    "image_count": image_count,
                    "thumbnail": f"data:image/jpeg;base64,{thumbnail_b64}" if thumbnail_b64 else ""
                })
            
            # Also check for legacy single-image format
            elif item.endswith((".jpg", ".png", ".jpeg")):
                name = os.path.splitext(item)[0]
                metadata = self.face_metadata.get(name, {})
                
                image_path = os.path.join(self.faces_dir, item)
                img = cv2.imread(image_path)
                thumbnail_b64 = ""
                if img is not None:
                    thumbnail = cv2.resize(img, (100, 100))
                    _, buffer = cv2.imencode('.jpg', thumbnail)
                    thumbnail_b64 = base64.b64encode(buffer).decode('utf-8')
                
                enrolled.append({
                    "name": name,
                    "role": metadata.get("role", "Guest"),
                    "enrolled_at": metadata.get("enrolled_at", "Unknown"),
                    "image_count": 1,
                    "thumbnail": f"data:image/jpeg;base64,{thumbnail_b64}" if thumbnail_b64 else ""
                })
        
        return enrolled

    def delete_face(self, name):
        """Delete an enrolled face (including all images)."""
        try:
            import shutil
            
            # Check for person directory first (new format)
            person_dir = os.path.join(self.faces_dir, name)
            if os.path.isdir(person_dir):
                shutil.rmtree(person_dir)
                print(f"Deleted face directory for: {name}")
            else:
                # Try legacy single-image format
                for ext in ['.jpg', '.png', '.jpeg']:
                    image_path = os.path.join(self.faces_dir, f"{name}{ext}")
                    if os.path.exists(image_path):
                        os.remove(image_path)
                        print(f"Deleted face image for: {name}")
                        break
            
            # Remove from metadata
            if name in self.face_metadata:
                del self.face_metadata[name]
                self._save_metadata()
            
            # Re-train
            self.load_known_faces()
            return {"success": True}
        except Exception as e:
            return {"success": False, "error": str(e)}