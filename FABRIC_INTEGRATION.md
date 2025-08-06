# Microsoft Fabric Integration Guide

## Features

## Features

### Real-time Data Streaming
- **Event House Integration**: Connect directly to Microsoft Fabric Event House using KQL queries
- **Live Sales Feed**: Stream sales data in real-time instead of waiting until the next day
- **Autonomous Agents**: AI agents that respond immediately to sales patterns and inventory levels

### Dual Data Sources
- **Fabric Mode**: Connect to your actual Event House endpoint for live data
- **Simulation Mode**: Use generated sample data for demonstration purposes


1. **Event House Endpoi
- **Data Export**: Export sales data to OneLake in CSV format for batch analytics


## Configuration

### Setting up Fabric Connection

1. **Event House Endpoint**: Your Fabric cluster endpoint (e.g., `https://your-cluster.kusto.windows.net`)
2. **Database Name**: The database containing your sales data (default: `HornbachPOS`)
    Product = ProductName,

    Price = UnitPrice,

The application uses these sample KQL queries:

**Sale
- `TimeGenerated`: S
- `ProductC
- `UnitPrice`: Price per unit

- `ProductName`: Product n
- `TimeGenerated`: Event times
**ProductMaster**
- `MinStock`: Reorder threshold



- Sales data available only after ba
- Manual analysis of tren

- I



2. **Sales Anal
4. **Store Performance**: Live m
## Technical Architecture
### Data Flow
1. **POS System**
3. **KQL Queries** → Application queries for latest data
5. **OneLake** →
###

- **SalesStrea



3. Automatic pu

1. Customer asks about product pe
3. Instant analysis of trends

1. End-of-day data export to OneLake
3. Long-term storage for BI a






































































