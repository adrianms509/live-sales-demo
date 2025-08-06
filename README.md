# Hornbach Live Sales Demo

A real-time Point of Sale (POS) streaming demonstration built to showcase the value of live sales data for Hornbach. This application simulates a multi-agent workflow where sales data is streamed in real-time, enabling AI-powered autonomous agents to perform tasks like automatic reordering and data analytics.

## 🎯 Demo Purpose

This demo illustrates the transformative value of real-time sales data versus traditional next-day reporting. Key benefits demonstrated:

- **Real-time inventory awareness** - Know what's selling as it happens
- **Autonomous reordering** - AI agents automatically trigger restocking
- **Live analytics** - Chat with your sales data for instant insights
- **Proactive decision making** - React to trends as they develop

## 🚀 Features

### 📊 Live Sales Streaming
- Simulates real-time POS data streaming
- Configurable speed and frequency
- Persistent data storage across sessions
- Export capabilities to CSV format

### 🤖 AI-Powered Agents

#### Autonomous Reordering Agent
- Monitors inventory levels in real-time
- Automatically triggers restock orders when thresholds are met
- Learns from sales patterns to optimize ordering
- Provides transparent decision logs

#### Chat Agent
- Natural language interface for data exploration
- Ask questions about sales trends, top products, store performance
- Powered by advanced language models
- Context-aware responses based on current data

### 📈 Real-time Dashboard
- Live metrics and KPIs
- Visual sales trends
- Store performance indicators
- Inventory status monitoring

## 🛠️ Technology Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui components
- **Build Tool**: Vite
- **AI Integration**: OpenAI GPT models
- **Data Persistence**: Spark KV storage
- **Icons**: Phosphor Icons
- **Charts**: Built-in visualization components

## 📋 Prerequisites

- Node.js 18+ and npm
- Modern web browser
- Internet connection for AI features

## 🏃‍♂️ Quick Start

### Local Development

1. **Clone and install dependencies:**
   ```bash
   git clone <repository-url>
   cd spark-template
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:5173`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## 🚀 Deployment Options

### GitHub Spark (Recommended)
This project is designed for GitHub Spark deployment:

1. **Push to GitHub:**
   ```bash
   git push origin main
   ```

2. **Deploy via Spark:**
   - The application will automatically deploy
   - No additional configuration needed
   - Includes persistent storage and AI capabilities

### Vercel Deployment

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Deploy:**
   ```bash
   vercel
   ```

3. **Follow prompts** to complete deployment

### Netlify Deployment

1. **Build the project:**
   ```bash
   npm run build
   ```

2. **Deploy to Netlify:**
   - Drag and drop the `dist/` folder to [Netlify Drop](https://app.netlify.com/drop)
   - Or connect your Git repository for automatic deployments

### Docker Deployment

1. **Create Dockerfile:**
   ```dockerfile
   FROM node:18-alpine AS builder
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci
   COPY . .
   RUN npm run build

   FROM nginx:alpine
   COPY --from=builder /app/dist /usr/share/nginx/html
   EXPOSE 80
   CMD ["nginx", "-g", "daemon off;"]
   ```

2. **Build and run:**
   ```bash
   docker build -t hornbach-demo .
   docker run -p 8080:80 hornbach-demo
   ```

## 🎮 Demo Instructions

### 1. Starting the Sales Stream
- Click the "Start Stream" button to begin simulating live sales
- Adjust the speed slider to control data generation rate
- Sales will automatically persist across browser sessions

### 2. Autonomous Agents in Action
- **Reordering Agent**: Watch as it automatically detects low inventory and creates restock orders
- **Chat Agent**: Ask questions like:
  - "What are our top-selling products today?"
  - "Which store has the highest revenue?"
  - "Show me sales trends for the last hour"

### 3. Data Exploration
- Use the Data Viewer tab to see raw sales data
- Export data to CSV for external analysis
- Reset data if needed for fresh demos

## 🔧 Configuration

### Environment Variables
```bash
# Optional: Custom AI model settings
VITE_AI_MODEL=gpt-4o
VITE_AI_TEMPERATURE=0.7
```

### Customizing Products and Stores
Edit `/src/lib/data.ts` to modify:
- Product catalog
- Store locations
- Price ranges
- Inventory thresholds

## 📊 Data Persistence

The application uses Spark's KV storage system for persistence:
- **Sales data**: Automatically saved and restored
- **Agent configurations**: Persist across sessions
- **User preferences**: Maintained between visits

## 🔍 Troubleshooting

### Common Issues

**"Network fails after running"**
- Check internet connection for AI features
- Verify Spark environment is properly configured

**"toLocaleTimeString is not a function"**
- Ensure date objects are properly serialized/deserialized
- The app includes date utility functions to handle this

**Data not persisting**
- Verify Spark KV storage is enabled
- Check browser console for storage errors

### Debug Mode
Add `?debug=true` to the URL for additional logging and debugging information.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

This project is created as a demonstration for Hornbach. All rights reserved.

## 📞 Support

For questions or support regarding this demo:
- Check the troubleshooting section above
- Review the demo walkthrough in the application
- Contact the development team

---

**Built with ❤️ for Hornbach's digital transformation journey**