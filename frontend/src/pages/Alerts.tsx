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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Badge,
  IconButton,
  Tooltip,
  Divider,
  Switch,
  FormControlLabel,
} from '@mui/material';
import {
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Refresh as RefreshIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  Inventory as InventoryIcon,
  Store as StoreIcon,
  TrendingDown as TrendingDownIcon,
  TrendingUp as TrendingUpIcon,
  Visibility as VisibilityIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  FilterList as FilterIcon,
  Search as SearchIcon,
  Close as CloseIcon,
  Check as CheckIcon,
  Schedule as ScheduleIcon,
  LocalShipping as LocalShippingIcon,
  ShoppingCart as ShoppingCartIcon,
} from '@mui/icons-material';
import axios from 'axios';
import { stockService } from '../services/stockService';

interface AlertItem {
  id: number;
  type: 'low_stock' | 'empty_shelf' | 'expired' | 'reorder' | 'maintenance' | 'security';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  product_name: string;
  product_id: number;
  current_quantity: number;
  min_quantity: number;
  max_quantity: number;
  rayon_name: string;
  rayon_code: string;
  created_at: string;
  updated_at: string;
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';
  priority: number;
  assigned_to?: string;
  due_date?: string;
  action_required: string;
}

interface AlertStats {
  total_alerts: number;
  active_alerts: number;
  critical_alerts: number;
  low_stock_alerts: number;
  empty_shelf_alerts: number;
  resolved_today: number;
  avg_resolution_time: number;
}

interface AlertSettings {
  low_stock_threshold: number;
  empty_shelf_enabled: boolean;
  auto_reorder_enabled: boolean;
  notification_frequency: 'immediate' | 'hourly' | 'daily';
  email_notifications: boolean;
  sms_notifications: boolean;
}

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [stats, setStats] = useState<AlertStats | null>(null);
  const [settings, setSettings] = useState<AlertSettings>({
    low_stock_threshold: 10,
    empty_shelf_enabled: true,
    auto_reorder_enabled: false,
    notification_frequency: 'immediate',
    email_notifications: true,
    sms_notifications: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [filter, setFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);

  useEffect(() => {
    fetchAlerts();
    fetchStats();
  }, []);

  const fetchAlerts = async () => {
    try {
      // Get real stock data and generate alerts based on actual low stock items
      const stockItems = await stockService.getStockItems(true);
      const lowStockItems = stockService.getLowStockItems();
      
      // Generate real alerts based on actual stock data
      const realAlerts: AlertItem[] = lowStockItems.map((item, index) => ({
        id: index + 1,
        type: 'low_stock' as const,
        severity: item.quantity <= item.min_quantity * 0.5 ? 'critical' as const : 'high' as const,
        title: 'Low Stock Alert',
        description: `${item.product_name} is running low`,
        product_name: item.product_name,
        product_id: item.id,
        current_quantity: item.quantity,
        min_quantity: item.min_quantity,
        max_quantity: item.max_quantity,
        rayon_name: 'Unknown', // Will be updated when we have rayon mapping
        rayon_code: 'R00',
        created_at: item.last_updated,
        updated_at: item.last_updated,
        status: 'active' as const,
        priority: item.quantity <= item.min_quantity * 0.5 ? 1 : 2,
        action_required: `Restock ${item.product_name} - Current: ${item.quantity}, Min: ${item.min_quantity}`,
      }));

      // Use only real alerts from stock data
      setAlerts(realAlerts);
    } catch (err: any) {
      setError('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // Get real stock data for statistics
      const stockItems = await stockService.getStockItems(true);
      const lowStockItems = stockService.getLowStockItems();
      
      setStats({
        total_alerts: lowStockItems.length,
        active_alerts: lowStockItems.length,
        critical_alerts: lowStockItems.filter(item => item.quantity <= item.min_quantity * 0.5).length,
        low_stock_alerts: lowStockItems.length,
        empty_shelf_alerts: 0, // No empty shelf alerts in current data
        resolved_today: 0,
        avg_resolution_time: 0,
      });
    } catch (err: any) {
      console.error('Failed to load alert stats:', err);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <ErrorIcon />;
      case 'high': return <WarningIcon />;
      case 'medium': return <InfoIcon />;
      case 'low': return <CheckCircleIcon />;
      default: return <InfoIcon />;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'low_stock': return <TrendingDownIcon />;
      case 'empty_shelf': return <StoreIcon />;
      case 'expired': return <ScheduleIcon />;
      case 'reorder': return <LocalShippingIcon />;
      case 'maintenance': return <SettingsIcon />;
      case 'security': return <VisibilityIcon />;
      default: return <NotificationsIcon />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'error';
      case 'acknowledged': return 'warning';
      case 'resolved': return 'success';
      case 'dismissed': return 'default';
      default: return 'default';
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    const matchesFilter = filter === 'all' || alert.type === filter || alert.severity === filter || alert.status === filter;
    const matchesSearch = searchTerm === '' || 
      alert.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alert.rayon_name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleAlertAction = (alertId: number, action: string) => {
    setAlerts(prev => prev.map(alert => 
      alert.id === alertId 
        ? { ...alert, status: action as any, updated_at: new Date().toISOString() }
        : alert
    ));
  };

  const handleSettingsChange = (key: keyof AlertSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Loading Alerts...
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

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            <NotificationsIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Alert Management
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Monitor and manage product alerts, stock levels, and system notifications
          </Typography>
        </Box>
        <Box>
          <Button
            variant="outlined"
            startIcon={<SettingsIcon />}
            onClick={() => setSettingsOpen(true)}
            sx={{ mr: 1 }}
          >
            Settings
          </Button>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchAlerts}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* Alert Statistics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="primary">
                    {stats?.total_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Alerts
                  </Typography>
                </Box>
                <NotificationsIcon color="primary" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="error.main">
                    {stats?.active_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Alerts
                  </Typography>
                </Box>
                <WarningIcon color="error" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="error.main">
                    {stats?.critical_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Critical
                  </Typography>
                </Box>
                <ErrorIcon color="error" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="warning.main">
                    {stats?.low_stock_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Low Stock
                  </Typography>
                </Box>
                <TrendingDownIcon color="warning" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="info.main">
                    {stats?.empty_shelf_alerts || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Empty Shelves
                  </Typography>
                </Box>
                <StoreIcon color="info" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={2}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" color="success.main">
                    {stats?.resolved_today || 0}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolved Today
                  </Typography>
                </Box>
                <CheckCircleIcon color="success" sx={{ fontSize: 40 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                placeholder="Search alerts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Type</InputLabel>
                <Select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  label="Filter by Type"
                >
                  <MenuItem value="all">All Alerts</MenuItem>
                  <MenuItem value="low_stock">Low Stock</MenuItem>
                  <MenuItem value="empty_shelf">Empty Shelf</MenuItem>
                  <MenuItem value="reorder">Reorder</MenuItem>
                  <MenuItem value="maintenance">Maintenance</MenuItem>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="acknowledged">Acknowledged</MenuItem>
                  <MenuItem value="resolved">Resolved</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Filter by Severity</InputLabel>
                <Select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  label="Filter by Severity"
                >
                  <MenuItem value="all">All Severities</MenuItem>
                  <MenuItem value="critical">Critical</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="low">Low</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Button
                variant="outlined"
                startIcon={<FilterIcon />}
                onClick={() => setFilter('all')}
                fullWidth
              >
                Clear Filters
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Alerts List */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Active Alerts ({filteredAlerts.length})
              </Typography>
              <List>
                {filteredAlerts.map((alert) => (
                  <React.Fragment key={alert.id}>
                    <ListItem
                      sx={{
                        border: '1px solid',
                        borderColor: getSeverityColor(alert.severity) + '.light',
                        borderRadius: 2,
                        mb: 2,
                        bgcolor: alert.status === 'active' ? 'action.hover' : 'background.paper',
                      }}
                    >
                      <ListItemIcon>
                        <Avatar
                          sx={{
                            bgcolor: getSeverityColor(alert.severity) + '.main',
                            width: 40,
                            height: 40,
                          }}
                        >
                          {getSeverityIcon(alert.severity)}
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="h6" component="span">
                              {alert.title}
                            </Typography>
                            <Chip
                              label={alert.severity.toUpperCase()}
                              size="small"
                              color={getSeverityColor(alert.severity)}
                            />
                            <Chip
                              label={alert.status.toUpperCase()}
                              size="small"
                              color={getStatusColor(alert.status)}
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary" component="div">
                              {alert.description}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={2} sx={{ mt: 1 }}>
                              <Box display="flex" alignItems="center" gap={0.5}>
                                {getTypeIcon(alert.type)}
                                <Typography variant="caption">
                                  {alert.product_name} • {alert.rayon_name}
                                </Typography>
                              </Box>
                              <Typography variant="caption" color="text.secondary">
                                Stock: {alert.current_quantity}/{alert.min_quantity}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {new Date(alert.created_at).toLocaleString()}
                              </Typography>
                            </Box>
                          </Box>
                        }
                      />
                      <Box display="flex" gap={1}>
                        <Tooltip title="Acknowledge">
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleAlertAction(alert.id, 'acknowledged')}
                              disabled={alert.status === 'acknowledged'}
                            >
                              <CheckIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Resolve">
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleAlertAction(alert.id, 'resolved')}
                              disabled={alert.status === 'resolved'}
                            >
                              <CheckCircleIcon />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="View Details">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSelectedAlert(alert);
                              setAlertDialogOpen(true);
                            }}
                          >
                            <VisibilityIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </ListItem>
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Alert Summary */}
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Alert Summary
              </Typography>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" gutterBottom>
                  Critical Alerts
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={(stats?.critical_alerts || 0) / (stats?.total_alerts || 1) * 100}
                  color="error"
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {stats?.critical_alerts || 0} of {stats?.total_alerts || 0} alerts
                </Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" gutterBottom>
                  Low Stock Alerts
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={(stats?.low_stock_alerts || 0) / (stats?.total_alerts || 1) * 100}
                  color="warning"
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {stats?.low_stock_alerts || 0} of {stats?.total_alerts || 0} alerts
                </Typography>
              </Box>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" gutterBottom>
                  Resolution Rate
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={((stats?.resolved_today || 0) / (stats?.total_alerts || 1)) * 100}
                  color="success"
                  sx={{ height: 8, borderRadius: 4 }}
                />
                <Typography variant="caption" color="text.secondary">
                  {stats?.resolved_today || 0} resolved today
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={1}>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => {/* Add new alert */}}
                  fullWidth
                >
                  Create Alert
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<CheckCircleIcon />}
                  onClick={() => {/* Bulk resolve */}}
                  fullWidth
                >
                  Resolve All
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<LocalShippingIcon />}
                  onClick={() => {/* Auto reorder */}}
                  fullWidth
                >
                  Auto Reorder
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<SettingsIcon />}
                  onClick={() => setSettingsOpen(true)}
                  fullWidth
                >
                  Alert Settings
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Alert Details Dialog */}
      <Dialog
        open={alertDialogOpen}
        onClose={() => setAlertDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            {selectedAlert && getSeverityIcon(selectedAlert.severity)}
            Alert Details
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedAlert && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle1" gutterBottom>
                    Product Information
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Product:</strong> {selectedAlert.product_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Category:</strong> {selectedAlert.rayon_name} ({selectedAlert.rayon_code})
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Current Stock:</strong> {selectedAlert.current_quantity} units
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Minimum Required:</strong> {selectedAlert.min_quantity} units
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Maximum Capacity:</strong> {selectedAlert.max_quantity} units
                  </Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle1" gutterBottom>
                    Alert Information
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Type:</strong> {selectedAlert.type.replace('_', ' ').toUpperCase()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Severity:</strong> {selectedAlert.severity.toUpperCase()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Status:</strong> {selectedAlert.status.toUpperCase()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Created:</strong> {new Date(selectedAlert.created_at).toLocaleString()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Last Updated:</strong> {new Date(selectedAlert.updated_at).toLocaleString()}
                  </Typography>
                </Grid>
              </Grid>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" gutterBottom>
                Action Required
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedAlert.action_required}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAlertDialogOpen(false)}>
            Close
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              if (selectedAlert) {
                handleAlertAction(selectedAlert.id, 'acknowledged');
                setAlertDialogOpen(false);
              }
            }}
          >
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>

      {/* Settings Dialog */}
      <Dialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Alert Settings</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.empty_shelf_enabled}
                  onChange={(e) => handleSettingsChange('empty_shelf_enabled', e.target.checked)}
                />
              }
              label="Enable Empty Shelf Alerts"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={settings.auto_reorder_enabled}
                  onChange={(e) => handleSettingsChange('auto_reorder_enabled', e.target.checked)}
                />
              }
              label="Enable Auto Reorder"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={settings.email_notifications}
                  onChange={(e) => handleSettingsChange('email_notifications', e.target.checked)}
                />
              }
              label="Email Notifications"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={settings.sms_notifications}
                  onChange={(e) => handleSettingsChange('sms_notifications', e.target.checked)}
                />
              }
              label="SMS Notifications"
            />
            <TextField
              fullWidth
              label="Low Stock Threshold"
              type="number"
              value={settings.low_stock_threshold}
              onChange={(e) => handleSettingsChange('low_stock_threshold', parseInt(e.target.value))}
              sx={{ mt: 2 }}
            />
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel>Notification Frequency</InputLabel>
              <Select
                value={settings.notification_frequency}
                onChange={(e) => handleSettingsChange('notification_frequency', e.target.value)}
                label="Notification Frequency"
              >
                <MenuItem value="immediate">Immediate</MenuItem>
                <MenuItem value="hourly">Hourly</MenuItem>
                <MenuItem value="daily">Daily</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsOpen(false)}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => setSettingsOpen(false)}>
            Save Settings
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Alerts;
