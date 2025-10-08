import { Sale } from './types';
import { useKV } from './hooks/useKV';
import { usePersistentSales } from './hooks/usePersistentSales';
import { SalesStream } from './features/sales';
import { DashboardMetrics } from './features/dashboard';
import { EnhancedChatAgent } from './features/chat';
import { ReorderingAgent } from './components/ReorderingAgent';
import { Badge } from './components/ui/badge';
import { Zap, HardDrive } from 'lucide-react';
import { ensureDate } from './utils';
import hornbachLogo from './assets/images/hornbach.png';
import { useCallback } from 'react';

function App() {
  // Legacy KV storage for streaming state
  const [isStreaming, setIsStreaming] = useKV<boolean>('is-streaming', false);
  
  // New persistent sales storage
  const {
    sales,
    totalCount,
    addSale,
    addSales,
    storageInfo,
    clearAllSales
  } = usePersistentSales({
    enableMetricsCache: true,
    maxInMemorySales: 1000,
    autoSaveInterval: 3000 // 3 seconds
  });


  // Ensure we have proper defaults
  const currentSales = sales || [];
  const streamingStatus = isStreaming || false;

  const handleNewSale = useCallback(async (newSale: Sale) => {
    // Ensure proper date serialization
    const serializedSale: Sale = {
      ...newSale,
      timestamp: typeof newSale.timestamp === 'string' 
        ? newSale.timestamp 
        : (newSale.timestamp instanceof Date ? newSale.timestamp.toISOString() : String(newSale.timestamp))
    };
    
    // Add to persistent storage (includes UI update)
    await addSale(serializedSale);
  }, [addSale]);

  const handleNewSales = useCallback(async (newSales: Sale[]) => {
    // Handle bulk sales data from Fabric
    const serializedSales: Sale[] = newSales.map(sale => ({
      ...sale,
      timestamp: typeof sale.timestamp === 'string' 
        ? sale.timestamp 
        : (sale.timestamp instanceof Date ? sale.timestamp.toISOString() : String(sale.timestamp))
    }));
    
    // Add to persistent storage (includes UI update)
    await addSales(serializedSales);
  }, [addSales]);

  const handleToggleStream = () => {
    setIsStreaming(!streamingStatus);
  };

  const handleReset = async () => {
    await clearAllSales();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-20 h-20 rounded-lg bg-white flex items-center justify-center p-1">
                <img src={hornbachLogo} alt="Hornbach" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Hornbach Live Sales Demo</h1>
                <p className="text-sm text-muted-foreground">
                  Real-time POS streaming with AI-powered agents
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {streamingStatus ? 'Live' : 'Paused'}
              </Badge>
              <Badge variant="secondary">
                {currentSales.length} Sales
              </Badge>
              {storageInfo && (
                <Badge variant="default" className="flex items-center gap-1">
                  <HardDrive className="h-3 w-3" />
                  {totalCount} Stored ({storageInfo.size})
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-6">
        {/* Dashboard Metrics */}
        <DashboardMetrics sales={currentSales} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales Stream */}
          <div className="lg:col-span-1">
            <SalesStream 
              onNewSale={handleNewSale}
              isRunning={streamingStatus}
              onToggle={handleToggleStream}
              onReset={handleReset}
              recentSales={currentSales}
            />
          </div>

          {/* Reordering Agent */}
          <div className="lg:col-span-1">
            <ReorderingAgent sales={currentSales} />
          </div>

          {/* Enhanced Chat Agent */}
          <div className="lg:col-span-1">
            <EnhancedChatAgent sales={currentSales} />
          </div>
        </div>


{/* Demo Instructions */}
        <div className="mt-8 p-6 bg-muted/50 rounded-lg border border-dashed">
          <h3 className="font-semibold mb-3">Demo Walkthrough</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>1. Live Sales Stream:</strong>
              <p className="text-muted-foreground mt-1">
                Real-time sales data flows from Microsoft Fabric Event House with authentic German home improvement products.
              </p>
            </div>
            <div>
              <strong>2. Talk to Your Data:</strong>
              <p className="text-muted-foreground mt-1">
                Ask natural language questions about trends, performance, and insights from your live data.
              </p>
            </div>
            <div>
              <strong>3. Autonomous Agents:</strong>
              <p className="text-muted-foreground mt-1">
                Intelligent agents monitor inventory and respond to live data patterns automatically.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;