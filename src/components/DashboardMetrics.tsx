import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, ShoppingCart, Store, Package } from '@phosphor-icons/react';
import { Sale } from '@/lib/types';

interface DashboardMetricsProps {
  sales: Sale[];
}

export function DashboardMetrics({ sales }: DashboardMetricsProps) {
  // Calculate metrics
  const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
  const totalSales = sales.length;
  const totalUnits = sales.reduce((sum, sale) => sum + sale.quantity, 0);
  const avgOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;

  // Top products
  const productSales = sales.reduce((acc, sale) => {
    if (!acc[sale.product]) {
      acc[sale.product] = { revenue: 0, units: 0 };
    }
    acc[sale.product].revenue += sale.total;
    acc[sale.product].units += sale.quantity;
    return acc;
  }, {} as Record<string, { revenue: number; units: number }>);

  const topProducts = Object.entries(productSales)
    .sort(([,a], [,b]) => b.revenue - a.revenue)
    .slice(0, 5);

  // Store performance
  const storeSales = sales.reduce((acc, sale) => {
    if (!acc[sale.store]) {
      acc[sale.store] = { revenue: 0, count: 0 };
    }
    acc[sale.store].revenue += sale.total;
    acc[sale.store].count += 1;
    return acc;
  }, {} as Record<string, { revenue: number; count: number }>);

  const topStores = Object.entries(storeSales)
    .sort(([,a], [,b]) => b.revenue - a.revenue)
    .slice(0, 3);

  // Recent sales trend (last 10 vs previous 10)
  const recentSales = sales.slice(0, 10);
  const previousSales = sales.slice(10, 20);
  const recentAvg = recentSales.reduce((sum, sale) => sum + sale.total, 0) / (recentSales.length || 1);
  const previousAvg = previousSales.reduce((sum, sale) => sum + sale.total, 0) / (previousSales.length || 1);
  const trendPercentage = previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Total Revenue */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Gesamtumsatz</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">€{totalRevenue.toFixed(2)}</div>
          <div className="flex items-center gap-2 mt-1">
            <Badge 
              variant={trendPercentage >= 0 ? "default" : "destructive"} 
              className="text-xs"
            >
              {trendPercentage >= 0 ? '+' : ''}{trendPercentage.toFixed(1)}%
            </Badge>
            <p className="text-xs text-muted-foreground">vs. previous period</p>
          </div>
        </CardContent>
      </Card>

      {/* Total Sales */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Verkäufe</CardTitle>
          <ShoppingCart className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalSales}</div>
          <p className="text-xs text-muted-foreground">
            {totalUnits} Artikel verkauft
          </p>
        </CardContent>
      </Card>

      {/* Average Order Value */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Ø Verkaufswert</CardTitle>
          <Package className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">€{avgOrderValue.toFixed(2)}</div>
          <p className="text-xs text-muted-foreground">
            pro Transaktion
          </p>
        </CardContent>
      </Card>

      {/* Active Stores */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Aktive Filialen</CardTitle>
          <Store className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{Object.keys(storeSales).length}</div>
          <p className="text-xs text-muted-foreground">
            mit Live-Verkäufen
          </p>
        </CardContent>
      </Card>

      {/* Top Products */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Top Produkte</CardTitle>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Noch keine Verkaufsdaten</p>
          ) : (
            <div className="space-y-3">
              {topProducts.map(([product, data], index) => (
                <div key={product} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                      {index + 1}
                    </div>
                    <span className="text-sm font-medium truncate max-w-[200px]">
                      {product}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">€{data.revenue.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">{data.units} Einheiten</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store Performance */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Filial-Performance</CardTitle>
        </CardHeader>
        <CardContent>
          {topStores.length === 0 ? (
            <p className="text-sm text-muted-foreground">Noch keine Verkaufsdaten</p>
          ) : (
            <div className="space-y-3">
              {topStores.map(([store, data], index) => (
                <div key={store} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-xs font-medium">
                      {index + 1}
                    </div>
                    <span className="text-sm font-medium">{store}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">€{data.revenue.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">
                      {data.count} Verkäufe • Ø €{(data.revenue / data.count).toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}