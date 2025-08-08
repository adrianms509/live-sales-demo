# Microsoft Fabric Integration Guide

This guide provides complete setup instructions for integrating the Hornbach Live Sales Demo with Microsoft Fabric Event House and OneLake.

## Quick Start Guide

For a fast setup, follow these essential steps:

1. **Copy the environment template**:
   ```bash
   cp .env.example .env
   ```

2. **Get your Fabric access token**:
   ```bash
   az login
   az account get-access-token --resource https://api.fabric.microsoft.com
   ```

3. **Update .env with your credentials**:
   - Set `FABRIC_ENDPOINT` to your Event House cluster URL
   - Set `FABRIC_ACCESS_TOKEN` to the token from step 2
   - Set `FABRIC_ENABLED=true` to enable live data
   - Configure OneLake settings if using data export

4. **Create Event House database** named `HornbachPOS` and run the setup KQL commands below

5. **Test the connection** in the app's Fabric Integration tab

For detailed instructions, continue with the sections below.

## Overview

The Hornbach Live Sales Demo integrates with Microsoft Fabric to demonstrate real-time sales streaming capabilities. This replaces the traditional "next-day data" model with immediate insights and autonomous AI agent responses.

### Key Benefits
- **Real-time Sales Streaming**: Stream POS data live instead of waiting until the next day
- **Autonomous AI Agents**: Automated reordering and customer service based on live data
- **Batch Analytics**: Export to OneLake for advanced analytics and BI reporting
- **Dual Mode Operation**: Use real Fabric data or simulation for demonstrations

## Prerequisites

Before setting up the integration, ensure you have:

1. **Microsoft Fabric Workspace**
   - Active Microsoft Fabric subscription
   - Workspace with Event House capabilities
   - Admin or Contributor permissions

2. **Authentication Credentials**
   - Service Principal or User credentials with appropriate permissions
   - Access tokens for both Event House and OneLake

3. **Network Access**
   - Outbound HTTPS access to your Fabric cluster
   - No firewall restrictions on port 443

## Part 1: Setting Up Microsoft Fabric Event House

### Step 1: Create Event House Database

1. Navigate to your Microsoft Fabric workspace
2. Create a new **Event House**
3. Name it `HornbachPOS` (or customize the database name in the app)
4. Wait for provisioning to complete

### Step 2: Set Up Data Schema

Create the required tables in your Event House using these KQL commands:

```kql
// Create SalesStream table for real-time sales data
.create table SalesStream (
    TransactionId: string,
    ProductCode: string,
    ProductName: string,
    UnitPrice: decimal,
    Quantity: int,
    TotalAmount: decimal,
    StoreId: string,
    TimeGenerated: datetime
)

// Create ProductMaster table for inventory management
.create table ProductMaster (
    ProductCode: string,
    ProductName: string,
    CurrentStock: int,
    MinStock: int,
    MaxStock: int,
    UnitPrice: decimal,
    Category: string,
    LastUpdated: datetime
)

// Create data mapping for ingestion
.create table SalesStream ingestion json mapping 'SalesStreamMapping' 
'['
'    {"column":"TransactionId", "path":"$.transactionId"},'
'    {"column":"ProductCode", "path":"$.productCode"},'
'    {"column":"ProductName", "path":"$.productName"},'
'    {"column":"UnitPrice", "path":"$.unitPrice"},'
'    {"column":"Quantity", "path":"$.quantity"},'
'    {"column":"TotalAmount", "path":"$.totalAmount"},'
'    {"column":"StoreId", "path":"$.storeId"},'
'    {"column":"TimeGenerated", "path":"$.timestamp"}'
']'
```

### Step 3: Load Sample Data (Optional)

For testing purposes, load sample data:

```kql
// Insert sample product data
.ingest inline into table ProductMaster <|
"TOOL001","Hammer 500g",45,10,100,15.99,"Tools",now()
"TOOL002","Screwdriver Set",23,5,50,24.99,"Tools",now()
"PAINT001","White Paint 5L",12,8,30,45.99,"Paint",now()
"GARDEN001","Garden Hose 20m",8,3,20,35.99,"Garden",now()
"ELECT001","LED Bulb 10W",67,15,200,8.99,"Electrical",now()

// Insert sample sales data
.ingest inline into table SalesStream <|
"TXN001","TOOL001","Hammer 500g",15.99,2,31.98,"STORE001",now()
"TXN002","PAINT001","White Paint 5L",45.99,1,45.99,"STORE001",now(-5m)
"TXN003","GARDEN001","Garden Hose 20m",35.99,1,35.99,"STORE002",now(-10m)
```

### Step 4: Get Connection Details

1. In your Event House, go to **Settings** > **Connection strings**
2. Copy the **Query endpoint** (e.g., `https://your-cluster.kusto.windows.net`)
3. Note your **Database name** (e.g., `HornbachPOS`)

## Part 2: Authentication Setup

### Option A: Using Service Principal (Recommended for Production)

1. **Create Azure AD App Registration**
   ```bash
   # Using Azure CLI
   az ad app create --display-name "HornbachFabricIntegration"
   ```

2. **Create Service Principal**
   ```bash
   az ad sp create --id <app-id-from-step-1>
   ```

3. **Grant Permissions to Event House**
   ```kql
   // In your Event House, run:
   .add database HornbachPOS viewers ('aadapp=<app-id>;<tenant-id>')
   ```

4. **Get Access Token**
   ```bash
   # Get token for API access
   az account get-access-token --resource https://api.fabric.microsoft.com
   ```

### Option B: Using User Authentication (For Development)

1. **Get User Access Token**
   - Use Azure CLI: `az account get-access-token --resource https://api.fabric.microsoft.com`
   - Or use the Microsoft Authentication Library (MSAL) in your application

2. **Ensure User Permissions**
   - User must have at least **Viewer** permissions on the Event House
   - User must be a member of the Fabric workspace

## Part 3: OneLake Configuration

### Step 1: Create OneLake Storage

1. In your Fabric workspace, create a **Lakehouse**
2. Name it `hornbach-analytics` (or customize in the app)
3. Create a folder structure:
   ```
   /sales-data/
   ├── daily/
   ├── weekly/
   └── monthly/
   ```

### Step 2: Get OneLake Access Details

1. **Account Name**: Your Fabric workspace identifier
2. **Container Name**: The lakehouse name (e.g., `sales-data`)
3. **Access Token**: Same token used for Event House

## Part 4: Application Configuration

### Step 1: Environment Setup

1. **Copy Environment Template**
   ```bash
   cp .env.example .env
   ```

2. **Configure Environment Variables**
   Edit the `.env` file with your actual Fabric credentials:
   ```bash
   # Microsoft Fabric Configuration
   FABRIC_ENDPOINT=https://your-fabric-cluster.kusto.windows.net
   FABRIC_DATABASE=HornbachPOS
   FABRIC_ACCESS_TOKEN=your_fabric_access_token_here
   FABRIC_ENABLED=true
   
   # OneLake Configuration
   ONELAKE_ACCOUNT_NAME=your-workspace-name
   ONELAKE_CONTAINER_NAME=sales-data
   ONELAKE_ACCESS_TOKEN=your_onelake_access_token_here
   ```

### Step 2: Configure Fabric Connection

In the application's Fabric Integration tab:

1. **Enable Fabric Integration**: Toggle the switch to enable
2. **Event House Endpoint**: Enter your cluster URL
   ```
   https://your-fabric-cluster.kusto.windows.net
   ```
3. **Database Name**: Enter your database name (default: `HornbachPOS`)
4. **Access Token**: Paste your authentication token

**Note**: Environment variables will pre-populate these fields if configured.

### Step 3: Test Connection

1. Click **Test Connection** to verify connectivity
2. The app will execute a sample KQL query
3. Check for successful connection or error messages

### Step 4: Configure OneLake Export

1. **OneLake Account Name**: Your workspace/account name
2. **Container Name**: Your lakehouse name (default: `sales-data`)
3. **Access Token**: Same token as Event House

## Part 5: Testing and Validation

### Test Queries

Use these KQL queries to validate your setup:

```kql
-- Check recent sales (last 30 minutes)
SalesStream
| where TimeGenerated > ago(30m)
| project TimeGenerated, ProductName, TotalAmount, StoreId
| order by TimeGenerated desc

-- Check product inventory levels
ProductMaster
| where CurrentStock <= MinStock
| project ProductCode, ProductName, CurrentStock, MinStock
| order by CurrentStock asc

-- Sales summary by product (last hour)
SalesStream
| where TimeGenerated > ago(1h)
| summarize TotalSales = sum(TotalAmount), UnitsSold = sum(Quantity) by ProductName
| order by TotalSales desc
```

### Validation Checklist

- [ ] Event House database created and accessible
- [ ] Tables created with correct schema
- [ ] Authentication working (test connection succeeds)
- [ ] Sample queries return expected results
- [ ] OneLake container accessible
- [ ] Data export to OneLake successful

## Part 6: Operational Modes

### Live Fabric Mode
When properly configured, the application will:
- Query Event House every 2 seconds for new sales
- Use real-time data for AI agent decisions
- Display "Live" badge in the interface

### Simulation Mode
When Fabric is disabled or connection fails:
- Generate realistic sales data locally
- Use simulated inventory levels
- Display "Simulation" badge in the interface

## Troubleshooting

### Common Issues

**Connection Failed: Authentication Error**
- Verify your access token is valid and not expired
- Ensure the service principal has proper permissions
- Check that the token audience is correct (`https://api.fabric.microsoft.com`)

**Connection Failed: Network Error**
- Verify the Event House endpoint URL is correct
- Check firewall/proxy settings allow HTTPS to Fabric
- Ensure the cluster is running and accessible

**No Data Returned**
- Check that tables exist in the database
- Verify table names match the expected schema
- Ensure sample data has been loaded

**OneLake Export Failed**
- Verify OneLake credentials and permissions
- Check container name and path configuration
- Ensure the lakehouse is accessible

### Error Codes

| Error | Description | Solution |
|-------|-------------|----------|
| 401 | Unauthorized | Check access token and permissions |
| 403 | Forbidden | Verify user/SP has database access |
| 404 | Not Found | Check endpoint URL and database name |
| 500 | Server Error | Retry after a few minutes, check Fabric status |

## Advanced Configuration

### Custom KQL Queries

Modify the queries in `/src/lib/fabric.ts` to match your data structure:

```typescript
export const SAMPLE_KQL_QUERIES = {
  liveStream: `
    SalesStream
    | where TimeGenerated > ago(30m)
    | project 
        id = TransactionId,
        productCode = ProductCode,
        productName = ProductName,
        price = UnitPrice,
        quantity = Quantity,
        timestamp = TimeGenerated,
        storeId = StoreId
    | order by TimeGenerated desc
  `,
  // Add your custom queries here
};
```

### Performance Optimization

For high-volume scenarios:
- Implement data partitioning by store or time
- Use materialized views for common aggregations
- Configure appropriate retention policies
- Consider using streaming ingestion for real-time scenarios

### Security Best Practices

1. **Use Service Principals** for production deployments
2. **Rotate Access Tokens** regularly
3. **Limit Database Permissions** to minimum required
4. **Monitor Access Logs** for suspicious activity
5. **Use Managed Identity** when running in Azure

## Support and Resources

- [Microsoft Fabric Documentation](https://docs.microsoft.com/fabric/)
- [Event House KQL Reference](https://docs.microsoft.com/azure/data-explorer/kusto/)
- [OneLake Storage Guide](https://docs.microsoft.com/fabric/onelake/)
- [Authentication Troubleshooting](https://docs.microsoft.com/fabric/security/)

For technical support, contact your Microsoft Fabric administrator or create a support ticket through the Azure portal.