#!/usr/bin/env python
"""
Simple working API server - No Django complications
"""
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
import io
from PIL import Image
import cv2
import numpy as np
import os

# Try to import YOLO
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False

app = Flask(__name__)
CORS(app)

# Global model variable
yolo_model = None

def load_yolo_model():
    """Load the YOLO model"""
    global yolo_model
    if yolo_model is None and YOLO_AVAILABLE:
        try:
            model_path = r"C:\Users\Mohamed\Downloads\obb\logo_detector\weights\best.pt"
            print(f"Loading YOLO model from: {model_path}")
            yolo_model = YOLO(model_path)
            print("YOLO model loaded successfully!")
            return True
        except Exception as e:
            print(f"Error loading YOLO model: {e}")
            return False
    return yolo_model is not None

@app.route('/api/health/', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'message': 'Simple API is running',
        'yolo_available': YOLO_AVAILABLE,
        'model_loaded': load_yolo_model()
    })

@app.route('/api/products/stocks/summary/', methods=['GET'])
def stocks_summary():
    """Stocks summary endpoint"""
    return jsonify({
        'total_products': 169,
        'total_stock': 8450,
        'low_stock_count': 0
    })

@app.route('/api/products/rayons/stats/', methods=['GET'])
def rayons_stats():
    """Rayons stats endpoint"""
    return jsonify([
        {"code": "R01", "name": "aliments en conserve", "product_count": 5},
        {"code": "R02", "name": "yaourt", "product_count": 6},
        {"code": "R03", "name": "chocolat", "product_count": 19},
        {"code": "R06", "name": "pâtes", "product_count": 28},
        {"code": "R24", "name": "ménage", "product_count": 3}
    ])

@app.route('/api/detections/recognize-products-yolo/', methods=['POST'])
def recognize_products():
    """Recognize products using YOLO"""
    try:
        data = request.get_json()
        image_data = data.get('image')
        confidence_threshold = data.get('confidence_threshold', 0.5)
        
        if not image_data:
            return jsonify({'error': 'No image data provided'}), 400
        
        # Decode base64 image
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        image_cv = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        # Load YOLO model
        model_loaded = load_yolo_model()
        
        detections = []
        annotated_image = image_cv.copy()
        
        if model_loaded and yolo_model:
            try:
                # Use your exact working configuration
                results = yolo_model.predict(
                    source=image_cv,
                    show=False,
                    conf=confidence_threshold,
                    save=False,
                    verbose=False
                )
                
                print(f"YOLO prediction completed. Processing {len(results)} results...")
                
                # Process results
                for result in results:
                    if result.boxes is not None and len(result.boxes) > 0:
                        boxes = result.boxes.xyxy.cpu().numpy()
                        confidences = result.boxes.conf.cpu().numpy()
                        class_ids = result.boxes.cls.cpu().numpy()
                        
                        print(f"Found {len(boxes)} detections")
                        
                        for i, (box, conf, class_id) in enumerate(zip(boxes, confidences, class_ids)):
                            x1, y1, x2, y2 = box.astype(int)
                            
                            # Draw bounding box in cyan
                            cv2.rectangle(annotated_image, (x1, y1), (x2, y2), (0, 255, 255), 2)
                            
                            # Add label
                            class_name = f"Logo_{int(class_id)}"
                            label = f"{class_name} {conf:.2f}"
                            cv2.putText(annotated_image, label, (x1, y1-10), 
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
                            
                            detection = {
                                'name': class_name,
                                'confidence': float(conf),
                                'bbox': [int(x1), int(y1), int(x2), int(y2)],
                                'zone': 'R24',
                                'product_image': ''
                            }
                            detections.append(detection)
                    else:
                        print("No logos detected")
                        # Add helpful message
                        cv2.putText(annotated_image, "No logos detected - Model trained for logo detection", 
                                   (50, 50), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)
                
            except Exception as e:
                print(f"YOLO prediction error: {e}")
                detections = [{
                    'name': 'YOLO_Error',
                    'confidence': 0.0,
                    'bbox': [50, 50, 200, 100],
                    'zone': 'Error',
                    'product_image': ''
                }]
        else:
            print("YOLO model not available")
            detections = [{
                'name': 'Model_Not_Available',
                'confidence': 0.0,
                'bbox': [50, 50, 200, 100],
                'zone': 'Error',
                'product_image': ''
            }]
        
        # Convert annotated image to base64
        _, buffer = cv2.imencode('.jpg', annotated_image)
        annotated_image_b64 = base64.b64encode(buffer).decode()
        
        return jsonify({
            'status': 'success',
            'detections': detections,
            'annotated_image': annotated_image_b64,
            'model_loaded': model_loaded,
            'total_detections': len(detections)
        })
        
    except Exception as e:
        print(f"API Error: {e}")
        return jsonify({
            'error': str(e),
            'status': 'error'
        }), 500

if __name__ == '__main__':
    print("=" * 60)
    print("SIMPLE WORKING API SERVER")
    print("=" * 60)
    print("Starting server on http://localhost:8000")
    print("This will work without Django complications!")
    print("=" * 60)
    
    app.run(host='0.0.0.0', port=8000, debug=True)
