import React, { useEffect } from 'react';
import Navigation from '../Navigation/Navigation';
import './Layout.css';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  useEffect(() => {
    // Check API status on mount
    checkAPIStatus();
    
    // Check API status every 30 seconds
    const interval = setInterval(checkAPIStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const checkAPIStatus = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/health/');
      if (response.ok) {
        updateAPIStatus(true);
      } else {
        updateAPIStatus(false);
      }
    } catch (error) {
      updateAPIStatus(false);
    }
  };

  const updateAPIStatus = (isOnline: boolean) => {
    const indicator = document.getElementById('apiStatusIndicator');
    const text = document.getElementById('apiStatusText');
    
    if (indicator && text) {
      if (isOnline) {
        indicator.className = 'status-indicator online';
        text.textContent = 'API Online';
      } else {
        indicator.className = 'status-indicator';
        text.textContent = 'API Offline';
      }
    }
  };

  return (
    <div className="layout">
      <Navigation />
      <main className="main-content">
        <div className="content-wrapper">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
