import React, { useState, useRef } from 'react';
import { 
  CloudUpload, 
  Search, 
  Clear, 
  Image, 
  CheckCircle,
  Error,
  Info
} from '@mui/icons-material';
import './ProductRecognition.css';

interface Detection {
  product_name: string;
  zone_name: string;
  confidence: number;
  bounding_box: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  };
  product_image_url?: string;
}

interface RecognitionResponse {
  success: boolean;
  detections: Detection[];
  annotated_image_url?: string;
  model_info?: {
    model_path: string;
    model_type: string;
    detection_type: string;
    total_detections: number;
  };
  error?: string;
}

const ProductRecognition: React.FC = () => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<RecognitionResponse | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        showMessage('File size must be less than 10MB', 'error');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        showMessage('Please upload an image file', 'error');
        return;
      }

      setUploadedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      showMessage('Image uploaded successfully!', 'success');
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      const fakeEvent = {
        target: { files: [file] }
      } as React.ChangeEvent<HTMLInputElement>;
      handleFileUpload(fakeEvent);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const clearImage = () => {
    setUploadedFile(null);
    setImagePreview('');
    setResults(null);
    setMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const recognizeProducts = async () => {
    if (!uploadedFile) {
      showMessage('Please upload an image first', 'error');
      return;
    }

    setIsProcessing(true);
    setMessage({ text: 'Processing image with YOLO AI...', type: 'info' });

    try {
      const formData = new FormData();
      formData.append('image', uploadedFile);

      const response = await fetch('http://localhost:8000/api/recognize-products-yolo/', {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: RecognitionResponse = await response.json();
      
      if (data.success) {
        setResults(data);
        showMessage(`Successfully detected ${data.detections.length} products`, 'success');
      } else {
        throw new Error(data.error || 'Recognition failed');
      }

    } catch (error) {
      console.error('Recognition error:', error);
      showMessage('Recognition failed. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const showMessage = (text: string, type: 'success' | 'error' | 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 5000);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return '#27ae60';
    if (confidence >= 0.6) return '#f39c12';
    return '#e74c3c';
  };

  return (
    <div className="product-recognition">
      <div className="page-header">
        <h1 className="page-title">🔍 AI Product Recognition</h1>
        <p className="page-subtitle">Upload images to detect products using YOLO AI model with bounding box visualization</p>
      </div>

      <div className="recognition-container">
        {/* Upload Section */}
        <div className="upload-section">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Upload Image</h2>
              <span className="file-info">
                Supports: JPG, PNG, JPEG (Max 10MB)
              </span>
            </div>
            <div className="card-content">
              <div
                className="upload-area"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                <CloudUpload className="upload-icon" />
                <p>Click to upload or drag and drop an image here</p>
                <button className="btn btn-primary">
                  📁 Choose File
                </button>
              </div>

              {imagePreview && (
                <div className="image-preview">
                  <img src={imagePreview} alt="Uploaded" />
                  <div className="image-actions">
                    <button 
                      className="btn btn-success"
                      onClick={recognizeProducts}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <>
                          <div className="loading-spinner" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Search />
                          Recognize Products
                        </>
                      )}
                    </button>
                    <button 
                      className="btn btn-secondary"
                      onClick={clearImage}
                    >
                      <Clear />
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="results-section">
          {results && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Recognition Results</h2>
                <span className="detection-count">
                  {results.detections.length} products detected
                </span>
              </div>
              <div className="card-content">
                {results.annotated_image_url && (
                  <div className="annotated-image">
                    <h3>Annotated Image</h3>
                    <img 
                      src={results.annotated_image_url} 
                      alt="Annotated detection" 
                      className="result-image"
                    />
                  </div>
                )}

                <div className="detections-list">
                  {results.detections.map((detection, index) => (
                    <div key={index} className="detection-item">
                      <div className="detection-header">
                        <h4>{detection.product_name}</h4>
                        <span 
                          className="confidence-badge"
                          style={{ backgroundColor: getConfidenceColor(detection.confidence) }}
                        >
                          {(detection.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="detection-details">
                        <p><strong>Zone:</strong> {detection.zone_name}</p>
                        <p><strong>Bounding Box:</strong> 
                          ({detection.bounding_box.x1.toFixed(2)}, {detection.bounding_box.y1.toFixed(2)}) to 
                          ({detection.bounding_box.x2.toFixed(2)}, {detection.bounding_box.y2.toFixed(2)})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {results.model_info && (
                  <div className="model-info">
                    <h3>Model Information</h3>
                    <div className="model-details">
                      <p><strong>Model Type:</strong> {results.model_info.model_type}</p>
                      <p><strong>Detection Type:</strong> {results.model_info.detection_type}</p>
                      <p><strong>Total Detections:</strong> {results.model_info.total_detections}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Message Display */}
      {message && (
        <div className={`message message-${message.type}`}>
          {message.type === 'success' && <CheckCircle />}
          {message.type === 'error' && <Error />}
          {message.type === 'info' && <Info />}
          {message.text}
        </div>
      )}
    </div>
  );
};

export default ProductRecognition;
