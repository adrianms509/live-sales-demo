# Azure Container Apps Update Script
# PowerShell version for Windows

$ErrorActionPreference = "Stop"

Write-Host "🔄 Updating Azure Container App..." -ForegroundColor Green

# Configuration - Should match your initial deployment
$RESOURCE_GROUP = "hornbach-realtime-rg"
$APP_NAME = "hornbach-sales-dashboard"
$REGISTRY_NAME = "hornbachregistry"
$IMAGE_NAME = "hornbach-sales"
$IMAGE_TAG = "latest"

function Write-Step {
    param($Message)
    Write-Host "==> $Message" -ForegroundColor Cyan
}

# Check if Azure CLI is installed
try {
    az --version | Out-Null
} catch {
    Write-Host "❌ Azure CLI is not installed." -ForegroundColor Red
    exit 1
}

# Get project root (two levels up from this script)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $ScriptDir)

# Build and push new Docker image
Write-Step "Building and pushing new Docker image..."
az acr build `
    --registry $REGISTRY_NAME `
    --image "${IMAGE_NAME}:${IMAGE_TAG}" `
    --file "$ProjectRoot/deployment/docker/Dockerfile" `
    "$ProjectRoot"

# Get the image URL
$ACR_LOGIN_SERVER = az acr show --name $REGISTRY_NAME --query loginServer -o tsv
$NEW_IMAGE = "${ACR_LOGIN_SERVER}/${IMAGE_NAME}:${IMAGE_TAG}"

# Update the container app
Write-Step "Updating Container App with new image..."
az containerapp update `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --image $NEW_IMAGE

# Get the application URL
$APP_URL = az containerapp show `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --query properties.configuration.ingress.fqdn -o tsv

Write-Host ""
Write-Host "✅ Update completed successfully!" -ForegroundColor Green
Write-Host "📍 Application URL: https://$APP_URL" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔍 To view logs, run:" -ForegroundColor Yellow
Write-Host "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
Write-Host ""
