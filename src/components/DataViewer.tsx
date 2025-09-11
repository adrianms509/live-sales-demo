import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Database, Eye, Trash2, RefreshCw } from 'lucide-react';

export function DataViewer() {
  const [allKeys, setAllKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [keyData, setKeyData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadAllKeys = async () => {
    setIsLoading(true);
    try {
      const keys = Object.keys(localStorage).filter(key => 
        key.startsWith('kv-') || 
        ['all-sales', 'is-streaming', 'inventory', 'agent-actions'].includes(key)
      );
      setAllKeys(keys);
    } catch (error) {
      console.error('Error loading keys:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const viewKeyData = async (key: string) => {
    setIsLoading(true);
    try {
      const rawData = localStorage.getItem(key);
      const data = rawData ? JSON.parse(rawData) : null;
      setSelectedKey(key);
      setKeyData(data);
    } catch (error) {
      console.error('Error loading key data:', error);
      setKeyData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteKey = async (key: string) => {
    if (!confirm(`Delete key "${key}"? This cannot be undone.`)) return;
    
    try {
      localStorage.removeItem(key);
      setAllKeys(keys => keys.filter(k => k !== key));
      if (selectedKey === key) {
        setSelectedKey(null);
        setKeyData(null);
      }
    } catch (error) {
      console.error('Error deleting key:', error);
    }
  };

  useEffect(() => {
    loadAllKeys();
  }, []);

  const getDataPreview = (data: any): string => {
    if (data === null || data === undefined) return 'null';
    if (Array.isArray(data)) return `Array (${data.length} items)`;
    if (typeof data === 'object') return `Object (${Object.keys(data).length} properties)`;
    if (typeof data === 'string') return `"${data.length > 50 ? data.substring(0, 50) + '...' : data}"`;
    return String(data);
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          KV Data Viewer
        </CardTitle>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={loadAllKeys}
          disabled={isLoading}
          className="flex items-center gap-1"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-1 md:grid-cols-2 h-96">
          {/* Keys List */}
          <div className="border-r">
            <div className="p-3 border-b bg-muted/30">
              <h3 className="font-medium text-sm">Stored Keys ({allKeys.length})</h3>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {allKeys.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground text-sm">
                  {isLoading ? 'Loading...' : 'No keys found'}
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {allKeys.map(key => (
                    <div 
                      key={key}
                      className={`flex items-center justify-between p-2 rounded border transition-colors cursor-pointer hover:bg-accent/10 ${
                        selectedKey === key ? 'bg-accent/20 border-accent' : 'bg-card'
                      }`}
                      onClick={() => viewKeyData(key)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-mono text-xs truncate">{key}</div>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            viewKeyData(key);
                          }}
                          className="h-6 w-6 p-0"
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteKey(key);
                          }}
                          className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Data View */}
          <div>
            <div className="p-3 border-b bg-muted/30">
              <h3 className="font-medium text-sm">
                {selectedKey ? `Data: ${selectedKey}` : 'Select a key to view data'}
              </h3>
            </div>
            <div className="max-h-80 overflow-y-auto p-3">
              {selectedKey && keyData !== null ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      {typeof keyData}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {getDataPreview(keyData)}
                    </span>
                  </div>
                  <pre className="text-xs bg-muted/50 p-3 rounded border overflow-x-auto">
                    {JSON.stringify(keyData, null, 2)}
                  </pre>
                </div>
              ) : selectedKey && keyData === null ? (
                <div className="text-center text-muted-foreground text-sm">
                  No data or failed to load
                </div>
              ) : (
                <div className="text-center text-muted-foreground text-sm">
                  Click on a key to view its data
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}