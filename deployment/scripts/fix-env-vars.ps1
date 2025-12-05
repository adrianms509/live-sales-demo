# Fix Environment Variables for Container App
# This script updates the environment variables in your container app

$ErrorActionPreference = "Stop"

$RESOURCE_GROUP = "hornbach-realtime-rg"
$APP_NAME = "hornbach-sales-dashboard"

Write-Host "🔧 Updating environment variables for $APP_NAME" -ForegroundColor Cyan
Write-Host ""

# Check if app exists
try {
    $appExists = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "name" -o tsv 2>$null
    if (-not $appExists) {
        Write-Host "❌ Container app not found. Please deploy it first using deploy-azure.ps1" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "❌ Error: $_" -ForegroundColor Red
    exit 1
}

Write-Host "📋 Please provide your configuration values:" -ForegroundColor Yellow
Write-Host ""

# Prompt for values
$AZURE_TENANT_ID = Read-Host "Azure Tenant ID"
$AZURE_CLIENT_ID = Read-Host "Azure Client ID"
$AZURE_CLIENT_SECRET = Read-Host "Azure Client Secret" -AsSecureString
$AZURE_CLIENT_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($AZURE_CLIENT_SECRET))

$VITE_FABRIC_ENDPOINT = Read-Host "Fabric Endpoint (e.g., https://xxx.kusto.fabric.microsoft.com)"
$VITE_FABRIC_DATABASE = Read-Host "Fabric Database (e.g., HornbachPOS)"

$AZURE_OPENAI_ENDPOINT = Read-Host "Azure OpenAI Endpoint (e.g., https://xxx.openai.azure.com)"
$AZURE_OPENAI_API_KEY = Read-Host "Azure OpenAI API Key" -AsSecureString
$AZURE_OPENAI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($AZURE_OPENAI_API_KEY))

$AZURE_OPENAI_DEPLOYMENT_NAME = Read-Host "Azure OpenAI Deployment Name (e.g., gpt-4o)"

Write-Host ""
Write-Host "🔄 Updating container app..." -ForegroundColor Cyan

# Get the current app URL for CORS
$APP_URL = az containerapp show --name $APP_NAME --resource-group $RESOURCE_GROUP --query "properties.configuration.ingress.fqdn" -o tsv

# Update environment variables
az containerapp update `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --set-env-vars `
        AZURE_TENANT_ID="$AZURE_TENANT_ID" `
        AZURE_CLIENT_ID="$AZURE_CLIENT_ID" `
        AZURE_CLIENT_SECRET="$AZURE_CLIENT_SECRET" `
        VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" `
        VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" `
        PORT="8080" `
        AZURE_OPENAI_ENDPOINT="$AZURE_OPENAI_ENDPOINT" `
        AZURE_OPENAI_API_KEY="$AZURE_OPENAI_API_KEY" `
        AZURE_OPENAI_DEPLOYMENT_NAME="$AZURE_OPENAI_DEPLOYMENT_NAME" `
        AZURE_OPENAI_API_VERSION="2024-12-01-preview" `
        NODE_ENV="production" `
        FRONTEND_URL="https://$APP_URL" `
    --output none

Write-Host ""
Write-Host "✅ Environment variables updated successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "⏳ Waiting for container to restart (this may take 1-2 minutes)..." -ForegroundColor Yellow

Start-Sleep -Seconds 30

Write-Host ""
Write-Host "🔍 Checking app status..." -ForegroundColor Cyan

# Check health
$health = az containerapp revision list --name $APP_NAME --resource-group $RESOURCE_GROUP --query "[0].properties.healthState" -o tsv
Write-Host "   Health State: $health" -ForegroundColor $(if ($health -eq "Healthy") { "Green" } else { "Yellow" })

Write-Host ""
Write-Host "📍 Your app URL: https://$APP_URL" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 To view logs, run:" -ForegroundColor Yellow
Write-Host "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
Write-Host ""
