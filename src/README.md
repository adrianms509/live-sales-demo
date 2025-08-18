# Hornbach Real-Time Sales Dashboard - Source Code

## 📁 Project Structure

```
src/
├── app/                    # App-level configuration
│   ├── config.ts          # Environment and app configuration
│   └── index.ts           # App exports
├── components/             # Reusable UI components
│   ├── ui/                # Base UI components (shadcn/ui)
│   ├── ChatAgent.tsx      # AI chat interface
│   ├── ReorderingAgent.tsx # Inventory management agent
│   └── ...
├── features/              # Domain-specific features
│   ├── dashboard/         # Dashboard metrics & KPIs
│   │   ├── components/    # Dashboard-specific components
│   │   └── index.ts       # Feature exports
│   ├── sales/            # Sales streaming & management
│   │   ├── components/    # Sales-specific components
│   │   └── index.ts       # Feature exports
│   └── inventory/        # (Future) Inventory management
├── services/             # External services & APIs
│   ├── fabricService.ts  # Microsoft Fabric integration
│   ├── salesSimulationService.ts # Demo data generation
│   └── index.ts          # Service exports
├── hooks/                # Custom React hooks
│   ├── useKV.ts          # Local storage hook
│   └── use-mobile.ts     # Mobile detection hook
├── utils/                # Utility functions
│   └── index.ts          # Formatting, calculations, helpers
├── constants/            # App constants
│   └── index.ts          # Stores, products, timing configs
├── types/                # TypeScript definitions
│   └── index.ts          # All type definitions
├── assets/               # Static assets
│   └── images/           # Logos and images
└── styles/               # Global styles
    └── theme.css         # Custom CSS variables
```

## 🏗️ Architecture Principles

### **1. Feature-Based Organization**
- Related components grouped by business domain
- Clear separation of concerns
- Easy to scale and maintain

### **2. Service Layer**
- External APIs abstracted into services
- Business logic separated from UI components
- Testable and reusable

### **3. Shared Resources**
- Common utilities in `/utils`
- Centralized constants in `/constants`
- Type definitions in `/types`

### **4. Component Hierarchy**
```
App.tsx                 # Main application
├── Dashboard/          # Metrics and KPIs
├── SalesStream/        # Real-time sales feed
├── ReorderingAgent/    # Inventory alerts
└── ChatAgent/          # AI interface
```

## 🔧 Key Services

### **FabricService**
- Handles Microsoft Fabric Event House connections
- KQL query execution
- Data mapping and transformation

### **SalesSimulationService**
- Generates realistic demo data
- Configurable product catalog
- Store-specific sales generation

## 📊 Data Flow

```
Fabric Event House → FabricService → Components → UI
                 ↘
Simulation Service → Components → UI
```

## 🎯 Best Practices Implemented

✅ **Separation of Concerns** - UI, business logic, and data access separated  
✅ **Type Safety** - Comprehensive TypeScript definitions  
✅ **Reusable Components** - Modular, composable UI elements  
✅ **Configuration Management** - Centralized app configuration  
✅ **Error Handling** - Graceful fallbacks and error boundaries  
✅ **Performance** - Optimized rendering and data flow  

## 🚀 Getting Started

1. **Install dependencies**: `npm install`
2. **Configure environment**: Set up `.env` with Fabric credentials
3. **Start proxy**: `npm run proxy`
4. **Start frontend**: `npm run dev`

## 🔮 Future Enhancements

- Add `features/inventory/` for advanced inventory management
- Implement `features/analytics/` for deeper insights
- Add `features/alerts/` for real-time notifications
- Create `components/charts/` for advanced visualizations
