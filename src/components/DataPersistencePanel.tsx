/**
 * Data Persistence Panel
 * Shows storage status and provides management controls
 */

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Database, HardDrive, Trash2, RefreshCw, Download, Eye } from 'lucide-react';
import { UsePersistentSalesReturn } from '../hooks/usePersistentSales';

interface DataPersistencePanelProps {
  salesData: UsePersistentSalesReturn;
  onViewAllData?: () => void;
  onExportData?: () => void;
}

export function DataPersistencePanel({ 
  salesData, 
  onViewAllData, 
  onExportData 
}: DataPersistencePanelProps) {
  const { 
    totalCount, 
    sales, 
    storageInfo, 
    hasMore, 
    isLoading,
    loadMoreSales,
    clearAllSales,
    refreshFromStorage 
  } = salesData;

  const loadedPercentage = totalCount > 0 ? (sales.length / totalCount) * 100 : 0;

  const handleClearData = async () => {
    if (confirm(`Are you sure you want to delete all ${totalCount} stored sales? This cannot be undone.`)) {
      await clearAllSales();
    }
  };

  const formatLastUpdated = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          Data Persistence
        </CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1">
            <HardDrive className="h-3 w-3" />
            {storageInfo?.size || 'Calculating...'}
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Storage Overview */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Stored</span>
              <span className="font-medium">{totalCount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Loaded in Memory</span>
              <span className="font-medium">{sales.length}</span>
            </div>
            {storageInfo && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Last Updated</span>
                <span className="font-medium">
                  {formatLastUpdated(storageInfo.lastUpdated)}
                </span>
              </div>
            )}
          </div>
          
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Memory Usage</div>
            <Progress value={loadedPercentage} className="h-2" />
            <div className="text-xs text-muted-foreground">
              {loadedPercentage.toFixed(1)}% loaded
              {hasMore && ` (${totalCount - sales.length} more available)`}
            </div>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="flex flex-wrap gap-2">
          <Badge variant={totalCount > 0 ? "default" : "secondary"}>
            {totalCount > 0 ? "Data Stored" : "No Data"}
          </Badge>
          
          <Badge variant={sales.length > 0 ? "default" : "outline"}>
            {sales.length > 0 ? "Memory Loaded" : "Memory Empty"}
          </Badge>
          
          {hasMore && (
            <Badge variant="outline">
              More Available
            </Badge>
          )}
          
          {isLoading && (
            <Badge variant="outline" className="animate-pulse">
              Loading...
            </Badge>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={refreshFromStorage}
            disabled={isLoading}
            className="gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </Button>
          
          {hasMore && (
            <Button
              variant="outline"
              size="sm"
              onClick={loadMoreSales}
              disabled={isLoading}
              className="gap-1"
            >
              <Download className="h-3 w-3" />
              Load More
            </Button>
          )}
          
          {onViewAllData && totalCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onViewAllData}
              className="gap-1"
            >
              <Eye className="h-3 w-3" />
              View All
            </Button>
          )}
          
          {onExportData && totalCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onExportData}
              className="gap-1"
            >
              <Download className="h-3 w-3" />
              Export
            </Button>
          )}
          
          {totalCount > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearData}
              className="gap-1"
            >
              <Trash2 className="h-3 w-3" />
              Clear All
            </Button>
          )}
        </div>

        {/* Performance Tip */}
        {totalCount > 10000 && (
          <div className="p-3 bg-muted rounded-lg">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              💡 Performance Tip
            </div>
            <div className="text-xs text-muted-foreground">
              You have {totalCount.toLocaleString()} sales stored. Consider using "Load More" 
              to view additional data or clearing old data to maintain optimal performance.
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

