import { useState } from 'react';
import { Sale } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { SalesStream } from '@/components/SalesStream';
import { ReorderingAgent } from '@/components/ReorderingAgent';
import { ChatAgent } from '@/components/ChatAgent';
import { DashboardMetrics } from '@/components/DashboardMetrics';
import { Badge } from '@/components/ui/badge';
import { Building2, Zap } from '@phosphor-icons/react';

function App() {
  const [sales, setSales] = useKV<Sale[]>('all-sales', []);
  const [isStreaming, setIsStreaming] = useState(false);

  const handleNewSale = (newSale: Sale) => {
    setSales(currentSales => [newSale, ...currentSales.slice(0, 199)]); // Keep last 200 sales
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
                  Real-time POS streaming mit AI-gestützten Agenten
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                {isStreaming ? 'Live' : 'Paused'}
              </Badge>
              <Badge variant="secondary">
                {sales.length} Verkäufe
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
              <strong>1. Live Streaming:</strong>
              <p className="text-muted-foreground mt-1">
                Klicken Sie "Start" um Live-Verkäufe zu simulieren. Passen Sie die Geschwindigkeit nach Bedarf an.
              </p>
            </div>
            <div>
              <strong>2. Autonome Agenten:</strong>
              <p className="text-muted-foreground mt-1">
                Der Reordering-Agent überwacht automatisch Lagerbestände und löst Nachbestellungen aus.
              </p>
            </div>
            <div>
              <strong>3. Data Insights:</strong>
              <p className="text-muted-foreground mt-1">
                Chatten Sie mit Ihren Daten - fragen Sie nach Trends, Top-Produkten oder Filial-Performance.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;