import axios from 'axios';

export interface StockItem {
  id: number;
  product_name: string;
  quantity: number;
  min_quantity: number;
  max_quantity: number;
  last_updated: string;
}

export interface StockSummary {
  total_products: number;
  total_stock: number;
  low_stock_count: number;
}

class StockService {
  private stockCache: StockItem[] = [];
  private lastFetch: number = 0;
  private readonly CACHE_DURATION = 30000; // 30 seconds

  async getStockItems(forceRefresh: boolean = false): Promise<StockItem[]> {
    const now = Date.now();
    
    if (!forceRefresh && this.stockCache.length > 0 && (now - this.lastFetch) < this.CACHE_DURATION) {
      return this.stockCache;
    }

    try {
      const response = await axios.get('http://localhost:8000/api/products/stocks/');
      this.stockCache = response.data;
      this.lastFetch = now;
      return this.stockCache;
    } catch (error) {
      console.error('Error fetching stock items:', error);
      return this.stockCache; // Return cached data if available
    }
  }

  async getStockSummary(): Promise<StockSummary> {
    try {
      const response = await axios.get('http://localhost:8000/api/products/stocks/summary/');
      return response.data;
    } catch (error) {
      console.error('Error fetching stock summary:', error);
      // Calculate from cached data
      const items = await this.getStockItems();
      const totalStock = items.reduce((sum, item) => sum + item.quantity, 0);
      const lowStockCount = items.filter(item => item.quantity <= item.min_quantity).length;
      
      return {
        total_products: items.length,
        total_stock: totalStock,
        low_stock_count: lowStockCount
      };
    }
  }

  async updateStockQuantity(id: number, quantity: number): Promise<void> {
    try {
      await axios.put(`http://localhost:8000/api/products/stocks/${id}/`, {
        quantity: quantity
      });
      
      // Update cache
      const itemIndex = this.stockCache.findIndex(item => item.id === id);
      if (itemIndex !== -1) {
        this.stockCache[itemIndex].quantity = quantity;
        this.stockCache[itemIndex].last_updated = new Date().toISOString();
      }
    } catch (error) {
      console.error('Error updating stock quantity:', error);
      throw error;
    }
  }

  getStockByProductName(productName: string): StockItem | undefined {
    return this.stockCache.find(item => 
      item.product_name.toLowerCase() === productName.toLowerCase()
    );
  }

  getLowStockItems(): StockItem[] {
    return this.stockCache.filter(item => item.quantity <= item.min_quantity);
  }

  getStockQuantity(productName: string): number {
    const item = this.getStockByProductName(productName);
    return item ? item.quantity : 0;
  }

  isLowStock(productName: string): boolean {
    const item = this.getStockByProductName(productName);
    return item ? item.quantity <= item.min_quantity : false;
  }

  clearCache(): void {
    this.stockCache = [];
    this.lastFetch = 0;
  }
}

export const stockService = new StockService();
