# 🏗️ Project Structure

## Overview
This is a modern, enterprise-grade real-time sales dashboard application built with React + TypeScript frontend and Node.js backend, following industry best practices for scalability and maintainability.

## 📁 Directory Structure

```
hornbach-real-time-sales/
├── 📁 server/                    # Backend API server
│   ├── index.js                 # Main server entry point
│   └── src/
│       ├── config/              # Server configuration
│       │   └── index.js         # Environment & app config
│       ├── middleware/          # Express middleware
│       │   ├── security.js      # CORS, helmet, rate limiting
│       │   └── validation.js    # Request validation
│       ├── routes/              # API route handlers
│       │   ├── fabricRoutes.js  # Fabric API endpoints
│       │   ├── chatRoutes.js    # OpenAI chat endpoints
│       │   └── healthRoutes.js  # Health check endpoints
│       ├── services/            # Business logic services
│       │   ├── authService.js   # Azure AD authentication
│       │   ├── fabricService.js # Fabric Event House integration
│       │   └── openaiService.js # Azure OpenAI integration
│       └── utils/               # Utility functions
│           └── helpers.js       # Common helper functions
│
├── 📁 src/                      # Frontend React application
│   ├── components/              # Reusable UI components
│   │   ├── ui/                  # Base UI components (shadcn/ui)
│   │   ├── DebugPanel.tsx       # Development debug tools
│   │   ├── ReorderingAgent.tsx  # Inventory management AI
│   │   └── ...                  # Other shared components
│   │
│   ├── features/                # Domain-specific features
│   │   ├── dashboard/           # Dashboard metrics & KPIs
│   │   ├── sales/               # Sales streaming & management
│   │   └── chat/                # AI chat interface
│   │
│   ├── services/                # Frontend services
│   │   ├── fabricService.ts     # Fabric integration (client-side)
│   │   ├── salesDataStore.ts    # Local data persistence
│   │   └── salesSimulationService.ts # Demo data generation
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── useFabricStream.ts   # Real-time data streaming
│   │   ├── usePersistentSales.ts # Sales data persistence
│   │   └── useKV.ts             # Local storage utilities
│   │
│   ├── lib/                     # Core libraries & utilities
│   │   ├── config.ts            # App configuration
│   │   ├── fabric.ts            # Fabric client library
│   │   ├── types.ts             # Type definitions
│   │   └── utils.ts             # Utility functions
│   │
│   ├── types/                   # TypeScript type definitions
│   ├── constants/               # Application constants
│   ├── styles/                  # Global styles & themes
│   └── assets/                  # Static assets (images, etc.)
│
├── 📁 docs/                     # Documentation
├── 📄 package.json              # Node.js dependencies & scripts
├── 📄 tsconfig.json             # TypeScript configuration
├── 📄 vite.config.ts            # Vite build configuration
├── 📄 tailwind.config.js        # Tailwind CSS configuration
└── 📄 README.md                 # Project documentation
```

## 🏛️ Architecture Principles

### **1. Separation of Concerns**
- **Frontend**: React + TypeScript for UI/UX
- **Backend**: Node.js + Express for API layer
- **Data**: Microsoft Fabric for real-time analytics

### **2. Feature-Based Organization**
- Features are self-contained modules
- Each feature has its own components, hooks, and logic
- Shared utilities are centralized in `lib/` and `utils/`

### **3. Type Safety**
- Full TypeScript coverage
- Centralized type definitions
- Interface-driven development

### **4. Configuration Management**
- Environment-based configuration
- Validation and error handling
- Centralized config service

### **5. Security Best Practices**
- CORS configuration
- Rate limiting
- Input validation
- Helmet security headers

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start development (frontend + backend)
npm start

# Start only frontend
npm run dev

# Start only backend
npm run server

# Build for production
npm run build

# Type checking
npm run type-check
```

## 🔧 Key Technologies

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, Azure Identity
- **Data**: Microsoft Fabric Event House
- **AI**: Azure OpenAI GPT-4o
- **UI**: Radix UI, Lucide Icons, shadcn/ui
- **Dev Tools**: ESLint, Prettier, Concurrently

## 📊 API Endpoints

### Health Checks
- `GET /health` - Basic health status
- `GET /health/detailed` - Comprehensive service status
- `GET /health/readiness` - Kubernetes readiness probe
- `GET /health/liveness` - Kubernetes liveness probe

### Fabric Integration
- `POST /api/fabric/query` - Execute KQL queries
- `POST /api/fabric/ingest` - Ingest data to tables
- `POST /api/fabric/clear` - Clear table data

### AI Chat
- `POST /api/chat` - Generate AI insights
- `GET /api/chat/health` - OpenAI service status

## 🔒 Security Features

- **Authentication**: Azure AD integration
- **CORS**: Configurable origin validation
- **Rate Limiting**: Prevents API abuse
- **Input Validation**: Request validation middleware
- **Security Headers**: Helmet.js integration
- **Request Tracing**: Correlation IDs for debugging

## 🎯 Best Practices Implemented

- ✅ **Clean Architecture**: Layered, modular design
- ✅ **Type Safety**: Full TypeScript coverage
- ✅ **Error Handling**: Comprehensive error boundaries
- ✅ **Performance**: Lazy loading, memoization
- ✅ **Security**: Industry-standard security measures
- ✅ **Monitoring**: Health checks and structured logging
- ✅ **DevEx**: Hot reload, type checking, linting
- ✅ **Scalability**: Feature-based organization
