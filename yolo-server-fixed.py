#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Supermarket AI Pro - Fixed YOLO Server
Version: 1.0
"""

import os
import sys
import json
import base64
import traceback
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import cv2
import numpy as np
from PIL import Image
import io

# Configuration
MODEL_PATH = r"C:\Users\Mohamed\Downloads\obb\logo_detector2\weights\best.pt"
PORT = 8000
DEBUG = True

app = Flask(__name__)
CORS(app)

# Global variables
yolo_model = None
model_loaded = False

def load_yolo_model():
    """Load YOLO model with error handling"""
    global yolo_model, model_loaded
    
    try:
        print(f"Loading YOLO model from: {MODEL_PATH}")
        
        # Check if model file exists
        if not os.path.exists(MODEL_PATH):
            print(f"ERROR: Model file not found at {MODEL_PATH}")
            return False
            
        # Try to import ultralytics
        try:
            from ultralytics import YOLO
            yolo_model = YOLO(MODEL_PATH)
            model_loaded = True
            print("✓ YOLO model loaded successfully")
            return True
        except ImportError:
            print("ERROR: ultralytics not installed. Run: pip install ultralytics")
            return False
        except Exception as e:
            print(f"ERROR loading YOLO model: {e}")
            return False
            
    except Exception as e:
        print(f"ERROR in load_yolo_model: {e}")
        return False

def detect_products_opencv(image):
    """Fallback detection using OpenCV contours"""
    try:
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Apply Gaussian blur
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        
        # Edge detection
        edges = cv2.Canny(blurred, 50, 150)
        
        # Find contours
        contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        detections = []
        for i, contour in enumerate(contours):
            # Filter by area
            area = cv2.contourArea(contour)
            if area > 1000:  # Minimum area threshold
                # Get bounding box
                x, y, w, h = cv2.boundingRect(contour)
                
                # Filter by aspect ratio (bottle-like shapes)
                aspect_ratio = w / h
                if 0.3 < aspect_ratio < 3.0:
                    detection = {
                        "id": i,
                        "name": f"Product {i+1}",
                        "confidence": 0.7,
                        "bbox": [x, y, x+w, y+h],
                        "zone": "Unknown",
                        "method": "OpenCV"
                    }
                    detections.append(detection)
        
        return detections
        
    except Exception as e:
        print(f"ERROR in detect_products_opencv: {e}")
        return []

def detect_products_yolo(image):
    """Detect products using YOLO model"""
    global yolo_model, model_loaded
    
    if not model_loaded or yolo_model is None:
        return []
    
    try:
        # Run YOLO prediction
        results = yolo_model.predict(image, conf=0.01, iou=0.3, verbose=False)
        
        detections = []
        for result in results:
            if result.boxes is not None:
                boxes = result.boxes.xyxy.cpu().numpy()
                confidences = result.boxes.conf.cpu().numpy()
                class_ids = result.boxes.cls.cpu().numpy()
                
                for i, (box, conf, cls_id) in enumerate(zip(boxes, confidences, class_ids)):
                    x1, y1, x2, y2 = box
                    detection = {
                        "id": i,
                        "name": f"Product {i+1}",
                        "confidence": float(conf),
                        "bbox": [int(x1), int(y1), int(x2), int(y2)],
                        "zone": "Unknown",
                        "method": "YOLO"
                    }
                    detections.append(detection)
        
        return detections
        
    except Exception as e:
        print(f"ERROR in detect_products_yolo: {e}")
        return []

def draw_bounding_boxes(image, detections):
    """Draw bounding boxes on image"""
    try:
        annotated = image.copy()
        
        for detection in detections:
            x1, y1, x2, y2 = detection["bbox"]
            conf = detection["confidence"]
            name = detection["name"]
            
            # Draw rectangle
            cv2.rectangle(annotated, (x1, y1), (x2, y2), (0, 255, 0), 2)
            
            # Draw label
            label = f"{name} ({conf:.2f})"
            cv2.putText(annotated, label, (x1, y1-10), 
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)
        
        return annotated
        
    except Exception as e:
        print(f"ERROR in draw_bounding_boxes: {e}")
        return image

@app.route('/api/health/', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "ok",
        "model_loaded": model_loaded,
        "model_path": MODEL_PATH
    })

@app.route('/api/recognize-products-yolo/', methods=['POST'])
def recognize_products():
    """Main recognition endpoint"""
    try:
        # Check if image was uploaded
        if 'image' not in request.files:
            return jsonify({"error": "No image file provided"}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({"error": "No image file selected"}), 400
        
        # Read image
        image_data = file.read()
        nparr = np.frombuffer(image_data, np.uint8)
        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if image is None:
            return jsonify({"error": "Invalid image format"}), 400
        
        print(f"Processing image: {file.filename}, size: {image.shape}")
        
        # Try YOLO detection first
        detections = detect_products_yolo(image)
        
        # If no YOLO detections, try OpenCV fallback
        if not detections:
            print("No YOLO detections, trying OpenCV fallback...")
            detections = detect_products_opencv(image)
        
        print(f"Found {len(detections)} detections")
        
        # Draw bounding boxes
        annotated_image = draw_bounding_boxes(image, detections)
        
        # Convert annotated image to base64
        _, buffer = cv2.imencode('.jpg', annotated_image)
        annotated_base64 = base64.b64encode(buffer).decode('utf-8')
        
        # Generate cropped product images
        product_images = []
        for i, detection in enumerate(detections):
            x1, y1, x2, y2 = detection["bbox"]
            cropped = image[y1:y2, x1:x2]
            
            if cropped.size > 0:
                _, buffer = cv2.imencode('.jpg', cropped)
                cropped_base64 = base64.b64encode(buffer).decode('utf-8')
                product_images.append({
                    "id": i,
                    "image": cropped_base64
                })
        
        # Prepare response
        response = {
            "success": True,
            "detections": detections,
            "annotated_image": annotated_base64,
            "product_images": product_images,
            "summary": {
                "total_detections": len(detections),
                "yolo_detections": len([d for d in detections if d.get("method") == "YOLO"]),
                "opencv_detections": len([d for d in detections if d.get("method") == "OpenCV"])
            }
        }
        
        return jsonify(response)
        
    except Exception as e:
        print(f"ERROR in recognize_products: {e}")
        print(traceback.format_exc())
        return jsonify({
            "success": False,
            "error": str(e),
            "detections": [],
            "annotated_image": "",
            "product_images": []
        }), 500

@app.route('/')
def serve_frontend():
    """Serve the main frontend"""
    return send_from_directory('.', 'simple-recognition.html')

if __name__ == '__main__':
    print("=" * 50)
    print("SUPERMARKET AI PRO - FIXED YOLO SERVER")
    print("=" * 50)
    print(f"Model Path: {MODEL_PATH}")
    print(f"Port: {PORT}")
    print("=" * 50)
    
    # Load YOLO model
    if load_yolo_model():
        print("✓ Server ready with YOLO model")
    else:
        print("⚠ Server ready with OpenCV fallback only")
    
    print(f"Starting server on http://localhost:{PORT}")
    print("Press Ctrl+C to stop")
    print("=" * 50)
    
    try:
        app.run(host='0.0.0.0', port=PORT, debug=DEBUG)
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"Server error: {e}")
