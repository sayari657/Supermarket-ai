import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  Paper,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Search as SearchIcon,
  SortByAlpha as SortAlphabeticalIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Sort as SortIcon,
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
  description: string;
  rayon: number;
  rayon_name: string;
  barcode: string;
  price: number;
  is_active: boolean;
  stock_quantity: number;
}

const ProductCatalog: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [rayons, setRayons] = useState<Rayon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRayon, setSelectedRayon] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<'name' | 'stock'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsResponse, rayonsResponse, stockItems] = await Promise.all([
        axios.get('http://localhost:8000/api/products/products/'),
        axios.get('http://localhost:8000/api/products/rayons/'),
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

      setProducts(productsWithStock);
      setRayons(rayonsResponse.data);
    } catch (err: any) {
      setError('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setOpenDialog(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setOpenDialog(true);
  };

  const handleSaveProduct = async (productData: Partial<Product>) => {
    try {
      if (editingProduct) {
        await axios.put(`/api/products/products/${editingProduct.id}/`, productData);
      } else {
        await axios.post('http://localhost:8000/api/products/products/', productData);
      }
      fetchData();
      setOpenDialog(false);
    } catch (err: any) {
      setError('Failed to save product');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await axios.delete(`/api/products/products/${id}/`);
        fetchData();
      } catch (err: any) {
        setError('Failed to delete product');
      }
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRayon = selectedRayon === '' || product.rayon === selectedRayon;
    return matchesSearch && matchesRayon;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'name') {
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();
      return sortOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
    } else if (sortBy === 'stock') {
      return sortOrder === 'asc' ? a.stock_quantity - b.stock_quantity : b.stock_quantity - a.stock_quantity;
    }
    return 0;
  });

  const handleSortChange = (event: React.MouseEvent<HTMLElement>, newSortBy: 'name' | 'stock' | null) => {
    if (newSortBy !== null) {
      if (sortBy === newSortBy) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
      } else {
        setSortBy(newSortBy);
        setSortOrder('asc');
      }
    }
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
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Product Catalog</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddProduct}
        >
          Add Product
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Search products"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1 }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedRayon}
                  onChange={(e) => setSelectedRayon(e.target.value as number | '')}
                  label="Category"
                >
                  <MenuItem value="">All Categories</MenuItem>
                  {rayons.map((rayon) => (
                    <MenuItem key={rayon.id} value={rayon.id}>
                      {rayon.code} - {rayon.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          
          {/* Sort Options */}
          <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Sort by:
            </Typography>
            <ToggleButtonGroup
              value={sortBy}
              exclusive
              onChange={handleSortChange}
              size="small"
            >
              <ToggleButton value="name">
                <SortAlphabeticalIcon sx={{ mr: 1 }} />
                Alphabetical
              </ToggleButton>
              <ToggleButton value="stock">
                <SortIcon sx={{ mr: 1 }} />
                Stock Quantity
              </ToggleButton>
            </ToggleButtonGroup>
            
            <ToggleButtonGroup
              value={sortOrder}
              exclusive
              onChange={(event, newOrder) => {
                if (newOrder !== null) {
                  setSortOrder(newOrder);
                }
              }}
              size="small"
            >
              <ToggleButton value="asc">
                <TrendingUpIcon sx={{ mr: 1 }} />
                {sortBy === 'name' ? 'A-Z' : 'Min-Max'}
              </ToggleButton>
              <ToggleButton value="desc">
                <TrendingDownIcon sx={{ mr: 1 }} />
                {sortBy === 'name' ? 'Z-A' : 'Max-Min'}
              </ToggleButton>
            </ToggleButtonGroup>
            
            <Chip
              label={`${sortedProducts.length} products`}
              color="primary"
              variant="outlined"
              size="small"
            />
          </Box>
        </CardContent>
      </Card>

      {/* Products Grid */}
      <Grid container spacing={3}>
        {sortedProducts.map((product) => (
          <Grid item xs={12} sm={6} md={4} key={product.id}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                  <Typography variant="h6" component="div">
                    {product.name}
                  </Typography>
                  <Box>
                    <IconButton
                      size="small"
                      onClick={() => handleEditProduct(product)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteProduct(product.id)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </Box>

                <Typography variant="body2" color="text.secondary" paragraph>
                  {product.description}
                </Typography>

                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Chip
                    label={product.rayon_name}
                    color="primary"
                    size="small"
                  />
                  <Typography variant="h6" color="primary">
                    ${product.price?.toFixed(2) || 'N/A'}
                  </Typography>
                </Box>

                <Typography variant="body2" color="text.secondary">
                  Stock: {product.stock_quantity} units
                </Typography>

                {product.barcode && (
                  <Typography variant="body2" color="text.secondary">
                    Barcode: {product.barcode}
                  </Typography>
                )}

                <Chip
                  label={product.is_active ? 'Active' : 'Inactive'}
                  color={product.is_active ? 'success' : 'default'}
                  size="small"
                  sx={{ mt: 1 }}
                />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredProducts.length === 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" textAlign="center" color="text.secondary">
              No products found
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Product Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {editingProduct ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <DialogContent>
          <ProductForm
            product={editingProduct}
            rayons={rayons}
            onSave={handleSaveProduct}
            onCancel={() => setOpenDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </Box>
  );
};

// Product Form Component
interface ProductFormProps {
  product: Product | null;
  rayons: Rayon[];
  onSave: (data: Partial<Product>) => void;
  onCancel: () => void;
}

const ProductForm: React.FC<ProductFormProps> = ({ product, rayons, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    rayon: product?.rayon || 1,
    barcode: product?.barcode || '',
    price: product?.price || 0,
    is_active: product?.is_active ?? true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Grid container spacing={2} sx={{ mt: 1 }}>
        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Product Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </Grid>
        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            multiline
            rows={3}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <FormControl fullWidth required>
            <InputLabel>Category</InputLabel>
            <Select
              value={formData.rayon}
              onChange={(e) => setFormData({ ...formData, rayon: parseInt(e.target.value as string) })}
              label="Category"
            >
              {rayons.map((rayon) => (
                <MenuItem key={rayon.id} value={rayon.id}>
                  {rayon.code} - {rayon.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="Barcode"
            value={formData.barcode}
            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="Price"
            type="number"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
            inputProps={{ step: 0.01, min: 0 }}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              value={formData.is_active ? 'true' : 'false'}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
              label="Status"
            >
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>
      <DialogActions sx={{ mt: 3 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained">
          {product ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </form>
  );
};

export default ProductCatalog;