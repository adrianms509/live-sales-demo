import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Cloud, Database, Upload, TestTube, CheckCircle, AlertCircle } from 'lucide-react';
import { FabricConfig, getFabricService, OneLakeService, SAMPLE_KQL_QUERIES } from '@/lib/fabric';
import { Sale } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { toast } from 'sonner';

interface FabricIntegrationProps {
  sales: Sale[];
  onNewSales?: (sales: Sale[]) => void;
}

export function FabricIntegration({ sales, onNewSales }: FabricIntegrationProps) {
  const [fabricConfig, setFabricConfig] = useKV<FabricConfig>('fabric-config', {
    endpoint: '',
    database: 'HornbachPOS',
    accessToken: '',
    isEnabled: false
  });

  const [oneLakeConfig, setOneLakeConfig] = useKV('onelake-config', {
    accountName: 'hornbachdemo',
    containerName: 'sales-data',
    accessToken: ''
  });

  const [testQuery, setTestQuery] = useState(SAMPLE_KQL_QUERIES.liveStream);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'failed'>('unknown');

  const fabricService = getFabricService(fabricConfig);

  const handleFabricConfigChange = (field: keyof FabricConfig, value: any) => {
    const newConfig = { ...fabricConfig, [field]: value };
    setFabricConfig(newConfig);
    fabricService.updateConfig(newConfig);
    setConnectionStatus('unknown');
  };

  const testFabricConnection = async () => {
    setIsTestingConnection(true);
    try {
      const results = await fabricService.executeKQLQuery(testQuery);
      setTestResults(results);
      setConnectionStatus(fabricService.isUsingSimulation() ? 'failed' : 'connected');
      toast.success(fabricService.isUsingSimulation() 
        ? 'Connection failed - using simulation' 
        : 'Fabric connection successful!');
    } catch (error) {
      setConnectionStatus('failed');
      toast.error('Connection test failed');
    } finally {
      setIsTestingConnection(false);
    }
  };

  const loadFabricData = async () => {
    try {
      const recentSales = await fabricService.getRecentSales(30);
      if (onNewSales && recentSales.length > 0) {
        onNewSales(recentSales);
        toast.success(`Loaded ${recentSales.length} sales from Fabric`);
      }
    } catch (error) {
      toast.error('Failed to load data from Fabric');
    }
  };

  const exportToOneLake = async () => {
    try {
      const oneLakeService = new OneLakeService(oneLakeConfig);
      const csvData = await oneLakeService.exportSalesToCSV(sales);
      const fileName = `hornbach-sales-${new Date().toISOString().split('T')[0]}.csv`;
      const result = await oneLakeService.uploadToOneLake(csvData, fileName);
      
      if (result.success) {
        toast.success('Data exported to OneLake successfully');
      } else {
        toast.error('Export to OneLake failed');
      }
    } catch (error) {
      toast.error('Export failed');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cloud className="h-5 w-5 text-primary" />
          Microsoft Fabric Integration
          <Badge variant={fabricService.isUsingSimulation() ? "secondary" : "default"}>
            {fabricService.isUsingSimulation() ? "Simulation" : "Live"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="config" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="config">Configuration</TabsTrigger>
            <TabsTrigger value="kql">KQL Testing</TabsTrigger>
            <TabsTrigger value="onelake">OneLake Export</TabsTrigger>
          </TabsList>

          <TabsContent value="config" className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="fabric-enabled">Enable Fabric Integration</Label>
                  <p className="text-sm text-muted-foreground">
                    Connect to Microsoft Fabric Event House for real-time data
                  </p>
                </div>
                <Switch
                  id="fabric-enabled"
                  checked={fabricConfig.isEnabled}
                  onCheckedChange={(checked) => handleFabricConfigChange('isEnabled', checked)}
                />
              </div>

              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="endpoint">Event House Endpoint</Label>
                  <Input
                    id="endpoint"
                    placeholder="https://your-fabric-cluster.kusto.windows.net"
                    value={fabricConfig.endpoint}
                    onChange={(e) => handleFabricConfigChange('endpoint', e.target.value)}
                    disabled={!fabricConfig.isEnabled}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="database">Database Name</Label>
                  <Input
                    id="database"
                    placeholder="HornbachPOS"
                    value={fabricConfig.database}
                    onChange={(e) => handleFabricConfigChange('database', e.target.value)}
                    disabled={!fabricConfig.isEnabled}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="access-token">Access Token</Label>
                  <Input
                    id="access-token"
                    type="password"
                    placeholder="Bearer token for authentication"
                    value={fabricConfig.accessToken || ''}
                    onChange={(e) => handleFabricConfigChange('accessToken', e.target.value)}
                    disabled={!fabricConfig.isEnabled}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button 
                  onClick={testFabricConnection}
                  disabled={!fabricConfig.isEnabled || isTestingConnection}
                  size="sm"
                >
                  <Database className="h-4 w-4 mr-2" />
                  {isTestingConnection ? 'Testing...' : 'Test Connection'}
                </Button>

                <Button 
                  onClick={loadFabricData}
                  disabled={!fabricConfig.isEnabled}
                  variant="outline"
                  size="sm"
                >
                  Load Recent Data
                </Button>

                {connectionStatus !== 'unknown' && (
                  <Badge variant={connectionStatus === 'connected' ? 'default' : 'secondary'}>
                    {connectionStatus === 'connected' ? (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    ) : (
                      <AlertCircle className="h-3 w-3 mr-1" />
                    )}
                    {connectionStatus === 'connected' ? 'Connected' : 'Using Simulation'}
                  </Badge>
                )}
              </div>

              {!fabricConfig.isEnabled && (
                <Alert>
                  <TestTube className="h-4 w-4" />
                  <AlertDescription>
                    Fabric integration is disabled. The system will use simulated data for demonstration.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </TabsContent>

          <TabsContent value="kql" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="kql-query">KQL Query</Label>
                <Textarea
                  id="kql-query"
                  className="font-mono text-sm mt-2"
                  rows={8}
                  value={testQuery}
                  onChange={(e) => setTestQuery(e.target.value)}
                  placeholder="Enter your KQL query here..."
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={testFabricConnection} disabled={isTestingConnection}>
                  <Database className="h-4 w-4 mr-2" />
                  Execute Query
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setTestQuery(SAMPLE_KQL_QUERIES.liveStream)}
                >
                  Load Sample Query
                </Button>
              </div>

              {testResults.length > 0 && (
                <div className="space-y-2">
                  <Label>Query Results ({testResults.length} rows)</Label>
                  <div className="bg-muted/50 rounded-lg p-4 max-h-64 overflow-auto">
                    <pre className="text-xs">
                      {JSON.stringify(testResults, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="onelake" className="space-y-4">
            <div className="space-y-4">
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="account-name">OneLake Account Name</Label>
                  <Input
                    id="account-name"
                    placeholder="hornbachdemo"
                    value={oneLakeConfig.accountName}
                    onChange={(e) => setOneLakeConfig(prev => ({ ...prev, accountName: e.target.value }))}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="container-name">Container Name</Label>
                  <Input
                    id="container-name"
                    placeholder="sales-data"
                    value={oneLakeConfig.containerName}
                    onChange={(e) => setOneLakeConfig(prev => ({ ...prev, containerName: e.target.value }))}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="onelake-token">Access Token</Label>
                  <Input
                    id="onelake-token"
                    type="password"
                    placeholder="OneLake access token"
                    value={oneLakeConfig.accessToken}
                    onChange={(e) => setOneLakeConfig(prev => ({ ...prev, accessToken: e.target.value }))}
                  />
                </div>
              </div>

              <Button onClick={exportToOneLake} disabled={sales.length === 0}>
                <Upload className="h-4 w-4 mr-2" />
                Export {sales.length} Sales to OneLake
              </Button>

              <Alert>
                <Upload className="h-4 w-4" />
                <AlertDescription>
                  This will export the current sales data as CSV to your OneLake container for batch processing and analytics.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}