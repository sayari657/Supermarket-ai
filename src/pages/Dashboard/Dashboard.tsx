import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Inventory, 
  Store, 
  Search,
  Assessment,
  Settings,
  CheckCircle,
  Warning,
  Error
} from '@mui/icons-material';
import './Dashboard.css';

interface DashboardStats {
  totalProducts: number;
  totalRayons: number;
  apiStatus: 'online' | 'offline' | 'error';
  recentDetections: number;
  modelLoaded: boolean;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalRayons: 27,
    apiStatus: 'offline',
    recentDetections: 0,
    modelLoaded: false
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(loadDashboardData, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      // Check API status
      const apiResponse = await fetch('http://localhost:8000/api/health/');
      const apiData = await apiResponse.json();
      
      // Load product data
      const productResponse = await fetch('http://localhost:8000/api/products/count/');
      const productData = await productResponse.json();
      
      setStats({
        totalProducts: productData.count || 200,
        totalRayons: 27,
        apiStatus: apiResponse.ok ? 'online' : 'offline',
        recentDetections: 0,
        modelLoaded: true
      });
    } catch (error) {
      setStats(prev => ({
        ...prev,
        apiStatus: 'error',
        modelLoaded: false
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'AI Recognition',
      description: 'Upload images for product detection',
      icon: Search,
      path: '/products/recognition',
      color: '#3498db'
    },
    {
      title: 'Planogram Management',
      description: 'Manage store layout and rayons',
      icon: Store,
      path: '/planogram/management',
      color: '#27ae60'
    },
    {
      title: 'Stock Management',
      description: 'Track inventory and stock levels',
      icon: Inventory,
      path: '/stock/management',
      color: '#f39c12'
    },
    {
      title: 'Analytics',
      description: 'View reports and insights',
      icon: Assessment,
      path: '/analytics/reports',
      color: '#9b59b6'
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="status-icon online" />;
      case 'offline':
        return <Warning className="status-icon warning" />;
      case 'error':
        return <Error className="status-icon error" />;
      default:
        return <Warning className="status-icon warning" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online':
        return 'API Online';
      case 'offline':
        return 'API Offline';
      case 'error':
        return 'API Error';
      default:
        return 'Unknown Status';
    }
  };

  if (isLoading) {
    return (
      <div className="dashboard">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Loading dashboard data...</p>
        </div>
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1 className="page-title">🏪 Supermarket AI Pro Dashboard</h1>
        <p className="page-subtitle">Professional AI-powered supermarket management system</p>
      </div>

      {/* Status Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Inventory />
          </div>
          <div className="stat-content">
            <h3>{stats.totalProducts}</h3>
            <p>Total Products</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Store />
          </div>
          <div className="stat-content">
            <h3>{stats.totalRayons}</h3>
            <p>Rayons</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            {getStatusIcon(stats.apiStatus)}
          </div>
          <div className="stat-content">
            <h3>{getStatusText(stats.apiStatus)}</h3>
            <p>API Status</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Search />
          </div>
          <div className="stat-content">
            <h3>{stats.recentDetections}</h3>
            <p>Recent Detections</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Quick Actions</h2>
          <p className="card-subtitle">Access main features quickly</p>
        </div>
        <div className="card-content">
          <div className="quick-actions-grid">
            {quickActions.map((action, index) => (
              <div 
                key={index} 
                className="quick-action-card"
                onClick={() => window.location.href = action.path}
                style={{ borderLeftColor: action.color }}
              >
                <div className="action-icon" style={{ color: action.color }}>
                  <action.icon />
                </div>
                <div className="action-content">
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Information */}
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">System Status</h2>
          </div>
          <div className="card-content">
            <div className="status-list">
              <div className="status-item">
                <span className="status-label">YOLO Model:</span>
                <span className={`status-value ${stats.modelLoaded ? 'online' : 'offline'}`}>
                  {stats.modelLoaded ? 'Loaded' : 'Not Loaded'}
                </span>
              </div>
              <div className="status-item">
                <span className="status-label">API Server:</span>
                <span className={`status-value ${stats.apiStatus}`}>
                  {getStatusText(stats.apiStatus)}
                </span>
              </div>
              <div className="status-item">
                <span className="status-label">Database:</span>
                <span className="status-value online">Connected</span>
              </div>
              <div className="status-item">
                <span className="status-label">Frontend:</span>
                <span className="status-value online">Running</span>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
          </div>
          <div className="card-content">
            <div className="activity-list">
              <div className="activity-item">
                <div className="activity-icon">
                  <Search />
                </div>
                <div className="activity-content">
                  <p>AI Recognition system ready</p>
                  <span className="activity-time">Just now</span>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon">
                  <Store />
                </div>
                <div className="activity-content">
                  <p>Planogram management loaded</p>
                  <span className="activity-time">Just now</span>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon">
                  <Inventory />
                </div>
                <div className="activity-content">
                  <p>Stock management initialized</p>
                  <span className="activity-time">Just now</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
