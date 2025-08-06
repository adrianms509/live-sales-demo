# 🔥 Hornbach Live Sales Demo

A cutting-edge demonstration showcasing real-time POS data streaming with AI-powered autonomous agents for inventory management and business intelligence.

## 🎯 Overview

This demo simulates the transformative shift from next-day to real-time sales visibility, demonstrating how live POS data streaming enables autonomous AI agents and instant business insights for retail operations.

### Key Value Proposition
- **From Tomorrow to Now**: Experience the leap from next-day sales reports to real-time data streaming
- **Autonomous Intelligence**: AI agents automatically manage inventory and provide insights
- **Instant Analytics**: Chat with your data for immediate business intelligence

## ✨ Features

### 🌊 Live Sales Stream
- Real-time POS data simulation with German hardware store products
- Configurable streaming speed and controls
- Persistent data storage across sessions
- Realistic transaction patterns

### 🤖 Autonomous Reordering Agent
- Monitors inventory levels in real-time
- Generates automatic reorder recommendations
- Explains decision-making process
- Tracks reordering history and patterns

### 💬 Business Intelligence Chat
- Natural language queries on live sales data
- Instant insights and trend analysis
- Interactive data visualization
- Follow-up question capabilities

### 📊 Real-time Dashboard
- Live sales metrics and KPIs
- Store performance monitoring
- Agent activity tracking
- Executive-friendly visualizations

### 📋 Data Viewer
- Export sales data to CSV format
- Raw data inspection capabilities
- Data persistence management
- Developer debugging tools

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Modern web browser

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd hornbach-live-sales-demo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:5173`

### Quick Demo Setup

1. **Start the live stream** - Click "Start" to begin simulating sales
2. **Watch the agents work** - Observe autonomous reordering decisions
3. **Chat with your data** - Ask questions like "What are our top selling products?"
4. **Export data** - Use the Data Viewer to export CSV files

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React 19 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Icons**: Phosphor Icons
- **Data Visualization**: D3.js and Recharts
- **AI Integration**: GitHub Spark LLM API
- **State Management**: GitHub Spark KV storage
- **Build Tool**: Vite

### Component Structure
```
src/
├── components/
│   ├── SalesStream.tsx      # Live POS data streaming
│   ├── ReorderingAgent.tsx  # Autonomous inventory agent
│   ├── ChatAgent.tsx        # Business intelligence chat
│   ├── DashboardMetrics.tsx # Real-time metrics display
│   ├── DataViewer.tsx       # Data export and inspection
│   └── ui/                  # shadcn/ui components
├── lib/
│   ├── types.ts             # TypeScript definitions
│   └── utils.ts             # Utility functions
└── App.tsx                  # Main application component
```

## 🎮 Demo Walkthrough

### For Executives
1. **Start the demonstration** with the live sales stream
2. **Highlight real-time visibility** as sales appear instantly
3. **Show autonomous agents** making inventory decisions
4. **Demonstrate instant insights** through the chat interface

### For Technical Audiences
1. **Examine the data flow** from POS simulation to AI processing
2. **Inspect agent decision logic** and reasoning
3. **Query complex analytics** through natural language
4. **Export and analyze** raw sales data

### Key Demo Points
- **Speed of insight**: From days to seconds
- **Automation capability**: Agents work without human intervention
- **Accessibility**: Non-technical users can query data naturally
- **Scalability**: Handles high-frequency sales data

## 🔧 Configuration

### Sales Stream Settings
- **Speed Control**: Adjust transaction frequency
- **Product Catalog**: Customize available products
- **Store Locations**: Configure multiple store simulation

### Agent Behavior
- **Reorder Thresholds**: Set inventory trigger levels
- **Decision Frequency**: Control agent activity rate
- **Response Templates**: Customize agent communication

### Data Persistence
All data is automatically persisted using GitHub Spark's KV storage:
- Sales transactions
- Agent decisions
- User preferences
- Streaming state

## 🧪 Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Adding New Features
1. **New Components**: Add to `src/components/`
2. **Data Types**: Update `src/lib/types.ts`
3. **Utilities**: Extend `src/lib/utils.ts`
4. **Styling**: Follow Tailwind + shadcn/ui patterns

### Debugging
- Use the Data Viewer component to inspect stored data
- Check browser console for detailed logs
- Verify KV storage persistence across sessions

## 🎨 Design System

### Color Palette
- **Primary**: Professional blue for brand consistency
- **Secondary**: Muted tones for supporting elements
- **Accent**: Orange for attention and actions
- **Success/Warning/Error**: Semantic colors for agent status

### Typography
- **Font**: Inter for modern, professional appearance
- **Hierarchy**: Clear heading/body/caption distinctions
- **Accessibility**: WCAG AA contrast compliance

## 🔐 Security & Privacy

- No real customer data is processed
- All data remains in browser storage
- Demo-safe product and location names
- No external API dependencies for core functionality

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Hosting Options
- GitHub Pages
- Vercel
- Netlify
- Any static hosting service

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 📞 Support

For questions about this demo or implementation:
- Check the [Issues](../../issues) section
- Review the [PRD](./PRD.md) for detailed specifications
- Contact the development team

---

**Built with ❤️ for Hornbach's digital transformation journey**