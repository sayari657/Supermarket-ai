import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

// Mock the services
jest.mock('./services/stockService', () => ({
  stockService: {
    getStockItems: jest.fn().mockResolvedValue([]),
    getStockSummary: jest.fn().mockResolvedValue({
      total_products: 0,
      total_stock: 0,
      low_stock_count: 0
    }),
    getStockByProductName: jest.fn().mockReturnValue(undefined),
    getLowStockItems: jest.fn().mockReturnValue([]),
    getStockQuantity: jest.fn().mockReturnValue(0),
    isLowStock: jest.fn().mockReturnValue(false),
    clearCache: jest.fn()
  }
}));

describe('App Component', () => {
  test('renders without crashing', () => {
    render(<App />);
    expect(screen.getByText(/Supermarket AI Pro/i)).toBeInTheDocument();
  });

  test('renders navigation menu', () => {
    render(<App />);
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Products/i)).toBeInTheDocument();
    expect(screen.getByText(/Stock Management/i)).toBeInTheDocument();
  });
});
