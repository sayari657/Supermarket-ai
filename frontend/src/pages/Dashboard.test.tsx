import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import Dashboard from './Dashboard';

// Mock the services
jest.mock('../../services/stockService', () => ({
  stockService: {
    getStockItems: jest.fn().mockResolvedValue([
      {
        id: 1,
        product_name: 'Test Product',
        quantity: 100,
        min_quantity: 10,
        max_quantity: 200,
        last_updated: '2024-01-01T00:00:00Z'
      }
    ]),
    getStockSummary: jest.fn().mockResolvedValue({
      total_products: 1,
      total_stock: 100,
      low_stock_count: 0
    }),
    getLowStockItems: jest.fn().mockReturnValue([])
  }
}));

describe('Dashboard Component', () => {
  test('renders dashboard title', () => {
    render(<Dashboard />);
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
  });

  test('displays stock summary cards', async () => {
    render(<Dashboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/Total Products/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Stock/i)).toBeInTheDocument();
      expect(screen.getByText(/Low Stock Items/i)).toBeInTheDocument();
    });
  });

  test('shows loading state initially', () => {
    render(<Dashboard />);
    expect(screen.getByText(/Loading.../i)).toBeInTheDocument();
  });
});
