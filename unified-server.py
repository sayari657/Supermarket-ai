#!/usr/bin/env python3
"""
Unified Supermarket AI Server - Complete Solution
"""
import os
import sys
import json
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import base64
from PIL import Image, ImageDraw, ImageFont
import io
import cv2
import numpy as np

# Add the backend directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'supermarket-ai', 'backend'))

try:
    import torch
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
    print("YOLO and PyTorch available")
except ImportError as e:
    print(f"YOLO not available: {e}")
    YOLO_AVAILABLE = False

class UnifiedAPIHandler(BaseHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        self.model = None
        self.model_path = r"C:\Users\Mohamed\Downloads\obb\logo_detector2\weights\best.pt"
        super().__init__(*args, **kwargs)
    
    def load_model(self):
        if not YOLO_AVAILABLE:
            return False
        
        try:
            if self.model is None:
                print(f"Loading YOLO model from: {self.model_path}")
                self.model = YOLO(self.model_path)
                print("YOLO model loaded successfully!")
            return True
        except Exception as e:
            print(f"Error loading YOLO model: {e}")
            return False
    
    def do_GET(self):
        if self.path == '/api/recognize-products-yolo/':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            model_loaded = self.load_model()
            response = {
                "success": True,
                "message": "Unified Supermarket AI API is running",
                "model_available": YOLO_AVAILABLE,
                "model_loaded": model_loaded,
                "model_path": self.model_path,
                "features": [
                    "YOLO Object Detection",
                    "OpenCV Contour Detection",
                    "Product Classification",
                    "Bounding Box Visualization"
                ]
            }
            self.wfile.write(json.dumps(response).encode())
        elif self.path == '/api/health/':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {"status": "healthy", "service": "Supermarket AI API"}
            self.wfile.write(json.dumps(response).encode())
        else:
            self.send_response(404)
            self.end_headers()
    
    def do_POST(self):
        if self.path == '/api/recognize-products-yolo/':
            try:
                # Load model if not already loaded
                if not self.load_model():
                    raise Exception("YOLO model could not be loaded")
                
                # Get content length
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                
                # Parse multipart form data
                boundary = self.headers['Content-Type'].split('boundary=')[1]
                parts = post_data.split(f'--{boundary}'.encode())
                
                image_data = None
                for part in parts:
                    if b'Content-Disposition: form-data; name="image"' in part:
                        # Extract image data
                        header_end = part.find(b'\r\n\r\n')
                        if header_end != -1:
                            image_data = part[header_end + 4:-2]  # Remove headers and trailing \r\n
                            break
                
                if not image_data:
                    raise ValueError("No image data found")
                
                # Convert to PIL Image
                image = Image.open(io.BytesIO(image_data))
                
                # Convert PIL to OpenCV format
                opencv_image = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
                
                # Run YOLO detection with very low confidence threshold for logo detection
                results = self.model(opencv_image, conf=0.01, iou=0.3, verbose=False)
                
                # Process results
                detections = []
                annotated_image = opencv_image.copy()
                
                print(f"YOLO detection results: {len(results)} results found")
                
                for i, result in enumerate(results):
                    boxes = result.boxes
                    if boxes is not None:
                        print(f"Found {len(boxes)} boxes in result {i}")
                        for box in boxes:
                            # Get bounding box coordinates
                            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy()
                            confidence = box.conf[0].cpu().numpy()
                            class_id = int(box.cls[0].cpu().numpy())
                            
                            # Get class name (if available)
                            class_name = self.model.names[class_id] if hasattr(self.model, 'names') else f"Class_{class_id}"
                            
                            # Draw bounding box on annotated image
                            cv2.rectangle(annotated_image, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 0), 2)
                            cv2.putText(annotated_image, f"{class_name} {confidence:.2f}", 
                                      (int(x1), int(y1-10)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                            
                            # Convert to relative coordinates
                            img_height, img_width = opencv_image.shape[:2]
                            relative_x1 = x1 / img_width
                            relative_y1 = y1 / img_height
                            relative_x2 = x2 / img_width
                            relative_y2 = y2 / img_height
                            
                            # Map to supermarket zones (simplified mapping)
                            zone_mapping = {
                                0: "R15 - Nettoyage",  # Cleaning products
                                1: "R01 - Boissons",   # Beverages
                                2: "R02 - Produits laitiers",  # Dairy
                                3: "R03 - Viandes",    # Meat
                                4: "R04 - Fruits et légumes",  # Fruits & Vegetables
                                5: "R05 - Boulangerie",  # Bakery
                                6: "R06 - Pâtes",      # Pasta
                                7: "R07 - Conserves",  # Canned goods
                                8: "R08 - Biscuit/gâteaux",  # Cookies/Cakes
                                9: "R09 - Surgelés",   # Frozen
                                10: "R10 - Épicerie",  # Grocery
                                11: "R11 - Hygiène",   # Hygiene
                                12: "R12 - Bébé",      # Baby
                                13: "R13 - Soins humains",  # Human care
                                14: "R14 - Animaux",   # Pet care
                                15: "R15 - Nettoyage", # Cleaning
                                16: "R16 - Maison",    # Home
                                17: "R17 - Jardin",    # Garden
                                18: "R18 - Auto",      # Auto
                                19: "R19 - Sport",     # Sports
                                20: "R20 - Loisirs",   # Leisure
                                21: "R21 - Papeterie", # Stationery
                                22: "R22 - Textile",   # Textile
                                23: "R23 - Chaussures", # Shoes
                                24: "R24 - Bijoux",    # Jewelry
                                25: "R25 - Électronique", # Electronics
                                26: "R26 - Livres"     # Books
                            }
                            
                            zone_name = zone_mapping.get(class_id, "R00 - Inconnu")
                            
                            detections.append({
                                "product_name": class_name,
                                "zone_name": zone_name,
                                "confidence": float(confidence),
                                "bounding_box": {
                                    "x1": float(relative_x1),
                                    "y1": float(relative_y1),
                                    "x2": float(relative_x2),
                                    "y2": float(relative_y2)
                                },
                                "product_image_url": None
                            })
                
                # If no YOLO detections, try OpenCV contour detection as fallback
                if len(detections) == 0:
                    print("No YOLO detections, trying OpenCV contour detection...")
                    gray = cv2.cvtColor(opencv_image, cv2.COLOR_BGR2GRAY)
                    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
                    edges = cv2.Canny(blurred, 50, 150)
                    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                    
                    # Filter contours by area and aspect ratio (bottle-like shapes)
                    img_height, img_width = opencv_image.shape[:2]
                    for i, contour in enumerate(contours):
                        area = cv2.contourArea(contour)
                        if area > 5000:  # Minimum area for bottle detection
                            x, y, w, h = cv2.boundingRect(contour)
                            aspect_ratio = h / w
                            if 1.5 < aspect_ratio < 4.0:  # Bottle-like aspect ratio
                                # Convert to relative coordinates
                                rel_x1 = x / img_width
                                rel_y1 = y / img_height
                                rel_x2 = (x + w) / img_width
                                rel_y2 = (y + h) / img_height
                                
                                detections.append({
                                    "product_name": f"Detected Object {i+1}",
                                    "zone_name": "R15 - Nettoyage",
                                    "confidence": 0.7,
                                    "bounding_box": {
                                        "x1": float(rel_x1),
                                        "y1": float(rel_y1),
                                        "x2": float(rel_x2),
                                        "y2": float(rel_y2)
                                    },
                                    "product_image_url": None
                                })
                                
                                # Draw bounding box
                                cv2.rectangle(annotated_image, (x, y), (x+w, y+h), (0, 255, 0), 2)
                                cv2.putText(annotated_image, f"Object {i+1}", (x, y-10), 
                                          cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
                    
                    print(f"OpenCV contour detection found {len(detections)} objects")

                # Convert annotated image to base64
                annotated_pil = Image.fromarray(cv2.cvtColor(annotated_image, cv2.COLOR_BGR2RGB))
                buffer = io.BytesIO()
                annotated_pil.save(buffer, format='PNG')
                annotated_base64 = base64.b64encode(buffer.getvalue()).decode()
                annotated_image_url = f"data:image/png;base64,{annotated_base64}"
                
                response = {
                    "success": True,
                    "detections": detections,
                    "annotated_image_url": annotated_image_url,
                    "model_info": {
                        "model_path": self.model_path,
                        "model_type": "YOLO + OpenCV",
                        "detection_type": "Bounding Box",
                        "total_detections": len(detections)
                    }
                }
                
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(response).encode())
                
            except Exception as e:
                error_response = {
                    "success": False,
                    "error": str(e),
                    "detections": [],
                    "annotated_image_url": None
                }
                
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(error_response).encode())
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == '__main__':
    print("Starting Unified Supermarket AI Server...")
    print(f"Model path: C:\\Users\\Mohamed\\Downloads\\obb\\logo_detector2\\weights\\best.pt")
    print(f"YOLO available: {YOLO_AVAILABLE}")
    print("Server running on http://localhost:8000")
    print("Available endpoints:")
    print("  GET  /api/recognize-products-yolo/ - Check API status")
    print("  POST /api/recognize-products-yolo/ - Upload image for detection")
    print("  GET  /api/health/ - Health check")
    
    server = HTTPServer(('localhost', 8000), UnifiedAPIHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.shutdown()
