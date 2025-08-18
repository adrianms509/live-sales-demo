# Hornbach Real-Time Sales Dashboard - Architecture Guide

## 🏗️ System Architecture

### **High-Level Overview**
```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + TypeScript)           │
├─────────────────────────────────────────────────────────────┤
│  Features/     │  Components/  │  Services/    │  Utils/    │
│  - dashboard/  │  - ui/        │  - fabric     │  - format  │
│  - sales/      │  - agents     │  - simulation │  - calc    │
├─────────────────────────────────────────────────────────────┤
│                    Proxy Server (Node.js)                  │
├─────────────────────────────────────────────────────────────┤
│                 Microsoft Fabric Event House               │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow Architecture

### **Real-Time Sales Streaming**
```
Fabric Event House → Azure AD Auth → Proxy Server → Frontend
                                   ↓
                           Token Management & CORS
                                   ↓
                           KQL Query Execution
                                   ↓
                           Data Transformation
                                   ↓
                           React State Updates
                                   ↓
                           UI Component Rendering
```

### **Demo Mode Fallback**
```
Simulation Service → Generated Sales Data → Frontend
                                        ↓
                                React State Updates
                                        ↓
                                UI Component Rendering
```

## 🏛️ Frontend Architecture

### **Feature-Based Structure**
```
src/
├── features/              # Business domains
│   ├── dashboard/         # KPIs and metrics
│   │   ├── components/    # Dashboard-specific UI
│   │   ├── hooks/         # Dashboard business logic
│   │   └── utils/         # Dashboard calculations
│   ├── sales/            # Sales management
│   │   ├── components/    # Sales-specific UI
│   │   ├── hooks/         # Sales business logic
│   │   └── utils/         # Sales calculations
│   └── inventory/        # (Future) Inventory
├── components/           # Shared UI components
├── services/            # External integrations
├── hooks/               # Shared React hooks
├── utils/               # Shared utilities
├── types/               # TypeScript definitions
└── constants/           # Configuration values
```

### **Component Hierarchy**
```
App
├── DashboardMetrics      # Revenue, sales count, trends
├── SalesStream          # Real-time sales feed
│   ├── FabricService    # Data source
│   └── SimulationService # Fallback data
├── ReorderingAgent      # Inventory management
└── ChatAgent           # AI interface
```

## 🔧 Service Layer Architecture

### **FabricService**
```typescript
interface FabricService {
  // Data access methods
  streamLiveSales(): Promise<Sale[]>
  executeKQLQuery(query: string): Promise<any[]>
  
  // Configuration
  isConnected(): boolean
  updateConfig(config: FabricConfig): void
  
  // Internal methods
  parseFabricResponse(data: any): any[]
  mapToSale(row: any): Sale
}
```

### **SalesSimulationService**
```typescript
interface SalesSimulationService {
  // Generation methods
  generateSale(): Sale
  generateMultipleSales(count: number): Sale[]
  generateSaleForStore(store: string): Sale
  
  // Specialized generators
  generateHighValueSale(): Sale
  generateLowValueSale(): Sale
}
```

## 🔐 Security Architecture

### **Authentication Flow**
```
Frontend → Proxy Server → Azure AD → Fabric Event House
        ↓                      ↓
   No Tokens          Service Principal
   Stored            with Client Secret
                            ↓
                    Secure Token Management
                            ↓
                    Automatic Token Refresh
```

### **Security Best Practices**
- ✅ **No client-side secrets** - All tokens managed server-side
- ✅ **CORS protection** - Restricted origins
- ✅ **Token caching** - Minimized authentication requests  
- ✅ **Error handling** - No sensitive data in error messages
- ✅ **Timeout protection** - Request timeouts prevent hanging

## 📊 State Management Architecture

### **React State Flow**
```
useKV Hook → LocalStorage ← React State → UI Components
     ↓              ↓              ↓
Persistence    Cross-tab Sync   Reactivity
```

### **Data Management Patterns**
- **Local State**: Component-specific data (loading states, UI state)
- **Shared State**: Cross-component data (sales array, streaming status)
- **Persistent State**: User preferences and session data (via useKV)
- **Computed State**: Derived values (metrics, trends, aggregations)

## 🎯 Performance Architecture

### **Optimization Strategies**
```
React Level:
├── useMemo() for expensive calculations
├── useCallback() for stable function references
├── React.memo() for component memoization
└── Efficient re-render patterns

Data Level:
├── Debounced API calls
├── Cached API responses
├── Incremental state updates
└── Optimized data structures

Network Level:
├── Request deduplication
├── Connection pooling
├── Timeout management
└── Error retry logic
```

### **Scalability Considerations**
- **Memory Management**: Sales array size limits (configurable)
- **Render Optimization**: Virtual scrolling for large lists
- **Network Efficiency**: Batched API calls
- **Error Recovery**: Graceful degradation patterns

## 🔮 Extensibility Architecture

### **Plugin-Ready Design**
```
Core System:
├── Service Interfaces  → Easy to add new data sources
├── Feature Modules    → Easy to add new business domains  
├── Component System   → Easy to add new UI patterns
└── Configuration      → Easy to customize behavior
```

### **Future Extension Points**
- **New Data Sources**: SAP, Salesforce, custom APIs
- **New Features**: Analytics, forecasting, reporting
- **New Components**: Charts, dashboards, mobile views
- **New Integrations**: Teams, Slack, email alerts

## 📈 Monitoring & Observability

### **Logging Strategy**
```
Application Logs:
├── Console logging for development
├── Structured error reporting  
├── Performance metrics
└── User interaction tracking

System Logs:
├── Proxy server request logs
├── Fabric API response logs
├── Authentication event logs  
└── Error and exception logs
```

This architecture provides a robust, scalable foundation for the Hornbach real-time sales dashboard while maintaining clean separation of concerns and enabling future growth.
