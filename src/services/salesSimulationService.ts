/**
 * Sales Simulation Service
 * Generates realistic sales data for demo purposes
 */

import { Sale } from '../types';
import { DEMO_PRODUCTS, CATEGORIES, STORES } from '../constants';
import { generateSaleId } from '../utils';

export class SalesSimulationService {
  private readonly products = Object.values(DEMO_PRODUCTS);
  private readonly categories = Object.values(CATEGORIES);
  private readonly stores = Object.values(STORES);

  generateSale(): Sale {
    const quantity = Math.floor(Math.random() * 3) + 1;
    const price = parseFloat((Math.random() * 80 + 15).toFixed(2));
    
    return {
      id: generateSaleId(),
      timestamp: new Date().toISOString(),
      product: this.products[Math.floor(Math.random() * this.products.length)],
      category: this.categories[Math.floor(Math.random() * this.categories.length)],
      quantity,
      price,
      store: this.stores[Math.floor(Math.random() * this.stores.length)],
      total: parseFloat((quantity * price).toFixed(2))
    };
  }

  generateMultipleSales(count: number): Sale[] {
    return Array.from({ length: count }, () => this.generateSale());
  }

  generateSaleForStore(storeName: string): Sale {
    const sale = this.generateSale();
    return {
      ...sale,
      store: storeName
    };
  }

  generateHighValueSale(): Sale {
    const sale = this.generateSale();
    return {
      ...sale,
      price: parseFloat((Math.random() * 200 + 100).toFixed(2)), // €100-300
      product: 'Premium Power Tool Set'
    };
  }

  generateLowValueSale(): Sale {
    const sale = this.generateSale();
    return {
      ...sale,
      price: parseFloat((Math.random() * 20 + 5).toFixed(2)), // €5-25
      product: 'Small Hardware Item'
    };
  }
}


