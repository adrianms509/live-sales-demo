import { Sale } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { SalesStream } from '@/components/SalesStream';
import { ReorderingAgent } from '@/components/ReorderingAgent';
import { ChatAgent } from '@/components/ChatAgent';
import { DashboardMetrics } from '@/components/DashboardMetrics';
import { FabricIntegration } from '@/components/FabricIntegration';

import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';
import { ensureDate } from '@/lib/utils';
import hornbachLogo from '@/assets/images/hornbach.png';

function App() {
  const [sales, setSales] = useKV<Sale[]>('all-sales', []);
  const [isStreaming, setIsStreaming] = useKV('is-streaming', false);

  const handleNewSale = (newSale: Sale) => {
    // Ensure proper date serialization for KV storage
    const serializedSale = {
      ...newSale,
      timestamp: ensureDate(newSale.timestamp).toISOString()
    };
    setSales(currentSales => [serializedSale as Sale, ...currentSales.slice(0, 199)]); // Keep last 200 sales
  };

  const handleNewSales = (newSales: Sale[]) => {
    // Handle bulk sales data from Fabric
    const serializedSales = newSales.map(sale => ({
      ...sale,
      timestamp: ensureDate(sale.timestamp).toISOString()
    }));
    setSales(currentSales => {
      const combined = [...serializedSales as Sale[], ...currentSales];
      const unique = combined.filter((sale, index, arr) => 
        arr.findIndex(s => s.id === sale.id) === index
      );
      return unique.slice(0, 199); // Keep last 200 sales
    });
  };

  const handleToggleStream = () => {
    setIsStreaming(!isStreaming);
  };

  const handleReset = () => {
    setSales([]);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center p-1">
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
                {isStreaming ? 'Live' : 'Paused'}
              </Badge>
              <Badge variant="secondary">
                {sales.length} Sales
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-6">
        {/* Dashboard Metrics */}
        <DashboardMetrics sales={sales} />

        {/* Fabric Integration */}
        <div className="mb-6">
          <FabricIntegration sales={sales} onNewSales={handleNewSales} />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sales Stream */}
          <div className="lg:col-span-1">
            <SalesStream 
              onNewSale={handleNewSale}
              isRunning={isStreaming}
              onToggle={handleToggleStream}
              onReset={handleReset}
              recentSales={sales}
            />
          </div>

          {/* Reordering Agent */}
          <div className="lg:col-span-1">
            <ReorderingAgent sales={sales} />
          </div>

          {/* Chat Agent */}
          <div className="lg:col-span-1">
            <ChatAgent sales={sales} />
          </div>
        </div>

{/* Demo Instructions */}
        <div className="mt-8 p-6 bg-muted/50 rounded-lg border border-dashed">
          <h3 className="font-semibold mb-3">Demo Walkthrough</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>1. Microsoft Fabric:</strong>
              <p className="text-muted-foreground mt-1">
                Configure Event House connection for real-time KQL queries or use simulated data.
              </p>
            </div>
            <div>
              <strong>2. Live Streaming:</strong>
              <p className="text-muted-foreground mt-1">
                Stream sales from Fabric or simulation. Autonomous agents respond to live data.
              </p>
            </div>
            <div>
              <strong>3. Data Export:</strong>
              <p className="text-muted-foreground mt-1">
                Export sales data to OneLake for batch analytics and advanced processing.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;