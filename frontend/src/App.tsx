import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ProductRecognition from './pages/ProductRecognition';
import ProductCatalog from './pages/ProductCatalog';
import PlanogramManagement from './pages/PlanogramManagement';
import StockManagement from './pages/StockManagement';
import Analytics from './pages/Analytics';
import Alerts from './pages/Alerts';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/products/recognition" element={<ProductRecognition />} />
        <Route path="/products/catalog" element={<ProductCatalog />} />
        <Route path="/planogram/management" element={<PlanogramManagement />} />
        <Route path="/stock/management" element={<StockManagement />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/alerts" element={<Alerts />} />
      </Routes>
    </Layout>
  );
}

export default App;