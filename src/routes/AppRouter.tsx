import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Dashboard from '../pages/Dashboard/Dashboard';
import ProductRecognition from '../pages/ProductRecognition/ProductRecognition';
import PlanogramManagement from '../pages/PlanogramManagement/PlanogramManagement';
import StockManagement from '../pages/StockManagement/StockManagement';
import Analytics from '../pages/Analytics/Analytics';
import ProductCatalog from '../pages/ProductCatalog/ProductCatalog';
import Settings from '../pages/Settings/Settings';
import NotFound from '../pages/NotFound/NotFound';

const AppRouter: React.FC = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          {/* Main Dashboard */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* Product Management */}
          <Route path="/products" element={<ProductCatalog />} />
          <Route path="/products/recognition" element={<ProductRecognition />} />
          <Route path="/products/catalog" element={<ProductCatalog />} />
          
          {/* Store Management */}
          <Route path="/planogram" element={<PlanogramManagement />} />
          <Route path="/planogram/management" element={<PlanogramManagement />} />
          <Route path="/planogram/rayons" element={<PlanogramManagement />} />
          
          {/* Inventory Management */}
          <Route path="/stock" element={<StockManagement />} />
          <Route path="/stock/management" element={<StockManagement />} />
          <Route path="/stock/inventory" element={<StockManagement />} />
          
          {/* Analytics & Reports */}
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/analytics/reports" element={<Analytics />} />
          <Route path="/analytics/insights" element={<Analytics />} />
          
          {/* Settings */}
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/general" element={<Settings />} />
          <Route path="/settings/yolo" element={<Settings />} />
          
          {/* 404 Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default AppRouter;
