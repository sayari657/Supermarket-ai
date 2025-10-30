import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Grid,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  IconButton,
  Divider,
  Badge,
  Tooltip,
  LinearProgress,
  FormControlLabel,
  Switch,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Clear as ClearIcon,
  CameraAlt as CameraIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Collections as CollectionsIcon,
  PhotoLibrary as PhotoLibraryIcon,
  BatchPrediction as BatchPredictionIcon,
} from '@mui/icons-material';
import axios from 'axios';

interface DetectedProduct {
  id: number;
  name: string;
  confidence: number;
  bbox: number[];
  zone: string;
  method: string;
  type: 'visual_detection' | 'text_detection';
  cropped_image?: string;
  original_text?: string;
}

interface DetectionResult {
  id: number;
  total_detections: number;
  yolo_detections: number;
  ocr_detections: number;
  annotated_image: string;
  detected_products: DetectedProduct[];
  detection_summary?: {
    yolo: number;
    ocr: number;
    total: number;
  };
}

interface ImageFile {
  id: number;
  file: File;
  preview: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: DetectionResult;
  error?: string;
}

interface BatchResult {
  total_images: number;
  processed_images: number;
  successful_detections: number;
  total_products_found: number;
  results: DetectionResult[];
}

const ProductRecognition: React.FC = () => {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState<string>('');
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [imageFiles, setImageFiles] = useState<ImageFile[]>([]);
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
  const [estimatedTime, setEstimatedTime] = useState<string>('');
  const [processedCount, setProcessedCount] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [useOcr, setUseOcr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Check backend connection status
    const checkConnection = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/products/rayons/', { timeout: 5000 });
        setConnectionStatus('connected');
      } catch (error) {
        console.error('Backend connection failed:', error);
        setConnectionStatus('disconnected');
      }
    };

    checkConnection();
  }, []);

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      console.log('Selected file:', file.name, 'Size:', file.size, 'Type:', file.type);
      
      if (file.size > 10 * 1024 * 1024) {
        setError(`File size must be less than 10MB. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError(`Please select an image file. Current type: ${file.type}`);
        return;
      }
      
      try {
        setSelectedImage(file);
        setPreviewUrl(URL.createObjectURL(file));
        setError('');
        setDetectionResult(null);
        console.log('Image loaded successfully');
      } catch (error) {
        console.error('Error creating preview URL:', error);
        setError('Error loading image preview');
      }
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) {
      console.log('Dropped file:', file.name, 'Size:', file.size, 'Type:', file.type);
      
      if (file.size > 10 * 1024 * 1024) {
        setError(`File size must be less than 10MB. Current size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
        return;
      }
      if (!file.type.startsWith('image/')) {
        setError(`Please drop an image file. Current type: ${file.type}`);
        return;
      }
      
      try {
        setSelectedImage(file);
        setPreviewUrl(URL.createObjectURL(file));
        setError('');
        setDetectionResult(null);
        console.log('Image dropped successfully');
      } catch (error) {
        console.error('Error creating preview URL:', error);
        setError('Error loading image preview');
      }
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const clearImage = () => {
    setSelectedImage(null);
    setPreviewUrl('');
    setDetectionResult(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const recognizeProducts = async () => {
    if (!selectedImage) {
      setError('Please select an image first');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      console.log('Starting recognition for image:', selectedImage.name);
      // Use FormData for API (like the working HTML version)
      const formData = new FormData();
      formData.append('image', selectedImage);
      formData.append('confidence_threshold', '0.4');
      formData.append('use_ocr', useOcr.toString());

      console.log('FormData created, sending request...');
      const response = await axios.post('http://localhost:8000/api/detections/recognize-products-yolo/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000, // 30 second timeout
      });

          if (response.data.status === 'success') {
            const result: DetectionResult = {
              id: Date.now(),
              total_detections: response.data.total_detections || 0,
              yolo_detections: response.data.yolo_detections || 0,
              ocr_detections: response.data.ocr_detections || 0,
              annotated_image: response.data.annotated_image || '',
              detected_products: response.data.detections?.map((detection: any, index: number) => ({
                id: index + 1,
                name: detection.name || 'Unknown Product',
                confidence: detection.confidence || 0,
                bbox: detection.bbox || [0, 0, 100, 100],
                zone: detection.zone || 'Unknown',
                method: detection.method || 'YOLO',
                type: detection.type || 'visual_detection',
                cropped_image: detection.product_image || '',
                original_text: detection.original_text || '',
              })) || [],
              detection_summary: response.data.detection_summary,
            };

            setDetectionResult(result);
          } else {
            setError(response.data.error || 'Recognition failed');
          }
    } catch (err: any) {
      console.error('Recognition error:', err);
      
      if (err.code === 'ECONNABORTED') {
        setError('Request timeout - please try with a smaller image or check your connection');
      } else if (err.response?.status === 413) {
        setError('Image too large - please use an image smaller than 10MB');
      } else if (err.response?.status === 500) {
        setError('Server error - please check if the backend is running and try again');
      } else if (err.response?.data?.error) {
        setError(`Server error: ${err.response.data.error}`);
      } else if (err.message) {
        setError(`Error: ${err.message}`);
      } else {
        setError('Failed to recognize products - please try again');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Batch processing functions
  const handleBatchImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validFiles = files.filter(file => {
      if (file.size > 10 * 1024 * 1024) {
        setError(`File ${file.name} is too large (max 10MB)`);
        return false;
      }
      if (!file.type.startsWith('image/')) {
        setError(`File ${file.name} is not an image`);
        return false;
      }
      return true;
    });

    const newImageFiles: ImageFile[] = validFiles.map((file, index) => ({
      id: Date.now() + index,
      file,
      preview: URL.createObjectURL(file),
      status: 'pending' as const,
    }));

    setImageFiles(prev => [...prev, ...newImageFiles]);
    setError('');
  };

  const removeImage = (id: number) => {
    setImageFiles(prev => {
      const image = prev.find(img => img.id === id);
      if (image) {
        URL.revokeObjectURL(image.preview);
      }
      return prev.filter(img => img.id !== id);
    });
  };

  const clearAllImages = () => {
    imageFiles.forEach(img => URL.revokeObjectURL(img.preview));
    setImageFiles([]);
    setBatchResult(null);
    setBatchProgress(0);
  };

  const processBatchImages = async () => {
    if (imageFiles.length === 0) {
      setError('Please select images to process');
      return;
    }

    setIsBatchProcessing(true);
    setBatchProgress(0);
    setError('');
    setProcessedCount(0);
    setStartTime(Date.now());
    setEstimatedTime('Calculating...');

    const results: DetectionResult[] = [];
    let successfulDetections = 0;
    let totalProductsFound = 0;

    try {
      const BATCH_SIZE = 10; // Process 10 images at a time
      const MAX_CONCURRENT = 5; // Maximum 5 concurrent requests
      
      console.log(`Starting optimized batch processing of ${imageFiles.length} images in batches of ${BATCH_SIZE}`);

      // Process images in batches for better performance
      for (let batchStart = 0; batchStart < imageFiles.length; batchStart += BATCH_SIZE) {
        const batchEnd = Math.min(batchStart + BATCH_SIZE, imageFiles.length);
        const batch = imageFiles.slice(batchStart, batchEnd);
        
        console.log(`Processing batch ${Math.floor(batchStart / BATCH_SIZE) + 1}: images ${batchStart + 1}-${batchEnd}`);

        // Process batch concurrently with limited concurrency
        const batchPromises = batch.map(async (imageFile, index) => {
          const globalIndex = batchStart + index;
          
          // Update status to processing
          setImageFiles(prev => prev.map(img => 
            img.id === imageFile.id 
              ? { ...img, status: 'processing' }
              : img
          ));

          try {
            const formData = new FormData();
            formData.append('image', imageFile.file);
            formData.append('confidence_threshold', '0.4');
            formData.append('use_ocr', useOcr.toString());

            const response = await axios.post('http://localhost:8000/api/detections/recognize-products-yolo/', formData, {
              headers: {
                'Content-Type': 'multipart/form-data',
              },
              timeout: 120000, // 2 minute timeout per image
            });

            if (response.data.status === 'success') {
              const result: DetectionResult = {
                id: imageFile.id,
                total_detections: response.data.total_detections || 0,
                yolo_detections: response.data.yolo_detections || 0,
                ocr_detections: response.data.ocr_detections || 0,
                annotated_image: response.data.annotated_image || '',
                detected_products: response.data.detections?.map((detection: any, index: number) => ({
                  id: index + 1,
                  name: detection.name || 'Unknown Product',
                  confidence: detection.confidence || 0,
                  bbox: detection.bbox || [0, 0, 100, 100],
                  zone: detection.zone || 'Unknown',
                  method: detection.method || 'YOLO',
                  type: detection.type || 'visual_detection',
                  cropped_image: detection.product_image || '',
                  original_text: detection.original_text || '',
                })) || [],
                detection_summary: response.data.detection_summary,
              };

              // Update status to completed
              setImageFiles(prev => prev.map(img => 
                img.id === imageFile.id 
                  ? { ...img, status: 'completed', result }
                  : img
              ));

              return { success: true, result, imageFile };
            } else {
              // Update status to error
              setImageFiles(prev => prev.map(img => 
                img.id === imageFile.id 
                  ? { ...img, status: 'error', error: response.data.error || 'Recognition failed' }
                  : img
              ));
              return { success: false, error: response.data.error, imageFile };
            }
          } catch (err: any) {
            console.error(`Error processing image ${imageFile.file.name}:`, err);
            // Update status to error
            setImageFiles(prev => prev.map(img => 
              img.id === imageFile.id 
                ? { ...img, status: 'error', error: err.response?.data?.error || 'Recognition failed' }
                : img
            ));
            return { success: false, error: err, imageFile };
          }
        });

        // Process batch with limited concurrency and delays
        const batchResults = await Promise.allSettled(
          batchPromises.map((promise, index) => 
            new Promise((resolve) => {
              // Add delay between requests to avoid overwhelming the server
              setTimeout(() => {
                promise.then(resolve).catch(resolve);
              }, index * 200); // 200ms delay between requests
            })
          )
        );

        // Collect successful results
        batchResults.forEach((result) => {
          if (result.status === 'fulfilled' && result.value && typeof result.value === 'object' && 'success' in result.value && result.value.success) {
            const value = result.value as { success: boolean; result: DetectionResult; imageFile: any };
            results.push(value.result);
            successfulDetections++;
            totalProductsFound += value.result.total_detections;
          }
        });

        // Update progress and estimated time
        const progress = ((batchEnd) / imageFiles.length) * 100;
        setBatchProgress(Math.min(progress, 100));
        setProcessedCount(batchEnd);
        
        // Calculate estimated time remaining
        if (batchEnd > 0) {
          const elapsed = Date.now() - startTime;
          const avgTimePerImage = elapsed / batchEnd;
          const remainingImages = imageFiles.length - batchEnd;
          const estimatedRemaining = (remainingImages * avgTimePerImage) / 1000; // in seconds
          
          if (estimatedRemaining > 60) {
            setEstimatedTime(`${Math.round(estimatedRemaining / 60)} minutes remaining`);
          } else {
            setEstimatedTime(`${Math.round(estimatedRemaining)} seconds remaining`);
          }
        }

        // Add delay between batches to prevent server overload
        if (batchEnd < imageFiles.length) {
          console.log(`Batch ${Math.floor(batchStart / BATCH_SIZE) + 1} completed. Waiting before next batch...`);
          await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second delay between batches
        }
      }

      setBatchResult({
        total_images: imageFiles.length,
        processed_images: imageFiles.length,
        successful_detections: successfulDetections,
        total_products_found: totalProductsFound,
        results,
      });

    } catch (err: any) {
      setError('Batch processing failed');
    } finally {
      setIsBatchProcessing(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Product Recognition
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Upload images to detect and classify products using AI - Single image or batch processing
      </Typography>

      {/* Connection Status */}
      <Box sx={{ mb: 2 }}>
        <Chip
          icon={
            connectionStatus === 'connected' ? <CheckCircleIcon /> :
            connectionStatus === 'disconnected' ? <ErrorIcon /> :
            <CircularProgress size={16} />
          }
          label={
            connectionStatus === 'connected' ? 'Backend Connected' :
            connectionStatus === 'disconnected' ? 'Backend Disconnected - Check if server is running' :
            'Checking Connection...'
          }
          color={
            connectionStatus === 'connected' ? 'success' :
            connectionStatus === 'disconnected' ? 'error' :
            'default'
          }
          variant="outlined"
        />
      </Box>

      {/* OCR Option */}
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={useOcr}
              onChange={(e) => setUseOcr(e.target.checked)}
              color="primary"
            />
          }
          label="Enable OCR Text Detection"
        />
        <Chip
          label={useOcr ? "OCR Enabled" : "YOLO Only"}
          color={useOcr ? "primary" : "default"}
          variant="outlined"
          size="small"
        />
        <Typography variant="body2" color="text.secondary">
          {useOcr ? "Combines YOLO visual detection with OCR text recognition" : "Uses only YOLO visual detection (faster)"}
        </Typography>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab 
            icon={<CameraIcon />} 
            label="Single Image" 
            iconPosition="start"
          />
          <Tab 
            icon={<CollectionsIcon />} 
            label="Batch Processing" 
            iconPosition="start"
          />
        </Tabs>
      </Box>

      {/* Single Image Tab */}
      {activeTab === 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Paper
              variant="outlined"
              sx={{
                p: 4,
                textAlign: 'center',
                border: '2px dashed',
                borderColor: 'primary.main',
                cursor: 'pointer',
                '&:hover': {
                  borderColor: 'primary.dark',
                  backgroundColor: 'action.hover',
                },
              }}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Click to upload or drag & drop
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Supports JPG, PNG, JPEG (Max 10MB)
              </Typography>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                style={{ display: 'none' }}
              />
            </Paper>

            {previewUrl && (
              <Box sx={{ mt: 2, textAlign: 'center' }}>
                <img
                  src={previewUrl}
                  alt="Preview"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '400px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                  onClick={() => setShowImageDialog(true)}
                />
              </Box>
            )}

            <Box sx={{ mt: 2, display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button
                variant="contained"
                startIcon={<CameraIcon />}
                onClick={recognizeProducts}
                disabled={!selectedImage || isLoading}
              >
                {isLoading ? <CircularProgress size={20} /> : 'Recognize Products'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<ClearIcon />}
                onClick={clearImage}
                disabled={!selectedImage}
              >
                Clear
              </Button>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {error}
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Batch Processing Tab */}
      {activeTab === 1 && (
        <>
          {/* Batch Upload Area */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Paper
                variant="outlined"
                sx={{
                  p: 4,
                  textAlign: 'center',
                  border: '2px dashed',
                  borderColor: 'secondary.main',
                  cursor: 'pointer',
                  '&:hover': {
                    borderColor: 'secondary.dark',
                    backgroundColor: 'action.hover',
                  },
                }}
                onClick={() => batchFileInputRef.current?.click()}
              >
                <CollectionsIcon sx={{ fontSize: 48, color: 'secondary.main', mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Click to upload multiple images
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Select multiple JPG, PNG, JPEG files (Max 10MB each)
                </Typography>
                <input
                  ref={batchFileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleBatchImageSelect}
                  style={{ display: 'none' }}
                />
              </Paper>

              {imageFiles.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6">
                      Selected Images ({imageFiles.length})
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<ClearIcon />}
                      onClick={clearAllImages}
                      size="small"
                    >
                      Clear All
                    </Button>
                  </Box>

                  {/* Progress Bar */}
                  {isBatchProcessing && (
                    <Box sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2">
                          Processing images... ({processedCount}/{imageFiles.length})
                        </Typography>
                        <Typography variant="body2">{Math.round(batchProgress)}%</Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={batchProgress} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                        <Typography variant="body2" color="text.secondary">
                          {estimatedTime}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Optimized for large volumes (10 images/batch)
                        </Typography>
                      </Box>
                    </Box>
                  )}

                  {/* Image List */}
                  <List dense>
                    {imageFiles.map((imageFile) => (
                      <ListItem
                        key={imageFile.id}
                        sx={{
                          border: '1px solid',
                          borderColor: 'divider',
                          borderRadius: 1,
                          mb: 1,
                        }}
                      >
                        <ListItemIcon>
                          <img
                            src={imageFile.preview}
                            alt="Preview"
                            style={{
                              width: 40,
                              height: 40,
                              objectFit: 'cover',
                              borderRadius: 4,
                            }}
                          />
                        </ListItemIcon>
                        <ListItemText
                          primary={imageFile.file.name}
                          secondary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {imageFile.status === 'pending' && (
                                <Chip label="Pending" size="small" color="default" />
                              )}
                              {imageFile.status === 'processing' && (
                                <Chip 
                                  label="Processing" 
                                  size="small" 
                                  color="info" 
                                  icon={<CircularProgress size={12} />}
                                />
                              )}
                              {imageFile.status === 'completed' && (
                                <Chip 
                                  label={`${imageFile.result?.total_detections || 0} products`} 
                                  size="small" 
                                  color="success" 
                                  icon={<CheckCircleIcon />}
                                />
                              )}
                              {imageFile.status === 'error' && (
                                <Chip 
                                  label="Error" 
                                  size="small" 
                                  color="error" 
                                  icon={<ErrorIcon />}
                                />
                              )}
                            </Box>
                          }
                        />
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          {imageFile.status === 'completed' && imageFile.result && (
                            <Tooltip title="View Results">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setDetectionResult(imageFile.result!);
                                  setActiveTab(0);
                                }}
                              >
                                <VisibilityIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Remove">
                            <IconButton
                              size="small"
                              onClick={() => removeImage(imageFile.id)}
                              disabled={isBatchProcessing}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </ListItem>
                    ))}
                  </List>

                  <Box sx={{ mt: 2, display: 'flex', gap: 2, justifyContent: 'center' }}>
                    <Button
                      variant="contained"
                      startIcon={<BatchPredictionIcon />}
                      onClick={processBatchImages}
                      disabled={imageFiles.length === 0 || isBatchProcessing}
                      size="large"
                    >
                      {isBatchProcessing ? (
                        <CircularProgress size={20} />
                      ) : (
                        `Process ${imageFiles.length} Images`
                      )}
                    </Button>
                  </Box>
                </Box>
              )}

              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Batch Results Summary */}
          {batchResult && (
            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Batch Processing Results
                </Typography>
                
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12} sm={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="primary">
                        {batchResult.total_images}
                      </Typography>
                      <Typography variant="body2">Total Images</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="success.main">
                        {batchResult.successful_detections}
                      </Typography>
                      <Typography variant="body2">Successful</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="info.main">
                        {batchResult.total_products_found}
                      </Typography>
                      <Typography variant="body2">Products Found</Typography>
                    </Paper>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <Paper sx={{ p: 2, textAlign: 'center' }}>
                      <Typography variant="h4" color="warning.main">
                        {Math.round((batchResult.successful_detections / batchResult.total_images) * 100)}%
                      </Typography>
                      <Typography variant="body2">Success Rate</Typography>
                    </Paper>
                  </Grid>
                </Grid>

                <Typography variant="h6" gutterBottom>
                  Individual Results
                </Typography>
                <Grid container spacing={2}>
                  {batchResult.results.map((result, index) => (
                    <Grid item xs={12} sm={6} md={4} key={result.id}>
                      <Card variant="outlined">
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="h6">Image {index + 1}</Typography>
                            <Chip
                              label={`${result.total_detections} products`}
                              color="primary"
                              size="small"
                            />
                          </Box>
                          {result.annotated_image && (
                            <img
                              src={`data:image/jpeg;base64,${result.annotated_image}`}
                              alt={`Result ${index + 1}`}
                              style={{
                                width: '100%',
                                height: '150px',
                                objectFit: 'cover',
                                borderRadius: '4px',
                                cursor: 'pointer',
                              }}
                              onClick={() => {
                                setDetectionResult(result);
                                setActiveTab(0);
                              }}
                            />
                          )}
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Click to view details
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Results - Only show in Single Image tab */}
      {detectionResult && activeTab === 0 && (
        <Card>
          <CardContent>
            <Typography variant="h5" gutterBottom>
              Detection Results
            </Typography>
            
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} sm={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    {detectionResult.total_detections}
                  </Typography>
                  <Typography variant="body2">Total Detections</Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="success.main">
                    {detectionResult.yolo_detections}
                  </Typography>
                  <Typography variant="body2">YOLO (Visual)</Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="info.main">
                    {detectionResult.ocr_detections}
                  </Typography>
                  <Typography variant="body2">
                    OCR (Text) {!useOcr && <Chip label="Disabled" size="small" color="default" />}
                  </Typography>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="secondary.main">
                    {detectionResult.yolo_detections + detectionResult.ocr_detections}
                  </Typography>
                  <Typography variant="body2">Combined</Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Annotated Image with Bounding Boxes */}
            {detectionResult.annotated_image && (
              <Box sx={{ mb: 3, textAlign: 'center' }}>
                <Typography variant="h6" gutterBottom>
                  Detection Results with Bounding Boxes
                </Typography>
                <img
                  src={`data:image/jpeg;base64,${detectionResult.annotated_image}`}
                  alt="Detection Results"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '600px',
                    borderRadius: '8px',
                    border: '2px solid #00bcd4',
                    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                  }}
                />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Cyan boxes: YOLO visual detection | Green boxes: OCR text detection
                </Typography>
              </Box>
            )}

            {/* Detected Products - Enhanced Combined Display */}
            <Typography variant="h6" gutterBottom>
              Detected Products Details
            </Typography>
            
            {/* Group products by name for combined display */}
            {(() => {
              const groupedProducts = detectionResult.detected_products.reduce((acc, product) => {
                const key = product.name.toLowerCase();
                if (!acc[key]) {
                  acc[key] = [];
                }
                acc[key].push(product);
                return acc;
              }, {} as Record<string, typeof detectionResult.detected_products>);

              return (
                <Grid container spacing={2}>
                  {Object.entries(groupedProducts).map(([productName, products]) => {
                    const yoloProduct = products.find(p => p.type === 'visual_detection');
                    const ocrProduct = products.find(p => p.type === 'text_detection');
                    const hasBoth = yoloProduct && ocrProduct;
                    const hasYolo = !!yoloProduct;
                    const hasOcr = !!ocrProduct;

                    return (
                      <Grid item xs={12} sm={6} md={4} key={productName}>
                        <Card 
                          variant="outlined" 
                          sx={{ 
                            borderLeft: hasBoth ? '4px solid #ff9800' : 
                                       hasYolo ? '4px solid #4caf50' : '4px solid #2196f3',
                            backgroundColor: hasBoth ? '#fff3e0' : 
                                           hasYolo ? '#f1f8e9' : '#e3f2fd',
                            position: 'relative',
                            overflow: 'visible'
                          }}
                        >
                          {/* Combined Detection Badge */}
                          {hasBoth && (
                            <Chip
                              label="COMBINED"
                              color="warning"
                              size="small"
                              sx={{
                                position: 'absolute',
                                top: -8,
                                right: 8,
                                fontWeight: 'bold',
                                fontSize: '0.7rem'
                              }}
                            />
                          )}

                          <CardContent>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                                {products[0].name}
                              </Typography>
                              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {hasYolo && (
                                  <Chip
                                    label="YOLO"
                                    color="success"
                                    size="small"
                                    icon={<span style={{ fontSize: '12px' }}>👁️</span>}
                                  />
                                )}
                                {hasOcr && (
                                  <Chip
                                    label="OCR"
                                    color="info"
                                    size="small"
                                    icon={<span style={{ fontSize: '12px' }}>📝</span>}
                                  />
                                )}
                              </Box>
                            </Box>

                            {/* Detection Methods Comparison */}
                            <Box sx={{ mb: 2 }}>
                              {hasYolo && (
                                <Box sx={{ mb: 1, p: 1, bgcolor: 'rgba(76, 175, 80, 0.1)', borderRadius: 1 }}>
                                  <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#4caf50' }}>
                                    Visual Detection (YOLO)
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    Confidence: {(yoloProduct.confidence * 100).toFixed(1)}%
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    Method: {yoloProduct.method}
                                  </Typography>
                                </Box>
                              )}
                              
                              {hasOcr && (
                                <Box sx={{ mb: 1, p: 1, bgcolor: 'rgba(33, 150, 243, 0.1)', borderRadius: 1 }}>
                                  <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#2196f3' }}>
                                    Text Detection (OCR)
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    Confidence: {(ocrProduct.confidence * 100).toFixed(1)}%
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
                                    Method: {ocrProduct.method}
                                  </Typography>
                                  {ocrProduct.original_text && (
                                    <Typography variant="body2" color="text.secondary">
                                      Detected Text: "{ocrProduct.original_text}"
                                    </Typography>
                                  )}
                                </Box>
                              )}
                            </Box>

                            {/* Combined Information */}
                            <Box sx={{ mb: 2 }}>
                              <Typography variant="body2" color="text.secondary" gutterBottom>
                                <strong>Zone:</strong> {products[0].zone}
                              </Typography>
                              <Typography variant="body2" color="text.secondary" gutterBottom>
                                <strong>Bounding Box:</strong> [{products[0].bbox.map(b => b.toFixed(0)).join(', ')}]
                              </Typography>
                              {hasBoth && (
                                <Typography variant="body2" color="success.main" sx={{ fontWeight: 'bold' }}>
                                  ✓ High confidence detection with both visual and text recognition
                                </Typography>
                              )}
                            </Box>

                            {/* Product Image */}
                            {(yoloProduct?.cropped_image || ocrProduct?.cropped_image) && (
                              <Box sx={{ mt: 2, textAlign: 'center' }}>
                                <img
                                  src={`data:image/jpeg;base64,${(yoloProduct?.cropped_image || ocrProduct?.cropped_image)}`}
                                  alt={productName}
                                  style={{
                                    maxWidth: '120px',
                                    maxHeight: '120px',
                                    borderRadius: '8px',
                                    border: hasBoth ? '2px solid #ff9800' : 
                                           hasYolo ? '2px solid #4caf50' : '2px solid #2196f3',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                  }}
                                />
                              </Box>
                            )}

                            {/* Detection Quality Indicator */}
                            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                              <Chip
                                label={
                                  hasBoth ? 'Excellent Detection' :
                                  hasYolo ? 'Visual Detection Only' :
                                  'Text Detection Only'
                                }
                                color={
                                  hasBoth ? 'success' :
                                  hasYolo ? 'warning' :
                                  'info'
                                }
                                size="small"
                                sx={{ fontWeight: 'bold' }}
                              />
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              );
            })()}

            {/* Annotated Image */}
            {detectionResult.annotated_image && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Annotated Image with Bounding Boxes
                </Typography>
                <img
                  src={`data:image/jpeg;base64,${detectionResult.annotated_image}`}
                  alt="Annotated"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '500px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                  onClick={() => setShowImageDialog(true)}
                />
              </Box>
            )}
          </CardContent>
        </Card>
      )}

      {/* Image Dialog */}
      <Dialog
        open={showImageDialog}
        onClose={() => setShowImageDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Image Preview</DialogTitle>
        <DialogContent>
          <img
            src={previewUrl || (detectionResult?.annotated_image ? `data:image/jpeg;base64,${detectionResult.annotated_image}` : '')}
            alt="Preview"
            style={{ width: '100%', height: 'auto' }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowImageDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProductRecognition;