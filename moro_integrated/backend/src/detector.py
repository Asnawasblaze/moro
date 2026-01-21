from ultralytics import YOLO
import cv2

class ObjectDetector:
    def __init__(self, model_name='yolov8n.pt'):
        # Load the YOLOv8 model (Nano version for speed)
        self.model = YOLO(model_name)
        
        # Class names for reference
        self.target_classes = ['person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 
                               'train', 'truck', 'boat', 'traffic light', 'fire hydrant', 
                               'stop sign', 'parking meter', 'bench', 'bird', 'cat', 'dog', 
                               'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 
                               'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 
                               'suitcase', 'frisbee', 'skis', 'snowboard', 'sports ball', 
                               'kite', 'baseball bat', 'baseball glove', 'skateboard', 
                               'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup', 
                               'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 
                               'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 
                               'pizza', 'donut', 'cake', 'chair', 'couch', 'potted plant', 
                               'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse', 
                               'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 
                               'toaster', 'sink', 'refrigerator', 'book', 'clock', 'vase', 
                               'scissors', 'teddy bear', 'hair drier', 'toothbrush']
        
        # Weapons/Danger objects
        self.danger_classes = ['knife', 'baseball bat', 'scissors']
        
        # Pet classes
        self.pet_classes = ['dog', 'cat', 'bird']
        
        # Tracking state
        self.visitor_ids = set()
        self.current_person_count = 0

    def detect_and_track(self, frame):
        """Run YOLO detection and tracking on the frame."""
        # Using persist=True for tracking
        results = self.model.track(frame, persist=True, verbose=False)[0]
        
        detections = []
        self.current_person_count = 0
        pets_detected = []
        
        if results.boxes:
            for box in results.boxes:
                # Class index and name
                cls_idx = int(box.cls[0])
                cls_name = self.model.names[cls_idx]
                conf = float(box.conf[0])
                
                # Check for person tracking
                if cls_name == 'person':
                    self.current_person_count += 1
                    if box.id is not None:
                        track_id = int(box.id[0])
                        self.visitor_ids.add(track_id)
                
                # Check for pets
                if cls_name in self.pet_classes:
                    pets_detected.append(cls_name)
                
                # Metadata for display
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                detections.append({
                    'class': cls_name,
                    'confidence': conf,
                    'bbox': (x1, y1, x2, y2),
                    'is_danger': cls_name in self.danger_classes,
                    'is_pet': cls_name in self.pet_classes
                })
        
        return detections, len(self.visitor_ids), self.current_person_count, pets_detected
