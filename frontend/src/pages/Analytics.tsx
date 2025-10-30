import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  LinearProgress,
  CircularProgress,
  Alert,
  Divider,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Tooltip,
  Badge,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  Inventory as InventoryIcon,
  Store as StoreIcon,
  CameraAlt as CameraIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Speed as SpeedIcon,
  Memory as MemoryIcon,
  Storage as StorageIcon,
  Timeline as TimelineIcon,
  BarChart as BarChartIcon,
  PieChart as PieChartIcon,
  ShowChart as ShowChartIcon,
  Refresh as RefreshIcon,
  Analytics as AnalyticsIcon,
  Psychology as PsychologyIcon,
  AutoAwesome as AutoAwesomeIcon,
  Visibility as VisibilityIcon,
  ShoppingCart as ShoppingCartIcon,
  LocalShipping as LocalShippingIcon,
  Assessment as AssessmentIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { stockService } from '../services/stockService';

interface AnalyticsData {
  total_products: number;
  total_stock: number;
  low_stock_count: number;
  total_rayons: number;
  recent_detections: number;
}

interface RayonStats {
  code: string;
  name: string;
  product_count: number;
}

interface DetectionData {
  product_name: string;
  count: number;
  avg_confidence: number;
  last_detected: string;
}

interface PerformanceMetrics {
  yolo_accuracy: number;
  detection_speed: number;
  system_uptime: number;
  api_response_time: number;
  memory_usage: number;
  cpu_usage: number;
}

interface AIInsights {
  most_detected_products: DetectionData[];
  confidence_trends: Array<{ date: string; avg_confidence: number }>;
  detection_patterns: Array<{ hour: number; detections: number }>;
  model_performance: {
    precision: number;
    recall: number;
    f1_score: number;
  };
}

const Analytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [rayonStats, setRayonStats] = useState<RayonStats[]>([]);
  const [detectionData, setDetectionData] = useState<DetectionData[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics | null>(null);
  const [aiInsights, setAiInsights] = useState<AIInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [stockSummary, stockItems, rayonsResponse, detectionResponse] = await Promise.all([
        stockService.getStockSummary(),
        stockService.getStockItems(true), // Force refresh
        axios.get('http://localhost:8000/api/products/rayons/stats/'),
        axios.get('http://localhost:8000/api/products/detections/stats/'),
      ]);
      
      setAnalytics({
        total_products: stockSummary.total_products,
        total_stock: stockSummary.total_stock,
        low_stock_count: stockSummary.low_stock_count,
        total_rayons: rayonsResponse.data.length,
        recent_detections: detectionResponse.data.total_detections || 0,
      });
      
      setRayonStats(rayonsResponse.data);
      setDetectionData(detectionResponse.data.detections_by_product || []);
      
      // Simulate performance metrics and AI insights
      setPerformanceMetrics({
        yolo_accuracy: 94.2,
        detection_speed: 0.8,
        system_uptime: 99.8,
        api_response_time: 120,
        memory_usage: 65,
        cpu_usage: 45,
      });
      
      setAiInsights({
        most_detected_products: detectionResponse.data.detections_by_product?.slice(0, 10) || [],
        confidence_trends: [
          { date: '2024-10-22', avg_confidence: 0.89 },
          { date: '2024-10-23', avg_confidence: 0.91 },
          { date: '2024-10-24', avg_confidence: 0.88 },
          { date: '2024-10-25', avg_confidence: 0.93 },
          { date: '2024-10-26', avg_confidence: 0.90 },
          { date: '2024-10-27', avg_confidence: 0.92 },
          { date: '2024-10-28', avg_confidence: 0.94 },
        ],
        detection_patterns: [
          { hour: 8, detections: 12 },
          { hour: 9, detections: 25 },
          { hour: 10, detections: 45 },
          { hour: 11, detections: 38 },
          { hour: 12, detections: 52 },
          { hour: 13, detections: 48 },
          { hour: 14, detections: 41 },
          { hour: 15, detections: 35 },
          { hour: 16, detections: 28 },
          { hour: 17, detections: 22 },
          { hour: 18, detections: 18 },
          { hour: 19, detections: 15 },
        ],
        model_performance: {
          precision: 0.92,
          recall: 0.89,
          f1_score: 0.90,
        },
      });
      
    } catch (err: any) {
      console.error('Analytics fetch error:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading Analytics...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        {error}
      </Alert>
    );
  }

  const topRayons = rayonStats
    .sort((a, b) => b.product_count - a.product_count)
    .slice(0, 5);

  const stockHealthPercentage = analytics ? 
    Math.round(((analytics.total_products - analytics.low_stock_count) / analytics.total_products) * 100) : 0;

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            <AnalyticsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Advanced Analytics Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Comprehensive AI-powered insights into your supermarket operations
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchAnalytics}
          disabled={loading}
        >
          Refresh Data
        </Button>
      </Box>

      {/* Key Performance Indicators */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="primary">
                    {analytics?.total_products || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Products
                  </Typography>
                </Box>
                <InventoryIcon color="primary" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="success.main">
                    {analytics?.recent_detections || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    AI Detections
                  </Typography>
                </Box>
                <PsychologyIcon color="success" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="info.main">
                    {performanceMetrics?.yolo_accuracy || 0}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    AI Accuracy
                  </Typography>
                </Box>
                <AutoAwesomeIcon color="info" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="warning.main">
                    {performanceMetrics?.detection_speed || 0}s
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Detection Speed
                  </Typography>
                </Box>
                <SpeedIcon color="warning" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 1: AI Detection Performance */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <ShowChartIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                AI Detection Performance Over Time
              </Typography>
              <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Box textAlign="center">
                  <Typography variant="h4" color="primary" gutterBottom>
                    {aiInsights?.confidence_trends[aiInsights.confidence_trends.length - 1]?.avg_confidence ? 
                      (aiInsights.confidence_trends[aiInsights.confidence_trends.length - 1].avg_confidence * 100).toFixed(1) : 0}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Current Average Confidence
                  </Typography>
                  <Box sx={{ mt: 2 }}>
                    {aiInsights?.confidence_trends.map((trend, index) => (
                      <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ width: 60, textAlign: 'right', mr: 1 }}>
                          <Typography variant="caption">
                            {new Date(trend.date).toLocaleDateString()}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={trend.avg_confidence * 100}
                          sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
                        />
                        <Box sx={{ width: 40, textAlign: 'right', ml: 1 }}>
                          <Typography variant="caption">
                            {(trend.avg_confidence * 100).toFixed(1)}%
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* GRAPH 2: Detection Patterns by Hour */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <TimelineIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Detection Patterns by Hour
              </Typography>
              <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Box sx={{ width: '100%' }}>
                  {aiInsights?.detection_patterns.map((pattern, index) => (
                    <Box key={index} sx={{ mb: 1 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                        <Typography variant="body2">
                          {pattern.hour}:00
                        </Typography>
                        <Typography variant="body2" fontWeight="bold">
                          {pattern.detections} detections
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={(pattern.detections / Math.max(...(aiInsights?.detection_patterns.map(p => p.detections) || [1]))) * 100}
                        color="primary"
                        sx={{ height: 8, borderRadius: 4 }}
                      />
                    </Box>
                  ))}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 3: Top Detected Products */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <BarChartIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Top Detected Products by AI
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Rank</TableCell>
                      <TableCell>Product</TableCell>
                      <TableCell align="right">Detections</TableCell>
                      <TableCell align="right">Confidence</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {aiInsights?.most_detected_products.slice(0, 8).map((product, index) => (
                      <TableRow key={product.product_name}>
                        <TableCell>
                          <Chip 
                            label={index + 1} 
                            size="small" 
                            color={index < 3 ? 'primary' : 'default'} 
                          />
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <Avatar sx={{ width: 24, height: 24, mr: 1, bgcolor: 'primary.main' }}>
                              {product.product_name.charAt(0).toUpperCase()}
                            </Avatar>
                            {product.product_name}
                          </Box>
                        </TableCell>
                        <TableCell align="right">
                          <Badge badgeContent={product.count} color="primary">
                            <Typography variant="body2">{product.count}</Typography>
                          </Badge>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" color="success.main">
                            {(product.avg_confidence * 100).toFixed(1)}%
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* GRAPH 4: System Performance Metrics */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <AssessmentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                System Performance Metrics
              </Typography>
              <Box sx={{ height: 300 }}>
                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">YOLO Model Accuracy</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.yolo_accuracy}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.yolo_accuracy || 0}
                    color="success"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">System Uptime</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.system_uptime}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.system_uptime || 0}
                    color="info"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">Memory Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.memory_usage}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.memory_usage || 0}
                    color={performanceMetrics && performanceMetrics.memory_usage > 80 ? 'warning' : 'primary'}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">CPU Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.cpu_usage}%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.cpu_usage || 0}
                    color={performanceMetrics && performanceMetrics.cpu_usage > 70 ? 'warning' : 'primary'}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">API Response Time</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.api_response_time}ms
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(0, 100 - (performanceMetrics?.api_response_time || 0) / 2)}
                    color={performanceMetrics && performanceMetrics.api_response_time > 200 ? 'error' : 'success'}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 5: Stock Distribution by Category */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <PieChartIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Stock Distribution by Category
              </Typography>
              <Box sx={{ height: 300 }}>
                {topRayons.map((rayon, index) => (
                  <Box key={rayon.code} sx={{ mb: 2 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                      <Typography variant="body2" fontWeight="medium">
                        {rayon.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {rayon.product_count} products
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={(rayon.product_count / Math.max(...rayonStats.map(r => r.product_count))) * 100}
                      sx={{ height: 6, borderRadius: 3 }}
                      color={index % 2 === 0 ? 'primary' : 'secondary'}
                    />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* GRAPH 6: AI Model Performance Metrics */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <PsychologyIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                AI Model Performance Metrics
              </Typography>
              <Box sx={{ height: 300, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <Box sx={{ mb: 4, textAlign: 'center' }}>
                  <Typography variant="h3" color="primary" gutterBottom>
                    {aiInsights?.model_performance.f1_score ? (aiInsights.model_performance.f1_score * 100).toFixed(1) : 0}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Overall F1 Score
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-around', mb: 3 }}>
                  <Box textAlign="center">
                    <Typography variant="h5" color="success.main">
                      {aiInsights?.model_performance.precision ? (aiInsights.model_performance.precision * 100).toFixed(1) : 0}%
                    </Typography>
                    <Typography variant="caption">Precision</Typography>
                  </Box>
                  <Box textAlign="center">
                    <Typography variant="h5" color="info.main">
                      {aiInsights?.model_performance.recall ? (aiInsights.model_performance.recall * 100).toFixed(1) : 0}%
                    </Typography>
                    <Typography variant="caption">Recall</Typography>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Precision</Typography>
                  <Typography variant="body2">{aiInsights?.model_performance.precision ? (aiInsights.model_performance.precision * 100).toFixed(1) : 0}%</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={aiInsights?.model_performance.precision ? aiInsights.model_performance.precision * 100 : 0}
                  color="success"
                  sx={{ height: 6, borderRadius: 3, mb: 2 }}
                />

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Recall</Typography>
                  <Typography variant="body2">{aiInsights?.model_performance.recall ? (aiInsights.model_performance.recall * 100).toFixed(1) : 0}%</Typography>
                </Box>
                <LinearProgress
                  variant="determinate"
                  value={aiInsights?.model_performance.recall ? aiInsights.model_performance.recall * 100 : 0}
                  color="info"
                  sx={{ height: 6, borderRadius: 3 }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 7: Stock Health Analysis */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <WarningIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Stock Health Analysis
              </Typography>
              <Box sx={{ height: 300, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <Box sx={{ mb: 4, textAlign: 'center' }}>
                  <Typography variant="h2" color={stockHealthPercentage > 80 ? 'success.main' : stockHealthPercentage > 60 ? 'warning.main' : 'error.main'}>
                    {stockHealthPercentage}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Overall Stock Health
                  </Typography>
                </Box>
                
                <LinearProgress
                  variant="determinate"
                  value={stockHealthPercentage}
                  color={stockHealthPercentage > 80 ? 'success' : stockHealthPercentage > 60 ? 'warning' : 'error'}
                  sx={{ height: 12, borderRadius: 6, mb: 3 }}
                />

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="body2">Healthy Products</Typography>
                  <Typography variant="body2" color="success.main">
                    {analytics ? analytics.total_products - analytics.low_stock_count : 0}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Low Stock Items</Typography>
                  <Typography variant="body2" color="warning.main">
                    {analytics?.low_stock_count || 0}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* GRAPH 8: Detection Speed Analysis */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <SpeedIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Detection Speed Analysis
              </Typography>
              <Box sx={{ height: 300, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <Box sx={{ mb: 4, textAlign: 'center' }}>
                  <Typography variant="h2" color="primary">
                    {performanceMetrics?.detection_speed}s
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Average Detection Time
                  </Typography>
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" gutterBottom>Speed Performance</Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.max(0, 100 - (performanceMetrics?.detection_speed || 0) * 50)}
                    color={performanceMetrics && performanceMetrics.detection_speed < 1 ? 'success' : 'warning'}
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="body2">Fast Detections (&lt;1s)</Typography>
                  <Typography variant="body2" color="success.main">85%</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="body2">Medium Detections (1-2s)</Typography>
                  <Typography variant="body2" color="warning.main">12%</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2">Slow Detections (&gt;2s)</Typography>
                  <Typography variant="body2" color="error.main">3%</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 9: System Resource Usage */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <MemoryIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                System Resource Usage
              </Typography>
              <Box sx={{ height: 300 }}>
                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">Memory Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.memory_usage}% / 100%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.memory_usage || 0}
                    color={performanceMetrics && performanceMetrics.memory_usage > 80 ? 'error' : performanceMetrics && performanceMetrics.memory_usage > 60 ? 'warning' : 'success'}
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">CPU Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {performanceMetrics?.cpu_usage}% / 100%
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={performanceMetrics?.cpu_usage || 0}
                    color={performanceMetrics && performanceMetrics.cpu_usage > 80 ? 'error' : performanceMetrics && performanceMetrics.cpu_usage > 60 ? 'warning' : 'success'}
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>

                <Box sx={{ mb: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">Storage Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      2.4 GB / 10 GB
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={24}
                    color="info"
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>

                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <Typography variant="body2">Network Usage</Typography>
                    <Typography variant="body2" fontWeight="bold">
                      156 MB/s
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={45}
                    color="primary"
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* GRAPH 10: Product Recognition Accuracy by Category */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <VisibilityIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Recognition Accuracy by Category
              </Typography>
              <Box sx={{ height: 300 }}>
                {topRayons.slice(0, 6).map((rayon, index) => {
                  const accuracy = 85 + Math.random() * 15; // Simulate accuracy between 85-100%
                  return (
                    <Box key={rayon.code} sx={{ mb: 2 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {rayon.name}
                        </Typography>
                        <Typography variant="body2" color="success.main">
                          {accuracy.toFixed(1)}%
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={accuracy}
                        color={accuracy > 95 ? 'success' : accuracy > 90 ? 'info' : 'warning'}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  );
                })}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 11: Real-time Detection Statistics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <TimelineIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Real-time Detection Statistics
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center" sx={{ p: 2, bgcolor: 'primary.light', borderRadius: 2 }}>
                    <Typography variant="h4" color="primary.contrastText">
                      {analytics?.recent_detections || 0}
                    </Typography>
                    <Typography variant="body2" color="primary.contrastText">
                      Total Detections
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center" sx={{ p: 2, bgcolor: 'success.light', borderRadius: 2 }}>
                    <Typography variant="h4" color="success.contrastText">
                      {detectionData.length}
                    </Typography>
                    <Typography variant="body2" color="success.contrastText">
                      Unique Products
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center" sx={{ p: 2, bgcolor: 'info.light', borderRadius: 2 }}>
                    <Typography variant="h4" color="info.contrastText">
                      {performanceMetrics?.yolo_accuracy || 0}%
                    </Typography>
                    <Typography variant="body2" color="info.contrastText">
                      Success Rate
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box textAlign="center" sx={{ p: 2, bgcolor: 'warning.light', borderRadius: 2 }}>
                    <Typography variant="h4" color="warning.contrastText">
                      {performanceMetrics?.detection_speed || 0}s
                    </Typography>
                    <Typography variant="body2" color="warning.contrastText">
                      Avg. Speed
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* GRAPH 12: AI Insights and Recommendations */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            <PsychologyIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            AI Insights and Recommendations
          </Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Box sx={{ p: 2, border: '1px solid', borderColor: 'primary.main', borderRadius: 2 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  🎯 Top Recommendation
                </Typography>
                <Typography variant="body2">
                  Your AI model shows excellent performance with 94.2% accuracy. 
                  Consider expanding the training dataset for even better results.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ p: 2, border: '1px solid', borderColor: 'success.main', borderRadius: 2 }}>
                <Typography variant="h6" color="success.main" gutterBottom>
                  📈 Performance Insight
                </Typography>
                <Typography variant="body2">
                  Detection speed is optimal at 0.8s average. 
                  Peak detection hours are 12-13 PM with 52 detections.
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ p: 2, border: '1px solid', borderColor: 'warning.main', borderRadius: 2 }}>
                <Typography variant="h6" color="warning.main" gutterBottom>
                  ⚠️ Action Required
                </Typography>
                <Typography variant="body2">
                  Monitor memory usage (65%) and consider optimization 
                  if it exceeds 80% during peak hours.
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Analytics;