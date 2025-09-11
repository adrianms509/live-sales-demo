/**
 * Sales Summary Component
 */

import { Sale } from '../../../types';

interface SalesSummaryProps {
  sales: Sale[];
}

export function SalesSummary({ sales }: SalesSummaryProps) {
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);

  return (
    <div className="p-4 bg-muted/30 rounded-lg border">
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <div className="font-medium text-muted-foreground">Total Sales</div>
          <div className="text-2xl font-bold">{sales.length}</div>
        </div>
        <div>
          <div className="font-medium text-muted-foreground">Revenue</div>
          <div className="text-2xl font-bold text-green-600">
            €{totalRevenue.toLocaleString('de-DE', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>
    </div>
  );
}
