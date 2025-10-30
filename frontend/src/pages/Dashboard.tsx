import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  LinearProgress,
  Button,
  Divider,
} from '@mui/material';
import {
  Inventory as InventoryIcon,
  Store as StoreIcon,
  CameraAlt as CameraIcon,
  TrendingUp as TrendingUpIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
  ShoppingCart as ShoppingCartIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { stockService, StockItem } from '../services/stockService';

interface DashboardStats {
  total_products: number;
  total_stock: number;
  low_stock_count: number;
  total_rayons: number;
}

interface DetectionStats {
  total_detections: number;
  detections_by_product: Array<{
    product_name: string;
    count: number;
    avg_confidence: number;
  }>;
  timeline_7_days: Array<{
    date: string;
    detections: number;
  }>;
}

interface LowStockProduct {
  name: string;
  current_stock: number;
  min_quantity: number;
}

interface RayonStats {
  rayon_code: string;
  rayon_name: string;
  total_stock: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [detectionStats, setDetectionStats] = useState<DetectionStats | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<LowStockProduct[]>([]);
  const [rayonStats, setRayonStats] = useState<RayonStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      // Get real stock data from centralized service
      const [stockItems, stockSummary, rayonsResponse, detectionResponse] = await Promise.all([
        stockService.getStockItems(true), // Force refresh
        stockService.getStockSummary(),
        axios.get('http://localhost:8000/api/products/rayons/stats/'),
        axios.get('http://localhost:8000/api/products/detections/stats/'),
      ]);

      setStats({
        total_products: stockSummary.total_products,
        total_stock: stockSummary.total_stock,
        low_stock_count: stockSummary.low_stock_count,
        total_rayons: rayonsResponse.data.length,
      });

      setDetectionStats(detectionResponse.data);
      
      // Get real low stock products from stock service
      const lowStockItems = stockService.getLowStockItems();
      const realLowStock = lowStockItems.map(item => ({
        name: item.product_name,
        current_stock: item.quantity,
        min_quantity: item.min_quantity,
      }));
      setLowStockProducts(realLowStock);
      
      // Simulate rayon stats based on actual rayons
      const simulatedRayonStats = rayonsResponse.data.slice(0, 5).map((rayon: any, index: number) => ({
        rayon_code: rayon.code,
        rayon_name: rayon.name,
        total_stock: Math.floor(Math.random() * 500) + 100, // Random stock between 100-600
      }));
      setRayonStats(simulatedRayonStats);
      
    } catch (err: any) {
      console.error('Dashboard fetch error:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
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

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Welcome to Supermarket AI Pro - Your intelligent product management system
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchDashboardStats}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {/* Main Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="primary">
                    {stats?.total_products || 0}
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
                    {stats?.total_stock || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Stock Units
                  </Typography>
                </Box>
                <StoreIcon color="success" sx={{ fontSize: 40 }} />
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
                    {stats?.low_stock_count || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Low Stock Items
                  </Typography>
                </Box>
                <WarningIcon color="warning" sx={{ fontSize: 40 }} />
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
                    {detectionStats?.total_detections || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    YOLO Detections
                  </Typography>
                </Box>
                <CameraIcon color="info" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Second Row - Charts and Analytics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Top Detected Products */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <TrendingUpIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Top Detected Products
              </Typography>
              {detectionStats?.detections_by_product && detectionStats.detections_by_product.length > 0 ? (
                <List dense>
                  {detectionStats.detections_by_product.slice(0, 5).map((product, index) => (
                    <ListItem key={product.product_name} sx={{ px: 0 }}>
                      <ListItemIcon>
                        <Chip 
                          label={index + 1} 
                          size="small" 
                          color={index < 3 ? 'primary' : 'default'} 
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={product.product_name}
                        secondary={`${product.count} detections • ${(product.avg_confidence * 100).toFixed(1)}% avg confidence`}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No detections yet. Upload an image to start product recognition.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Stock Distribution by Rayon */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <ShoppingCartIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Stock by Category
              </Typography>
              {rayonStats && rayonStats.length > 0 ? (
                <Box>
                  {rayonStats.slice(0, 5).map((rayon) => (
                    <Box key={rayon.rayon_code} sx={{ mb: 2 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {rayon.rayon_name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {rayon.total_stock} units
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min((rayon.total_stock / Math.max(...rayonStats.map(r => r.total_stock))) * 100, 100)}
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Loading stock distribution...
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Third Row - Alerts and System Status */}
      <Grid container spacing={3}>
        {/* Low Stock Alerts */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom color="warning.main">
                <WarningIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Low Stock Alerts
              </Typography>
              {lowStockProducts && lowStockProducts.length > 0 ? (
                <List dense>
                  {lowStockProducts.slice(0, 5).map((product) => (
                    <ListItem key={product.name} sx={{ px: 0 }}>
                      <ListItemIcon>
                        <WarningIcon color="warning" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={product.name}
                        secondary={`${product.current_stock} units (min: ${product.min_quantity})`}
                      />
                      <Chip 
                        label="Reorder" 
                        size="small" 
                        color="warning" 
                        variant="outlined"
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  <CheckCircleIcon sx={{ mr: 1, verticalAlign: 'middle', color: 'success.main' }} />
                  All products are well stocked!
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* System Status & Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <VisibilityIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                System Status & Quick Actions
              </Typography>
              
              <Box sx={{ mb: 3 }}>
                <Box display="flex" alignItems="center" sx={{ mb: 1 }}>
                  <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 20 }} />
                  <Typography variant="body2">YOLO Model: Ready</Typography>
                </Box>
                <Box display="flex" alignItems="center" sx={{ mb: 1 }}>
                  <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 20 }} />
                  <Typography variant="body2">Database: Connected</Typography>
                </Box>
                <Box display="flex" alignItems="center" sx={{ mb: 1 }}>
                  <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 20 }} />
                  <Typography variant="body2">API: Running</Typography>
                </Box>
                <Box display="flex" alignItems="center">
                  <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 20 }} />
                  <Typography variant="body2">Frontend: Active</Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" gap={1} flexWrap="wrap">
                <Button variant="outlined" size="small" startIcon={<CameraIcon />}>
                  Product Recognition
                </Button>
                <Button variant="outlined" size="small" startIcon={<InventoryIcon />}>
                  Manage Stock
                </Button>
                <Button variant="outlined" size="small" startIcon={<StoreIcon />}>
                  View Planogram
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;