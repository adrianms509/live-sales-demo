# Hornbach Live Sales Demo - Product Requirements Document

## Core Purpose & Success

**Mission Statement**: Demonstrate how Hornbach's new POS system can stream sales data in real-time to Microsoft Fabric, enabling AI-powered autonomous agents and instant data insights that were previously only available the next day.

**Success Indicators**: 
- Successful demonstration of real-time vs. next-day data value proposition
- Clear showcase of AI agent capabilities responding to live sales data
- Seamless integration between simulated and real Fabric data sources
- Effective visualization of sales stream impact on business decisions

**Experience Qualities**: Professional, intelligent, responsive

## Project Classification & Approach

**Complexity Level**: Light Application (multiple features with basic state management and external integrations)

**Primary User Activity**: Interacting with live data streams and AI agents

## Essential Features

### Microsoft Fabric Integration
- **Event House Connectivity**: Direct KQL query execution against Fabric Event House for real-time sales data
- **OneLake Export**: Batch export of sales data to OneLake for analytics and processing
- **Fallback Simulation**: Seamless fallback to simulated data when Fabric is unavailable
- **Configuration Management**: User-friendly setup for Fabric endpoints, databases, and authentication

### Live Sales Streaming
- **Dual Data Sources**: Toggle between simulated and real Fabric data streams
- **Real-time Visualization**: Live updating sales feed with visual indicators for new transactions
- **Data Persistence**: Sales data stored with proper date handling for session continuity

### Autonomous AI Agents
- **Reordering Agent**: Monitors inventory levels and automatically triggers restocking recommendations
- **Chat Agent**: Natural language interface for querying sales data and trends
- **Real-time Response**: Agents react immediately to new sales data

### Analytics Dashboard
- **Live Metrics**: Real-time sales totals, counts, and trends
- **Performance Indicators**: Visual KPIs showing the impact of real-time data access
- **Historical Context**: Comparison views showing before/after scenarios

## Design Direction

### Visual Tone & Identity
**Emotional Response**: Professional confidence with technological sophistication
**Design Personality**: Clean, enterprise-grade, trustworthy, cutting-edge
**Visual Metaphors**: Data streams, real-time connections, intelligent automation
**Simplicity Spectrum**: Minimal interface that emphasizes data clarity and real-time updates

### Color Strategy
**Color Scheme Type**: Professional monochromatic with selective accents
**Primary Color**: Deep blue (oklch(0.35 0.15 250)) - representing reliability and technology
**Secondary Colors**: Muted grays for supporting elements
**Accent Color**: Warm orange (oklch(0.70 0.15 45)) - highlighting real-time elements and alerts
**Color Psychology**: Blue conveys trust and stability, orange adds energy for live updates
**Foreground/Background Pairings**: High contrast ratios for enterprise readability

### Typography System
**Font Pairing Strategy**: Inter font family for clean, modern corporate appearance
**Typographic Hierarchy**: Clear distinction between headers, data, and interface text
**Font Personality**: Professional, highly legible, modern
**Readability Focus**: Optimized for dashboard data consumption

### Visual Hierarchy & Layout
**Attention Direction**: Live data streams and AI responses receive primary focus
**Grid System**: Three-column layout for balanced information distribution
**Component Density**: Balanced between information richness and visual clarity

### UI Components & Interaction
**Real-time Indicators**: Pulse animations and color coding for live data
**Configuration Panels**: Tabbed interface for complex Fabric setup
**Data Visualization**: Cards with clear metrics and status badges
**Responsive States**: Clear feedback for all connection and processing states

## Technical Implementation

### Data Architecture
- **KV Storage**: Persistent storage for configuration and sales data
- **Fabric Service**: Abstracted service layer for Event House and OneLake operations
- **State Management**: React hooks for reactive UI updates

### Integration Points
- **Event House**: KQL queries for real-time sales streaming
- **OneLake**: CSV export for batch analytics
- **Authentication**: Bearer token support for Fabric services

### Error Handling
- **Graceful Degradation**: Automatic fallback to simulation when Fabric unavailable
- **User Feedback**: Clear status indicators and toast notifications
- **Connection Testing**: Built-in connectivity verification

## Demo Walkthrough Flow

1. **Initial Setup**: Configure Fabric connection or use simulation mode
2. **Live Streaming**: Start sales stream and observe real-time updates
3. **Agent Response**: Watch autonomous agents react to sales patterns
4. **Data Insights**: Query data using natural language chat interface
5. **Export Process**: Demonstrate OneLake integration for batch processing

## Success Metrics

- Demonstration effectively shows real-time vs. next-day data value
- Seamless switching between simulated and real Fabric data sources
- AI agents provide meaningful, contextual responses to live data
- Clear understanding of integration capabilities and business impact