import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Dashboard, 
  Search, 
  Store, 
  Inventory, 
  Analytics, 
  Settings,
  Menu,
  Close
} from '@mui/icons-material';
import './Navigation.css';

interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon: React.ElementType;
  children?: NavigationItem[];
}

const navigationItems: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: Dashboard
  },
  {
    id: 'products',
    label: 'Products',
    path: '/products',
    icon: Search,
    children: [
      { id: 'recognition', label: 'AI Recognition', path: '/products/recognition', icon: Search },
      { id: 'catalog', label: 'Product Catalog', path: '/products/catalog', icon: Store }
    ]
  },
  {
    id: 'planogram',
    label: 'Planogram',
    path: '/planogram',
    icon: Store,
    children: [
      { id: 'management', label: 'Layout Management', path: '/planogram/management', icon: Store },
      { id: 'rayons', label: 'Rayons (27)', path: '/planogram/rayons', icon: Store }
    ]
  },
  {
    id: 'stock',
    label: 'Stock',
    path: '/stock',
    icon: Inventory,
    children: [
      { id: 'management', label: 'Stock Management', path: '/stock/management', icon: Inventory },
      { id: 'inventory', label: 'Inventory Control', path: '/stock/inventory', icon: Inventory }
    ]
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    icon: Analytics,
    children: [
      { id: 'reports', label: 'Reports', path: '/analytics/reports', icon: Analytics },
      { id: 'insights', label: 'Insights', path: '/analytics/insights', icon: Analytics }
    ]
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    children: [
      { id: 'general', label: 'General', path: '/settings/general', icon: Settings },
      { id: 'yolo', label: 'YOLO Model', path: '/settings/yolo', icon: Settings }
    ]
  }
];

const Navigation: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const location = useLocation();

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const renderNavigationItem = (item: NavigationItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const isItemActive = isActive(item.path);

    return (
      <div key={item.id} className={`nav-item nav-level-${level}`}>
        <Link
          to={item.path}
          className={`nav-link ${isItemActive ? 'active' : ''}`}
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(item.id);
            }
            setIsOpen(false);
          }}
        >
          <item.icon className="nav-icon" />
          <span className="nav-label">{item.label}</span>
          {hasChildren && (
            <span className={`nav-arrow ${isExpanded ? 'expanded' : ''}`}>
              ▼
            </span>
          )}
        </Link>
        
        {hasChildren && isExpanded && (
          <div className="nav-children">
            {item.children!.map(child => renderNavigationItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button 
        className="mobile-menu-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Toggle navigation menu"
      >
        {isOpen ? <Close /> : <Menu />}
      </button>

      {/* Navigation Sidebar */}
      <nav className={`navigation ${isOpen ? 'open' : ''}`}>
        <div className="nav-header">
          <h2>🛒 Supermarket AI Pro</h2>
          <p>Professional Edition</p>
        </div>
        
        <div className="nav-content">
          {navigationItems.map(item => renderNavigationItem(item))}
        </div>

        <div className="nav-footer">
          <div className="api-status">
            <div className="status-indicator" id="apiStatusIndicator"></div>
            <span id="apiStatusText">Checking API...</span>
          </div>
        </div>
      </nav>

      {/* Overlay for mobile */}
      {isOpen && <div className="nav-overlay" onClick={() => setIsOpen(false)} />}
    </>
  );
};

export default Navigation;
