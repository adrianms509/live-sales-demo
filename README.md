# Hornbach Live Sales Demo

> A multi-agent AI workflow demonstration showcasing real-time POS data streaming and autonomous business intelligence for Hornbach's internal technology fair.

## 🎯 Project Overview

This demo transforms traditional next-day sales reporting into real-time business intelligence, demonstrating how Hornbach's new POS system can stream live sales data to enable autonomous AI agents for inventory management and instant data insights.

### Key Features

- **🔴 Live Sales Stream**: Real-time POS data simulation with German hardware store products
- **🤖 Autonomous Reordering Agent**: AI-powered inventory monitoring and automatic restocking decisions  
- **💬 Business Intelligence Chat**: Natural language querying of live sales data
- **📊 Real-time Dashboard**: Executive-friendly metrics and performance indicators
- **💾 Persistent Data Storage**: All sales and agent decisions are preserved across sessions

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd spark-template
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open the demo**
   Navigate to `http://localhost:5173` in your browser

## 🎪 Demo Walkthrough

### 1. Live Streaming
- Click **"Start"** to begin simulating live sales
- Adjust streaming speed with the speed controls
- Watch as sales data flows in real-time

### 2. Autonomous Agents
- **Reordering Agent**: Automatically monitors inventory levels and triggers restocking when thresholds are breached
- **Chat Agent**: Ask questions like "What are our top-selling products?" or "Which store has the highest revenue today?"

### 3. Data Persistence
- All sales data is automatically saved and persists between sessions
- View raw data using the **Data Viewer** component
- Reset data using the **Reset** button when needed

## 🛠 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

### Project Structure

```
src/
├── components/
│   ├── SalesStream.tsx      # Live sales data generator
│   ├── ReorderingAgent.tsx  # Autonomous inventory agent
│   ├── ChatAgent.tsx        # Natural language query interface
│   ├── DashboardMetrics.tsx # Real-time KPI dashboard
│   ├── DataViewer.tsx       # Raw data inspection tool
│   └── ui/                  # Shadcn UI components
├── lib/
│   ├── types.ts            # TypeScript type definitions
│   ├── utils.ts            # Utility functions
│   └── sampleData.ts       # Demo data generators
├── App.tsx                 # Main application component
└── index.css              # Global styles and theme
```

### Key Technologies

- **Frontend**: React 19 + TypeScript + Vite
- **UI Components**: Shadcn UI + Radix UI
- **Styling**: Tailwind CSS 4
- **Icons**: Phosphor Icons
- **Charts**: D3.js
- **AI Integration**: GitHub Spark LLM API
- **Data Persistence**: GitHub Spark KV Store

## 📦 Deployment

### Option 1: GitHub Pages (Recommended)

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Deploy to GitHub Pages**
   ```bash
   # Push your code to GitHub first
   git add .
   git commit -m "Deploy Hornbach demo"
   git push origin main
   
   # Enable GitHub Pages in repository settings
   # Select "Deploy from a branch" and choose "main" branch
   ```

3. **Configure base path** (if deploying to a subdirectory)
   
   Update `vite.config.ts`:
   ```typescript
   export default defineConfig({
     base: '/your-repo-name/',  // Add this line
     plugins: [react()]
   })
   ```

### Option 2: Vercel

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy**
   ```bash
   vercel --prod
   ```

### Option 3: Netlify

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Deploy via drag & drop**
   - Go to [netlify.com/drop](https://netlify.com/drop)
   - Drag the `dist` folder to deploy

### Option 4: Traditional Web Server

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Upload `dist` folder contents** to your web server

## 🎨 Customization

### Theme & Colors

Modify the color scheme in `src/index.css`:

```css
:root {
  --primary: oklch(0.35 0.15 250);    /* Deep blue */
  --accent: oklch(0.70 0.15 45);      /* Orange highlights */
  --background: oklch(0.97 0.01 80);  /* Light background */
  /* ... more theme variables */
}
```

### Demo Data

Customize product catalog and store data in `src/lib/sampleData.ts`:

```typescript
export const SAMPLE_PRODUCTS = [
  { id: 'DRILL001', name: 'Bosch Schlagbohrmaschine', price: 89.99 },
  // Add your products here
];

export const STORES = [
  { id: 'HB001', name: 'Hornbach Berlin Tempelhof' },
  // Add your store locations
];
```

## 🔧 Troubleshooting

### Common Issues

**"z.timestamp.toLocaleTimeString is not a function"**
- This occurs when timestamps are stored as strings in KV storage
- The app automatically handles date serialization - restart the demo if this persists

**Data not persisting**
- Ensure you're using the `useKV` hook for persistent data
- Check browser developer tools for any storage errors

**Performance issues with many sales**
- The app automatically limits to the most recent 200 sales
- Use the Reset button to clear old data

### Data Management

**Viewing stored data:**
- Use the Data Viewer component in the demo
- All data keys are visible and searchable

**Clearing data:**
- Individual components have reset buttons
- Or clear browser storage manually in DevTools

## 📊 Demo Metrics

The demo tracks:
- **Sales Volume**: Total transactions per hour/day
- **Revenue**: Real-time earnings calculations  
- **Top Products**: Best-selling items by volume and revenue
- **Store Performance**: Sales distribution across locations
- **Agent Activity**: Reordering decisions and chat interactions

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Built for Hornbach's Technology Fair Demo** 🏪⚡