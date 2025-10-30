import json
import base64
import io
import re
import concurrent.futures
import time
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
from django.db import transaction
from products.models import Product, Stock, Detection, StockMovement, Rayon
from PIL import Image
import cv2
import numpy as np

# Try to import OCR libraries
try:
    import pytesseract
    OCR_AVAILABLE = True
except ImportError:
    OCR_AVAILABLE = False

# Try to import YOLO
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False

# Global model variable
yolo_model = None

def load_yolo_model():
    """Load the YOLO model"""
    global yolo_model
    if yolo_model is None and YOLO_AVAILABLE:
        try:
            model_path = getattr(settings, 'YOLO_MODEL_PATH', None)
            if model_path:
                print(f"Loading YOLO model from: {model_path}")
                yolo_model = YOLO(model_path)
                print("YOLO model loaded successfully")
            else:
                print("YOLO model path not configured")
        except Exception as e:
            print(f"Error loading YOLO model: {e}")
    return yolo_model is not None


def process_ocr_parallel(processed_img, method_name, psm, bbox):
    """Process OCR in parallel for faster execution"""
    try:
        custom_config = f'--oem 3 --psm {psm} -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,- '
        text = pytesseract.image_to_string(processed_img, config=custom_config)
        
        clean_text = re.sub(r'[^\w\s.,-]', '', text.strip())
        clean_text = re.sub(r'\s+', ' ', clean_text)
        
        if len(clean_text) >= 2 and not re.match(r'^[^a-zA-Z]*$', clean_text):
            confidence = min(0.95, 0.6 + (len(clean_text) * 0.03))
            return {
                'text': clean_text,
                'confidence': confidence,
                'method': f'{method_name}_PSM_{psm}',
                'bbox': bbox
            }
    except Exception as e:
        print(f"OCR {method_name} PSM {psm} failed: {e}")
    return None


def detect_text_ocr(image_cv, bbox=None):
    """Detect text in image using OCR with optimized preprocessing for product labels"""
    if not OCR_AVAILABLE:
        return []
    
    try:
        # If bbox is provided, crop the image
        if bbox is not None:
            x1, y1, x2, y2 = bbox
            x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)
            # Ensure coordinates are within image bounds
            h, w = image_cv.shape[:2]
            x1 = max(0, min(x1, w))
            y1 = max(0, min(y1, h))
            x2 = max(0, min(x2, w))
            y2 = max(0, min(y2, h))
            
            if x2 > x1 and y2 > y1:
                cropped_image = image_cv[y1:y2, x1:x2]
                print(f"OCR processing cropped region: {x1},{y1} to {x2},{y2}")
            else:
                cropped_image = image_cv
                print("OCR processing entire image")
        else:
            cropped_image = image_cv
            print("OCR processing entire image")
        
        # Optimize image size for faster processing while maintaining quality
        height, width = cropped_image.shape[:2]
        if height > 200 or width > 200:
            # Scale down large images for faster processing
            scale_factor = min(200/height, 200/width)
            new_width = int(width * scale_factor)
            new_height = int(height * scale_factor)
            cropped_image = cv2.resize(cropped_image, (new_width, new_height), interpolation=cv2.INTER_AREA)
        
        # Optimized preprocessing for faster and more accurate OCR
        gray = cv2.cvtColor(cropped_image, cv2.COLOR_BGR2GRAY)
        
        # Fast and effective preprocessing methods
        # Method 1: CLAHE for contrast enhancement (most effective for product labels)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(4,4))  # Smaller tiles for speed
        enhanced = clahe.apply(gray)
        _, thresh1 = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Method 2: Inverted threshold for light text on dark background
        _, thresh2 = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        
        # Method 3: Adaptive threshold (faster with smaller kernel)
        thresh3 = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 11, 2)
        
        # Method 4: Denoising + threshold (for noisy images)
        denoised = cv2.fastNlMeansDenoising(gray, None, 10, 7, 21)
        _, thresh4 = cv2.threshold(denoised, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        
        # Optimized OCR processing with fewer but more effective combinations
        texts = []
        # Use only the most effective PSM modes for product labels
        psm_modes = [8, 13]  # PSM 8: single word, PSM 13: raw line
        
        # Process only the most effective preprocessing methods
        processed_images = [
            (thresh1, "CLAHE_Enhanced"),
            (thresh2, "Inverted_Threshold"),
            (thresh3, "Adaptive_Threshold"),
            (thresh4, "Denoised_Threshold")
        ]
        
        # Process OCR in parallel for faster execution
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
            futures = []
            for i, (processed_img, method_name) in enumerate(processed_images):
                for psm in psm_modes:
                    future = executor.submit(process_ocr_parallel, processed_img, method_name, psm, bbox)
                    futures.append(future)
            
            # Collect results
            for future in concurrent.futures.as_completed(futures):
                result = future.result()
                if result:
                    texts.append(result)
        
        # Optimized special processing for product regions (when bbox is provided)
        if bbox is not None:
            # Fast preprocessing for product regions
            height, width = cropped_image.shape[:2]
            if height < 80 or width < 80:
                # Only resize if very small
                scale_factor = max(80/height, 80/width)
                new_width = int(width * scale_factor)
                new_height = int(height * scale_factor)
                resized = cv2.resize(cropped_image, (new_width, new_height), interpolation=cv2.INTER_LINEAR)
                gray_resized = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
            else:
                gray_resized = gray
            
            # Fast sharpening for better text recognition
            kernel = np.array([[0,-1,0], [-1,5,-1], [0,-1,0]])  # Lighter sharpening kernel
            sharpened = cv2.filter2D(gray_resized, -1, kernel)
            
            # Only try the most effective thresholding methods
            _, thresh_resized1 = cv2.threshold(sharpened, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
            _, thresh_resized2 = cv2.threshold(sharpened, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
            
            # Fast OCR on resized images with only PSM 8 (single word)
            for i, processed_img in enumerate([thresh_resized1, thresh_resized2]):
                try:
                    custom_config = '--oem 3 --psm 8 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,- '
                    text = pytesseract.image_to_string(processed_img, config=custom_config)
                    
                    clean_text = re.sub(r'[^\w\s.,-]', '', text.strip())
                    clean_text = re.sub(r'\s+', ' ', clean_text)
                    
                    if len(clean_text) >= 2 and not re.match(r'^[^a-zA-Z]*$', clean_text):
                        confidence = min(0.95, 0.8 + (len(clean_text) * 0.02))
                        
                        texts.append({
                            'text': clean_text,
                            'confidence': confidence,
                            'method': f'Product_Region_{i+1}_PSM_8',
                            'bbox': bbox
                        })
                        
                except Exception as e:
                    print(f"Product region OCR method {i+1} failed: {e}")
                    continue
        
        # Fast and optimized filtering and ranking
        product_keywords = ['lilas', 'ivi', 'primaqua', 'coca', 'pepsi', 'water', 'gel', 'machine', 'detergent', 'clean']
        
        # Quick filtering and scoring
        scored_texts = []
        for text_info in texts:
            text_lower = text_info['text'].lower()
            score = text_info['confidence']
            
            # Fast keyword matching
            for keyword in product_keywords:
                if keyword in text_lower:
                    score += 0.4  # High boost for exact matches
                    break  # Only check first match for speed
            
            # Quick text quality checks
            text_len = len(text_info['text'])
            if text_len <= 10 and len(text_info['text'].split()) <= 2:
                score += 0.3  # High boost for short, clean text
            
            if text_info['text'].isupper() or text_info['text'].istitle():
                score += 0.2  # Boost for brand-like text
            
            # Quick penalty for noise
            if text_len > 30:
                score -= 0.3
            
            scored_texts.append((text_info, score))
        
        # Sort by score (fastest sorting)
        scored_texts.sort(key=lambda x: x[1], reverse=True)
        
        # Fast deduplication and filtering
        unique_texts = []
        seen_texts = set()
        for text_info, score in scored_texts:
            text_lower = text_info['text'].lower()
            if text_lower not in seen_texts and score > 0.5:  # Higher threshold for better quality
                text_info['confidence'] = min(0.95, score)
                unique_texts.append(text_info)
                seen_texts.add(text_lower)
                
                # Early termination for product regions
                if bbox is not None and len(unique_texts) >= 2:
                    break
        
        # Return optimized results
        if bbox is not None:
            return unique_texts[:2]  # Only top 2 for product regions
        else:
            return unique_texts[:3]  # Top 3 for full image
        
    except Exception as e:
        print(f"OCR detection failed: {e}")
        return []


def combine_yolo_ocr_results(yolo_detections, ocr_detections):
    """Combine YOLO and OCR detection results"""
    combined_results = []
    
    # Add YOLO detections
    for detection in yolo_detections:
        combined_results.append({
            'name': detection['name'],
            'confidence': detection['confidence'],
            'bbox': detection['bbox'],
            'zone': detection['zone'],
            'method': 'YOLO',
            'type': 'visual_detection'
        })
    
    # Add OCR detections
    for detection in ocr_detections:
        # Try to match OCR text with known product names
        product_name = match_text_to_product(detection['text'])
        
        combined_results.append({
            'name': product_name,
            'confidence': detection['confidence'],
            'bbox': detection['bbox'],
            'zone': 'Text_Detection',
            'method': detection['method'],
            'type': 'text_detection',
            'original_text': detection['text']
        })
    
    return combined_results


def match_text_to_product(text):
    """Match OCR text to known product names with improved fuzzy matching"""
    # Known product names and their variations
    product_mappings = {
        'primaqua': 'Primaqua',
        'lilas': 'Lilas',
        'ivi': 'IVI',
        'coca': 'Coca Cola',
        'pepsi': 'Pepsi',
        'water': 'Water Bottle',
        'bottle': 'Water Bottle',
        'eau': 'Water Bottle',
        'mineral': 'Mineral Water',
        'sparkling': 'Sparkling Water',
        'still': 'Still Water',
        'natural': 'Natural Water',
        'gel': 'Detergent',
        'machine': 'Detergent',
        'detergent': 'Detergent',
        'clean': 'Detergent'
    }
    
    text_lower = text.lower().strip()
    
    # Direct match
    for key, product in product_mappings.items():
        if key in text_lower:
            return product
    
    # Fuzzy matching for common OCR errors
    fuzzy_mappings = {
        'lilas': ['lilas', 'lila', 'lilac', 'lilax', 'lilaz'],
        'ivi': ['ivi', 'ivy', 'iv1', 'ivl', 'ivi'],
        'primaqua': ['primaqua', 'prima', 'aqua', 'primaqu'],
        'coca': ['coca', 'coke', 'coca-cola', 'cocacola'],
        'pepsi': ['pepsi', 'pepsl', 'peps1']
    }
    
    for product, variations in fuzzy_mappings.items():
        for variation in variations:
            if variation in text_lower:
                return product_mappings.get(product, product.title())
    
    # Check for partial matches in longer text
    for key, product in product_mappings.items():
        if len(key) >= 3 and any(key in word.lower() for word in text_lower.split()):
            return product
    
    # If no match found, return the original text (cleaned)
    return text.strip()


def update_stock_from_detection(product_name, confidence, bbox, zone):
    """Update stock based on YOLO detection"""
    try:
        with transaction.atomic():
            # Get or create product
            product, created = Product.objects.get_or_create(
                name=product_name,
                defaults={
                    'description': f'Product detected by YOLO with confidence {confidence:.2f}',
                    'rayon': Rayon.objects.get_or_create(code=zone, defaults={'name': f'Zone {zone}'})[0],
                    'is_active': True
                }
            )
            
            # Get or create stock
            stock, stock_created = Stock.objects.get_or_create(
                product=product,
                defaults={
                    'quantity': 1,
                    'min_quantity': 0,
                    'max_quantity': 1000
                }
            )
            
            # Record detection
            detection = Detection.objects.create(
                product_name=product_name,
                confidence=confidence,
                bbox_x1=bbox[0],
                bbox_y1=bbox[1],
                bbox_x2=bbox[2],
                bbox_y2=bbox[3],
                zone=zone
            )
            
            # Update stock (increment by 1 for each detection)
            previous_quantity = stock.quantity
            stock.quantity += 1
            stock.save()
            
            # Record stock movement
            StockMovement.objects.create(
                product=product,
                movement_type='detection',
                quantity_change=1,
                previous_quantity=previous_quantity,
                new_quantity=stock.quantity,
                detection=detection
            )
            
            print(f"Updated stock for {product_name}: {previous_quantity} -> {stock.quantity}")
            return True
            
    except Exception as e:
        print(f"Error updating stock for {product_name}: {e}")
        return False

@csrf_exempt
def recognize_products_yolo(request):
    """Recognize products using YOLO model"""
    if request.method != 'POST':
        return JsonResponse({'error': 'POST method required'}, status=405)
    
    try:
        # Handle both JSON and FormData requests
        if request.content_type == 'application/json':
            data = json.loads(request.body)
            image_data = data.get('image')
            confidence_threshold = data.get('confidence_threshold', 0.5)
            use_ocr = data.get('use_ocr', False)
        else:
            # Handle FormData (from HTML form)
            image_file = request.FILES.get('image')
            if image_file:
                image_data = base64.b64encode(image_file.read()).decode()
            else:
                return JsonResponse({'error': 'No image file provided'}, status=400)
            confidence_threshold = float(request.POST.get('confidence_threshold', 0.5))
            use_ocr = request.POST.get('use_ocr', 'false').lower() == 'true'
        
        if not image_data:
            return JsonResponse({'error': 'No image data provided'}, status=400)
        
        # Decode base64 image
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        image_cv = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        # Load YOLO model if not already loaded
        model_loaded = load_yolo_model()
        
        detections = []
        annotated_image = image_cv.copy()
        
        if model_loaded and yolo_model:
            try:
                # Run YOLO prediction - handle both regular and OBB models
                if hasattr(yolo_model.model, 'names') and 'OBB' in str(type(yolo_model.model)):
                    # This is an OBB model - use different approach
                    print("Detected OBB model, using specialized prediction...")
                    results = yolo_model.predict(
                        source=image_cv,
                        show=False,
                        conf=0.01,  # Lower confidence for OBB
                        save=False,
                        verbose=False,
                        imgsz=640  # Standard size for OBB
                    )
                else:
                    # Regular YOLO model
                    results = yolo_model.predict(
                        source=image_cv,
                        show=False,
                        conf=0.4,  # Confidence threshold for 40% minimum detection
                        save=False,
                        verbose=False
                    )
                
                print(f"YOLO prediction completed. Processing {len(results)} results...")
                
                # Process results
                for result in results:
                    print(f"Processing result object...")
                    
                    # Handle OBB models (use result.obb instead of result.boxes)
                    if hasattr(result, 'obb') and result.obb is not None and len(result.obb) > 0:
                        print("Processing OBB detections...")
                        try:
                            boxes = result.obb.xyxyxyxy.cpu().numpy()  # OBB uses 8-point format
                            confidences = result.obb.conf.cpu().numpy()
                            class_ids = result.obb.cls.cpu().numpy()
                            
                            print(f"Found {len(boxes)} OBB detections")
                            print(f"Class IDs: {class_ids}")
                            print(f"Confidences: {confidences}")
                            
                            for i, (obb_box, conf, class_id) in enumerate(zip(boxes, confidences, class_ids)):
                                try:
                                    # Convert OBB 8-point format to bounding rectangle
                                    x_coords = obb_box[::2]  # x coordinates
                                    y_coords = obb_box[1::2]  # y coordinates
                                    x1, x2 = int(np.min(x_coords)), int(np.max(x_coords))
                                    y1, y2 = int(np.min(y_coords)), int(np.max(y_coords))
                                    
                                    # Ensure coordinates are within image bounds
                                    x1 = max(0, min(x1, image_cv.shape[1]))
                                    y1 = max(0, min(y1, image_cv.shape[0]))
                                    x2 = max(0, min(x2, image_cv.shape[1]))
                                    y2 = max(0, min(y2, image_cv.shape[0]))
                                    
                                    if x2 > x1 and y2 > y1:  # Valid bounding box
                                        # Draw bounding box in cyan
                                        cv2.rectangle(annotated_image, (x1, y1), (x2, y2), (0, 255, 255), 2)
                                        
                                        # Get class name
                                        if hasattr(yolo_model, 'names') and yolo_model.names:
                                            class_name = yolo_model.names[int(class_id)]
                                        else:
                                            class_name = f"Logo_{int(class_id)}"
                                        
                                        # Add label
                                        label = f"{class_name} {conf:.2f}"
                                        cv2.putText(annotated_image, label, (x1, y1-10), 
                                                   cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
                                        
                                        # Crop product image
                                        product_crop = image_cv[y1:y2, x1:x2]
                                        _, buffer = cv2.imencode('.jpg', product_crop)
                                        product_image_b64 = base64.b64encode(buffer).decode()
                                        
                                        detection = {
                                            'name': class_name,
                                            'confidence': float(conf),
                                            'bbox': [int(x1), int(y1), int(x2), int(y2)],
                                            'zone': 'R24',  # ménage category
                                            'product_image': product_image_b64
                                        }
                                        detections.append(detection)
                                        print(f"Added detection: {class_name} (conf: {conf:.3f})")
                                        
                                        # Update stock based on detection
                                        update_stock_from_detection(
                                            class_name, 
                                            float(conf), 
                                            [int(x1), int(y1), int(x2), int(y2)], 
                                            'R24'
                                        )
                                except Exception as e:
                                    print(f"Error processing OBB detection {i}: {e}")
                                    continue
                        except Exception as e:
                            print(f"Error processing OBB results: {e}")
                            continue
                    
                    # Handle regular YOLO models (use result.boxes)
                    elif result.boxes is not None and len(result.boxes) > 0:
                        # Handle both regular and OBB boxes
                        if hasattr(result.boxes, 'xyxy'):
                            boxes = result.boxes.xyxy.cpu().numpy()
                        elif hasattr(result.boxes, 'xywh'):
                            # Convert xywh to xyxy for OBB
                            xywh = result.boxes.xywh.cpu().numpy()
                            boxes = []
                            for box in xywh:
                                x, y, w, h = box
                                x1, y1 = x - w/2, y - h/2
                                x2, y2 = x + w/2, y + h/2
                                boxes.append([x1, y1, x2, y2])
                            boxes = np.array(boxes)
                        else:
                            print("Unknown box format")
                            continue
                            
                        confidences = result.boxes.conf.cpu().numpy()
                        class_ids = result.boxes.cls.cpu().numpy()
                        
                        print(f"Found {len(boxes)} detections")
                        print(f"Class IDs: {class_ids}")
                        print(f"Confidences: {confidences}")
                        
                        for i, (box, conf, class_id) in enumerate(zip(boxes, confidences, class_ids)):
                            x1, y1, x2, y2 = box.astype(int)
                            
                            # Draw bounding box in cyan (like your Primaqua example)
                            cv2.rectangle(annotated_image, (x1, y1), (x2, y2), (0, 255, 255), 2)
                            
                            # Get class name from model names
                            if hasattr(yolo_model, 'names') and yolo_model.names:
                                class_name = yolo_model.names[int(class_id)]
                            else:
                                class_name = f"Logo_{int(class_id)}"
                            
                            # Add label in cyan
                            label = f"{class_name} {conf:.2f}"
                            cv2.putText(annotated_image, label, (x1, y1-10), 
                                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
                            
                            # Crop product image
                            product_crop = image_cv[y1:y2, x1:x2]
                            _, buffer = cv2.imencode('.jpg', product_crop)
                            product_image_b64 = base64.b64encode(buffer).decode()
                            
                            detection = {
                                'name': class_name,
                                'confidence': float(conf),
                                'bbox': [int(x1), int(y1), int(x2), int(y2)],
                                'zone': 'R24',  # ménage category
                                'product_image': product_image_b64
                            }
                            detections.append(detection)
                    else:
                        print("No objects detected by YOLO model")
                        # Since your model is trained for logos, create a helpful message
                        cv2.putText(annotated_image, "No logos detected - Model trained for logo detection", 
                                   (50, 50), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 0, 255), 2)
                        cv2.putText(annotated_image, "Try images with clear brand logos", 
                                   (50, 80), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 2)
                
            except Exception as e:
                print(f"YOLO prediction error: {e}")
                # Create informative error detection
                detections = [{
                    'name': 'YOLO_Model_Error',
                    'confidence': 0.0,
                    'bbox': [50, 50, 200, 100],
                    'zone': 'Error',
                    'product_image': ''
                }]
        else:
            print("YOLO model not loaded")
            # Create informative message
            detections = [{
                'name': 'Model_Not_Loaded',
                'confidence': 0.0,
                'bbox': [50, 50, 200, 100],
                'zone': 'Error',
                'product_image': ''
            }]
        
        # Perform OCR detection only if requested
        ocr_detections = []
        if use_ocr and OCR_AVAILABLE:
            print("Performing OCR detection...")
            ocr_detections = detect_text_ocr(image_cv)
            print(f"OCR found {len(ocr_detections)} text detections from entire image")
            
            # Also perform OCR on each YOLO detection region for better accuracy
            print("Performing OCR on individual product regions...")
            for detection in detections:
                if 'bbox' in detection and detection['bbox'] is not None:
                    bbox = detection['bbox']
                    print(f"OCR on region: {bbox}")
                    # Extract text from the specific product region
                    region_ocr = detect_text_ocr(image_cv, bbox)
                    print(f"Region OCR found {len(region_ocr)} text detections")
                    # Add region-specific OCR results
                    for ocr_result in region_ocr:
                        ocr_result['zone'] = 'Product_Region'
                        ocr_detections.append(ocr_result)
            
            print(f"Total OCR detections: {len(ocr_detections)}")
            
            # Draw OCR detections on the annotated image
            for ocr_detection in ocr_detections:
                if ocr_detection['bbox'] is not None:
                    x1, y1, x2, y2 = ocr_detection['bbox']
                    # Draw OCR bounding box in green
                    cv2.rectangle(annotated_image, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 0), 2)
                    # Add OCR label
                    label = f"OCR: {ocr_detection['text'][:20]}..."
                    cv2.putText(annotated_image, label, (int(x1), int(y1)-10), 
                               cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)
        else:
            print("OCR disabled or not available")
        
        # Combine YOLO and OCR results
        combined_detections = combine_yolo_ocr_results(detections, ocr_detections)
        
        # Convert annotated image to base64
        _, buffer = cv2.imencode('.jpg', annotated_image)
        annotated_image_b64 = base64.b64encode(buffer).decode()
        
        # Count different types of detections
        yolo_count = len([d for d in combined_detections if d['type'] == 'visual_detection'])
        ocr_count = len([d for d in combined_detections if d['type'] == 'text_detection'])
        
        return JsonResponse({
            'status': 'success',
            'detections': combined_detections,
            'annotated_image': annotated_image_b64,
            'model_loaded': model_loaded,
            'total_detections': len(combined_detections),
            'yolo_detections': yolo_count,
            'ocr_detections': ocr_count,
            'use_ocr': use_ocr,
            'ocr_available': OCR_AVAILABLE,
            'detection_summary': {
                'yolo': yolo_count,
                'ocr': ocr_count,
                'total': len(combined_detections)
            }
        })
        
    except Exception as e:
        return JsonResponse({
            'error': str(e),
            'status': 'error'
        }, status=500)