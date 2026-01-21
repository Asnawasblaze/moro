import cv2
import os
import numpy as np
import base64
import json
from datetime import datetime

class PetManager:
    """Manager for pet detection and tracking."""
    
    def __init__(self, pets_dir="pets"):
        self.pets_dir = pets_dir
        self.pet_metadata = {}
        self.metadata_file = os.path.join(pets_dir, "metadata.json")
        
        # Pet detection classes from YOLO
        self.pet_classes = ['dog', 'cat', 'bird', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe']
        
        self._ensure_dir()
        self._load_metadata()

    def _ensure_dir(self):
        """Ensure pets directory exists."""
        if not os.path.exists(self.pets_dir):
            os.makedirs(self.pets_dir)

    def _load_metadata(self):
        """Load pet metadata from JSON file."""
        if os.path.exists(self.metadata_file):
            try:
                with open(self.metadata_file, 'r') as f:
                    self.pet_metadata = json.load(f)
            except:
                self.pet_metadata = {}
        else:
            self.pet_metadata = {}

    def _save_metadata(self):
        """Save pet metadata to JSON file."""
        self._ensure_dir()
        with open(self.metadata_file, 'w') as f:
            json.dump(self.pet_metadata, f, indent=2)

    def enroll_pet_from_base64(self, base64_image, name, pet_type="dog", restricted_area=True):
        """Enroll a pet from base64 encoded image."""
        try:
            # Decode base64 image
            if ',' in base64_image:
                base64_image = base64_image.split(',')[1]
            
            image_data = base64.b64decode(base64_image)
            np_arr = np.frombuffer(image_data, np.uint8)
            frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            
            if frame is None:
                return {"success": False, "error": "Could not decode image"}
            
            # Save image
            safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '-', '_')).strip()
            image_path = os.path.join(self.pets_dir, f"{safe_name}.jpg")
            cv2.imwrite(image_path, frame)
            
            # Save metadata
            self.pet_metadata[safe_name] = {
                "type": pet_type,
                "restricted_area_alert": restricted_area,
                "enrolled_at": datetime.now().isoformat(),
                "original_name": name
            }
            self._save_metadata()
            
            return {"success": True, "name": safe_name, "type": pet_type}
            
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_enrolled_pets(self):
        """Get list of all enrolled pets with metadata."""
        enrolled = []
        self._ensure_dir()
        
        for filename in os.listdir(self.pets_dir):
            if filename.endswith((".jpg", ".png", ".jpeg")):
                name = os.path.splitext(filename)[0]
                metadata = self.pet_metadata.get(name, {})
                
                # Get thumbnail as base64
                image_path = os.path.join(self.pets_dir, filename)
                img = cv2.imread(image_path)
                if img is not None:
                    thumbnail = cv2.resize(img, (100, 100))
                    _, buffer = cv2.imencode('.jpg', thumbnail)
                    thumbnail_b64 = base64.b64encode(buffer).decode('utf-8')
                else:
                    thumbnail_b64 = ""
                
                enrolled.append({
                    "name": name,
                    "type": metadata.get("type", "Unknown"),
                    "restricted_area_alert": metadata.get("restricted_area_alert", True),
                    "enrolled_at": metadata.get("enrolled_at", "Unknown"),
                    "thumbnail": f"data:image/jpeg;base64,{thumbnail_b64}"
                })
        
        return enrolled

    def delete_pet(self, name):
        """Delete an enrolled pet."""
        try:
            for ext in ['.jpg', '.png', '.jpeg']:
                image_path = os.path.join(self.pets_dir, f"{name}{ext}")
                if os.path.exists(image_path):
                    os.remove(image_path)
                    break
            
            if name in self.pet_metadata:
                del self.pet_metadata[name]
                self._save_metadata()
            
            return {"success": True}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def is_known_pet(self, detected_type, bbox, frame):
        """Check if detected pet matches any enrolled pet (basic implementation)."""
        # This is a simplified version - in production you'd use feature matching
        return detected_type in [m.get("type") for m in self.pet_metadata.values()]
