import { Sale } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { SalesStream } from '@/components/SalesStream';
import { ReorderingAgent } from '@/components/ReorderingAgent';
import { ChatAgent } from '@/components/ChatAgent';
import { DashboardMetrics } from '@/components/DashboardMetrics';
import { DataViewer } from '@/components/DataViewer';
import { Badge } from '@/components/ui/badge';
import { Building2, Zap } from '@phosphor-icons/react';
import { ensureDate } from '@/lib/utils';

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
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <Building2 className="h-6 w-6 text-primary-foreground" />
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

        {/* Data Viewer */}
        <div className="mt-6">
          <DataViewer />
        </div>

        {/* Demo Instructions */}
        <div className="mt-8 p-6 bg-muted/50 rounded-lg border border-dashed">
          <h3 className="font-semibold mb-3">Demo Walkthrough</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>1. Live Streaming:</strong>
              <p className="text-muted-foreground mt-1">
                Click "Start" to simulate live sales. Adjust speed as needed.
              </p>
            </div>
            <div>
              <strong>2. Autonomous Agents:</strong>
              <p className="text-muted-foreground mt-1">
                The reordering agent automatically monitors inventory and triggers restocking.
              </p>
            </div>
            <div>
              <strong>3. Data Insights:</strong>
              <p className="text-muted-foreground mt-1">
                Chat with your data - ask about trends, top products, or store performance.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;