import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from '@mui/material';
import {
  Add as AddIcon,
  Store as StoreIcon,
  Inventory as InventoryIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { stockService } from '../services/stockService';

interface Rayon {
  id: number;
  code: string;
  name: string;
  description?: string;
  product_count: number;
}

interface Product {
  id: number;
  name: string;
  rayon: number;
  rayon_name: string;
  stock_quantity: number;
}

const PlanogramManagement: React.FC = () => {
  const [rayons, setRayons] = useState<Rayon[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [selectedRayon, setSelectedRayon] = useState<Rayon | null>(null);
  const [layoutDialogOpen, setLayoutDialogOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [rayonsResponse, productsResponse, stockItems] = await Promise.all([
        axios.get('http://localhost:8000/api/products/rayons/'),
        axios.get('http://localhost:8000/api/products/products/'),
        stockService.getStockItems(true), // Force refresh
      ]);
      
      // Merge products with real stock data
      const productsWithStock = productsResponse.data.map((product: Product) => {
        const stockItem = stockItems.find(item => 
          item.product_name.toLowerCase() === product.name.toLowerCase()
        );
        return {
          ...product,
          stock_quantity: stockItem ? stockItem.quantity : 0,
        };
      });
      
      setRayons(rayonsResponse.data);
      setProducts(productsWithStock);
    } catch (err: any) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleManageLayout = (rayon: Rayon) => {
    setSelectedRayon(rayon);
    setLayoutDialogOpen(true);
  };

  const handleCloseLayoutDialog = () => {
    setLayoutDialogOpen(false);
    setSelectedRayon(null);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Typography>Loading...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Planogram Management
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Manage store layout and product placement across 27 categories (Rayons)
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <StoreIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="primary">
                    {rayons.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Rayons
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <InventoryIcon color="success" sx={{ fontSize: 40, mr: 2 }} />
                <Box>
                  <Typography variant="h4" color="success.main">
                    {products.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Products
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <Typography variant="h4" color="info.main">
                  {rayons.length > 0 ? (products.length / rayons.length).toFixed(1) : 0}
                </Typography>
                <Box sx={{ ml: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Avg Products/Rayon
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Rayons Grid */}
      <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
        Product Categories (Rayons)
      </Typography>
      <Grid container spacing={3}>
        {rayons.map((rayon) => {
          const rayonProducts = products.filter(p => p.rayon_name === rayon.name);
          const totalStock = rayonProducts.reduce((sum, p) => sum + p.stock_quantity, 0);
          
          return (
            <Grid item xs={12} sm={6} md={4} key={rayon.id}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                    <Box>
                      <Typography variant="h6" component="div">
                        {rayon.code} - {rayon.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {rayon.description || 'No description available'}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${rayonProducts.length} products`}
                      color="primary"
                      size="small"
                    />
                  </Box>

                  <Typography variant="body2" color="text.secondary" paragraph>
                    Total Stock: {totalStock} units
                  </Typography>

                  {rayonProducts.length > 0 && (
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>
                        Products in this category:
                      </Typography>
                      <List dense>
                        {rayonProducts.slice(0, 3).map((product) => (
                          <ListItem key={product.id} sx={{ py: 0.5 }}>
                            <ListItemText
                              primary={product.name}
                              secondary={`Stock: ${product.stock_quantity}`}
                            />
                          </ListItem>
                        ))}
                        {rayonProducts.length > 3 && (
                          <ListItem sx={{ py: 0.5 }}>
                            <ListItemText
                              primary={`... and ${rayonProducts.length - 3} more`}
                              sx={{ fontStyle: 'italic' }}
                            />
                          </ListItem>
                        )}
                      </List>
                    </Box>
                  )}

                  <Button
                    variant="outlined"
                    size="small"
                    fullWidth
                    sx={{ mt: 2 }}
                    startIcon={<AddIcon />}
                    onClick={() => handleManageLayout(rayon)}
                  >
                    Manage Layout
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Planogram Explanation */}
      <Card sx={{ mt: 4 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            What is Planogram Management?
          </Typography>
          <Typography variant="body1" paragraph>
            A planogram is a visual representation of how products should be arranged on store shelves. 
            It helps optimize:
          </Typography>
          <Box component="ul" sx={{ pl: 2 }}>
            <li><Typography variant="body2">Product visibility and accessibility</Typography></li>
            <li><Typography variant="body2">Customer shopping experience</Typography></li>
            <li><Typography variant="body2">Inventory management and restocking</Typography></li>
            <li><Typography variant="body2">Sales performance optimization</Typography></li>
          </Box>
          <Typography variant="body1" sx={{ mt: 2 }}>
            Our system manages 27 different product categories (Rayons) with detailed product placement 
            tracking and real-time inventory monitoring.
          </Typography>
        </CardContent>
      </Card>

      {/* Layout Management Dialog */}
      <Dialog
        open={layoutDialogOpen}
        onClose={handleCloseLayoutDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Manage Layout - {selectedRayon?.name}
        </DialogTitle>
        <DialogContent>
          {selectedRayon && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Rayon: {selectedRayon.name} ({selectedRayon.code})
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                {selectedRayon.description || 'No description available'}
              </Typography>
              
              <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                Products in this Rayon
              </Typography>
              
              <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                {products
                  .filter(product => product.rayon === selectedRayon.id)
                  .map((product) => (
                    <Card key={product.id} sx={{ mb: 1, p: 2 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Box>
                          <Typography variant="subtitle1">{product.name}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            Stock: {product.stock_quantity} units
                          </Typography>
                        </Box>
                        <Chip
                          label={`${product.stock_quantity} units`}
                          color={product.stock_quantity > 0 ? 'success' : 'error'}
                          size="small"
                        />
                      </Box>
                    </Card>
                  ))}
              </Box>
              
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Total products in this rayon: {products.filter(p => p.rayon === selectedRayon.id).length}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseLayoutDialog}>
            Close
          </Button>
          <Button variant="contained" onClick={handleCloseLayoutDialog}>
            Save Layout
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PlanogramManagement;