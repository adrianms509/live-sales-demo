# Microsoft Fabric Integration Guide

This application demonstrates how Hornbach can integrate their new POS system with Microsoft Fabric for real-time sales data streaming and analytics.

## Features

### Real-time Data Streaming
- **Event House Integration**: Connect directly to Microsoft Fabric Event House using KQL queries
- **Live Sales Feed**: Stream sales data in real-time instead of waiting until the next day
- **Autonomous Agents**: AI agents that respond immediately to sales patterns and inventory levels

### Dual Data Sources
- **Fabric Mode**: Connect to your actual Event House endpoint for live data
- **Simulation Mode**: Use generated sample data for demonstration purposes
- **Seamless Fallback**: Automatically switch to simulation if Fabric connection fails

### OneLake Integration
- **Data Export**: Export sales data to OneLake in CSV format for batch analytics
- **Long-term Storage**: Persistent data storage for historical analysis and reporting

## Configuration

### Setting up Fabric Connection

1. **Event House Endpoint**: Your Fabric cluster endpoint (e.g., `https://your-cluster.kusto.windows.net`)
2. **Database Name**: The database containing your sales data (default: `HornbachPOS`)
3. **Access Token**: Bearer token for authentication with Fabric services

### KQL Query Examples

The application uses these sample KQL queries:

```kql
// Live sales stream
SalesEvents
| where TimeGenerated >= ago(1h)
| project 
    Id = tostring(SaleId),
    Timestamp = TimeGenerated,
    Product = ProductName,
    Category = ProductCategory,
    Quantity = SaleQuantity,
    Price = UnitPrice,
    Store = StoreName,
    Total = SaleQuantity * UnitPrice
| order by Timestamp desc
| limit 100
```

```kql
// Inventory levels
InventoryEvents
| where TimeGenerated >= ago(1h)
| summarize CurrentStock = max(StockLevel) by ProductName, Category
| join kind=inner (
    ProductMaster
    | project ProductName, ReorderThreshold = MinStock, ReorderQuantity = OrderQuantity
) on ProductName
```

## Data Schema

### Expected Event House Tables

**SalesEvents**
- `SaleId`: Unique sale identifier
- `TimeGenerated`: Sale timestamp
- `ProductName`: Product name
- `ProductCategory`: Product category
- `SaleQuantity`: Number of items sold
- `UnitPrice`: Price per unit
- `StoreName`: Store location

**InventoryEvents**
- `ProductName`: Product name
- `StockLevel`: Current inventory level
- `TimeGenerated`: Event timestamp

**ProductMaster**
- `ProductName`: Product name
- `MinStock`: Reorder threshold
- `OrderQuantity`: Standard reorder quantity

## Business Value

### Real-time vs. Next-day Data

**Before (Next-day reporting)**:
- Sales data available only after batch processing
- Inventory decisions based on outdated information
- Manual analysis of trends and patterns
- Reactive approach to stock management

**After (Real-time streaming)**:
- Instant visibility into sales performance
- Immediate inventory alerts and reordering
- AI-powered insights and recommendations
- Proactive business decision making

### Use Cases

1. **Inventory Management**: Automatic reordering when stock levels drop below thresholds
2. **Sales Analytics**: Real-time tracking of product performance across stores
3. **Trend Analysis**: Immediate identification of buying patterns and seasonal changes
4. **Store Performance**: Live monitoring of individual store metrics and comparisons

## Technical Architecture

### Data Flow

1. **POS System** → Sales transaction occurs
2. **Event House** → Real-time ingestion of sales data
3. **KQL Queries** → Application queries for latest data
4. **AI Agents** → Process data and trigger actions
5. **OneLake** → Long-term storage for analytics

### Components

- **FabricService**: Handles Event House connections and KQL execution
- **OneLakeService**: Manages data export to OneLake
- **SalesStream**: Real-time data visualization
- **AI Agents**: Autonomous decision-making components

## Demo Scenarios

### Scenario 1: Real-time Inventory Alert
1. Sales occur reducing inventory below threshold
2. Reordering agent immediately detects low stock
3. Automatic purchase order recommendation generated
4. Manager receives instant notification

### Scenario 2: Sales Trend Analysis
1. Customer asks about product performance
2. Chat agent queries real-time sales data
3. Instant analysis of trends and patterns
4. Actionable insights provided immediately

### Scenario 3: Data Export for Analytics
1. End-of-day data export to OneLake
2. Sales data formatted as CSV
3. Long-term storage for BI and reporting
4. Integration with existing analytics tools