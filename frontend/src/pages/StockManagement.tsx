import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  LinearProgress,
  ToggleButton,
  ToggleButtonGroup,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Warning as WarningIcon,
  Inventory as InventoryIcon,
  SortByAlpha as SortAlphabeticalIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Sort as SortIcon,
  Search as SearchIcon,
} from '@mui/icons-material';
import axios from 'axios';

interface StockItem {
  id: number;
  product_name: string;
  quantity: number;
  min_quantity: number;
  max_quantity: number;
  last_updated: string;
}

interface StockSummary {
  total_products: number;
  total_stock: number;
  low_stock_count: number;
}

const StockManagement: React.FC = () => {
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [summary, setSummary] = useState<StockSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'min_quantity' | 'max_quantity'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stockResponse, summaryResponse] = await Promise.all([
        axios.get('http://localhost:8000/api/products/stocks/'),
        axios.get('http://localhost:8000/api/products/stocks/summary/'),
      ]);
      
      setStockItems(stockResponse.data);
      setSummary(summaryResponse.data);
    } catch (err: any) {
      setError('Failed to load stock data');
    } finally {
      setLoading(false);
    }
  };

  const handleEditStock = (item: StockItem) => {
    setEditingItem(item);
    setOpenDialog(true);
  };

  const handleSaveStock = async (stockData: Partial<StockItem>) => {
    try {
      if (editingItem) {
        await axios.put(`http://localhost:8000/api/products/stocks/${editingItem.id}/`, stockData);
      }
      fetchData();
      setOpenDialog(false);
    } catch (err: any) {
      setError('Failed to update stock');
      console.error('Stock update error:', err);
    }
  };

  const getStockStatus = (quantity: number, minQuantity: number) => {
    if (quantity <= minQuantity) return 'low';
    if (quantity <= minQuantity * 1.5) return 'medium';
    return 'good';
  };

  const getStockColor = (status: string) => {
    switch (status) {
      case 'low': return 'error';
      case 'medium': return 'warning';
      default: return 'success';
    }
  };

  const filteredAndSortedItems = stockItems
    .filter(item => 
      item.product_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') {
        const nameA = a.product_name.toLowerCase();
        const nameB = b.product_name.toLowerCase();
        return sortOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      } else if (sortBy === 'quantity') {
        return sortOrder === 'asc' ? a.quantity - b.quantity : b.quantity - a.quantity;
      } else if (sortBy === 'min_quantity') {
        return sortOrder === 'asc' ? a.min_quantity - b.min_quantity : b.min_quantity - a.min_quantity;
      } else if (sortBy === 'max_quantity') {
        return sortOrder === 'asc' ? a.max_quantity - b.max_quantity : b.max_quantity - a.max_quantity;
      }
      return 0;
    });

  const handleSortChange = (event: React.MouseEvent<HTMLElement>, newSortBy: 'name' | 'quantity' | 'min_quantity' | 'max_quantity' | null) => {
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
        <LinearProgress sx={{ width: '50%' }} />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Stock Management
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Monitor and manage inventory levels across all products
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      {summary && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={4}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center">
                  <InventoryIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" color="primary">
                      {summary.total_products}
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
                  <Typography variant="h4" color="success.main">
                    {summary.total_stock}
                  </Typography>
                  <Box sx={{ ml: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Total Stock Units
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
                  <WarningIcon color="warning" sx={{ fontSize: 40, mr: 2 }} />
                  <Box>
                    <Typography variant="h4" color="warning.main">
                      {summary.low_stock_count}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Low Stock Items
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters and Sort Controls */}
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
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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
                    Name
                  </ToggleButton>
                  <ToggleButton value="quantity">
                    <SortIcon sx={{ mr: 1 }} />
                    Quantity
                  </ToggleButton>
                  <ToggleButton value="min_quantity">
                    <SortIcon sx={{ mr: 1 }} />
                    Min Level
                  </ToggleButton>
                  <ToggleButton value="max_quantity">
                    <SortIcon sx={{ mr: 1 }} />
                    Max Level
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
                  label={`${filteredAndSortedItems.length} items`}
                  color="primary"
                  variant="outlined"
                  size="small"
                />
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Stock Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Inventory Overview
          </Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell align="right">Current Stock</TableCell>
                  <TableCell align="right">Min Level</TableCell>
                  <TableCell align="right">Max Level</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell align="right">Last Updated</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAndSortedItems.map((item) => {
                  const status = getStockStatus(item.quantity, item.min_quantity);
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Typography variant="subtitle2">
                          {item.product_name}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight="bold">
                          {item.quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">
                          {item.min_quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">
                          {item.max_quantity}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={status.toUpperCase()}
                          color={getStockColor(status) as any}
                          size="small"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="text.secondary">
                          {new Date(item.last_updated).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => handleEditStock(item)}
                        >
                          <EditIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Low Stock Alert */}
      {summary && summary.low_stock_count > 0 && (
        <Alert severity="warning" sx={{ mt: 3 }}>
          <Typography variant="h6">
            Low Stock Alert
          </Typography>
          <Typography>
            {summary.low_stock_count} products are below minimum stock levels and need restocking.
          </Typography>
        </Alert>
      )}

      {/* Edit Stock Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Update Stock Levels
        </DialogTitle>
        <DialogContent>
          {editingItem && (
            <StockForm
              item={editingItem}
              onSave={handleSaveStock}
              onCancel={() => setOpenDialog(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

// Stock Form Component
interface StockFormProps {
  item: StockItem;
  onSave: (data: Partial<StockItem>) => void;
  onCancel: () => void;
}

const StockForm: React.FC<StockFormProps> = ({ item, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    quantity: item.quantity,
    min_quantity: item.min_quantity,
    max_quantity: item.max_quantity,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Box sx={{ pt: 2 }}>
        <Typography variant="h6" gutterBottom>
          {item.product_name}
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Current Quantity"
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
              required
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Minimum Quantity"
              type="number"
              value={formData.min_quantity}
              onChange={(e) => setFormData({ ...formData, min_quantity: parseInt(e.target.value) || 0 })}
              required
              inputProps={{ min: 0 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Maximum Quantity"
              type="number"
              value={formData.max_quantity}
              onChange={(e) => setFormData({ ...formData, max_quantity: parseInt(e.target.value) || 0 })}
              required
              inputProps={{ min: 0 }}
            />
          </Grid>
        </Grid>
      </Box>
      
      <DialogActions sx={{ mt: 3 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="contained">
          Update Stock
        </Button>
      </DialogActions>
    </form>
  );
};

export default StockManagement;