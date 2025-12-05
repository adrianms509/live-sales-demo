# Azure Container Apps Deployment Script for Hornbach Real-Time Sales Dashboard
# PowerShell version for Windows

$ErrorActionPreference = "Stop"

Write-Host "🚀 Starting deployment to Azure Container Apps..." -ForegroundColor Green

# Configuration - Update these values
$RESOURCE_GROUP = "hornbach-realtime-rg"
$LOCATION = "eastus"
$ENVIRONMENT_NAME = "hornbach-env"
$APP_NAME = "hornbach-sales-dashboard"
$REGISTRY_NAME = "hornbachregistry"
$IMAGE_NAME = "hornbach-sales"
$IMAGE_TAG = "latest"

function Write-Step {
    param($Message)
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Write-Warning-Message {
    param($Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

# Check if Azure CLI is installed
try {
    az --version | Out-Null
} catch {
    Write-Host "❌ Azure CLI is not installed. Please install it first:" -ForegroundColor Red
    Write-Host "   https://docs.microsoft.com/en-us/cli/azure/install-azure-cli" -ForegroundColor Red
    exit 1
}

# Check if user is logged in
Write-Step "Checking Azure login status..."
try {
    $account = az account show 2>&1 | ConvertFrom-Json
    if (-not $account) { throw }
} catch {
    Write-Host "❌ You are not logged into Azure. Please run: az login" -ForegroundColor Red
    exit 1
}

$SUBSCRIPTION_ID = $account.id
Write-Step "Using subscription: $SUBSCRIPTION_ID"

# Create resource group
Write-Step "Creating resource group..."
az group create `
    --name $RESOURCE_GROUP `
    --location $LOCATION `
    --output none

# Create Azure Container Registry
Write-Step "Creating Azure Container Registry..."
az acr create `
    --resource-group $RESOURCE_GROUP `
    --name $REGISTRY_NAME `
    --sku Basic `
    --admin-enabled true `
    --output none

# Get ACR login server
$ACR_LOGIN_SERVER = az acr show --name $REGISTRY_NAME --query loginServer -o tsv
Write-Step "ACR Login Server: $ACR_LOGIN_SERVER"

# Get project root (two levels up from this script)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $ScriptDir)

Write-Step "Project root: $ProjectRoot"

# Build and push Docker image (use relative Dockerfile and '.' as context)
Write-Step "Building Docker image..."
Push-Location $ProjectRoot
az acr build `
    --registry $REGISTRY_NAME `
    --image "${IMAGE_NAME}:${IMAGE_TAG}" `
    --file "deployment/docker/Dockerfile" `
    --build-arg VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" `
    --build-arg VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" `
    --build-arg VITE_APP_NAME="Hornbach Real-Time Sales Dashboard" `
    --build-arg VITE_APP_VERSION="1.0.0" `
    .
Pop-Location

# Create Container Apps Environment
Write-Step "Creating Container Apps Environment..."
az containerapp env create `
    --name $ENVIRONMENT_NAME `
    --resource-group $RESOURCE_GROUP `
    --location $LOCATION `
    --output none

Write-Warning-Message "Please ensure you have set up your .env file with the required secrets."
Write-Warning-Message "The deployment script will prompt you to enter them securely."

# Read environment variables
Write-Host ""
Write-Host "📋 Please provide the following configuration values:" -ForegroundColor Yellow
Write-Host ""

$AZURE_TENANT_ID = Read-Host "Azure Tenant ID"
$AZURE_CLIENT_ID = Read-Host "Azure Client ID"
$AZURE_CLIENT_SECRET = Read-Host "Azure Client Secret" -AsSecureString
$AZURE_CLIENT_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($AZURE_CLIENT_SECRET))

$VITE_FABRIC_ENDPOINT = Read-Host "Fabric Endpoint"
$VITE_FABRIC_DATABASE = Read-Host "Fabric Database"
$AZURE_OPENAI_ENDPOINT = Read-Host "Azure OpenAI Endpoint"

$AZURE_OPENAI_API_KEY = Read-Host "Azure OpenAI API Key" -AsSecureString
$AZURE_OPENAI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($AZURE_OPENAI_API_KEY))

$AZURE_OPENAI_DEPLOYMENT_NAME = Read-Host "Azure OpenAI Deployment Name"
$AZURE_OPENAI_API_VERSION_INPUT = Read-Host "Azure OpenAI API Version [default: 2024-12-01-preview]"
$AZURE_OPENAI_API_VERSION = if ($AZURE_OPENAI_API_VERSION_INPUT) { $AZURE_OPENAI_API_VERSION_INPUT } else { "2024-12-01-preview" }

# Get ACR credentials
$ACR_USERNAME = az acr credential show --name $REGISTRY_NAME --query username -o tsv
$ACR_PASSWORD = az acr credential show --name $REGISTRY_NAME --query passwords[0].value -o tsv

# Deploy Container App
Write-Step "Deploying Container App..."
az containerapp create `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --environment $ENVIRONMENT_NAME `
    --image "${ACR_LOGIN_SERVER}/${IMAGE_NAME}:${IMAGE_TAG}" `
    --registry-server $ACR_LOGIN_SERVER `
    --registry-username $ACR_USERNAME `
    --registry-password $ACR_PASSWORD `
    --target-port 8080 `
    --ingress external `
    --min-replicas 1 `
    --max-replicas 3 `
    --cpu 1.0 `
    --memory 2.0Gi `
    --env-vars `
        AZURE_TENANT_ID="$AZURE_TENANT_ID" `
        AZURE_CLIENT_ID="$AZURE_CLIENT_ID" `
        AZURE_CLIENT_SECRET="$AZURE_CLIENT_SECRET" `
        VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" `
        VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" `
        PORT="8080" `
        AZURE_OPENAI_ENDPOINT="$AZURE_OPENAI_ENDPOINT" `
        AZURE_OPENAI_API_KEY="$AZURE_OPENAI_API_KEY" `
        AZURE_OPENAI_DEPLOYMENT_NAME="$AZURE_OPENAI_DEPLOYMENT_NAME" `
        AZURE_OPENAI_API_VERSION="$AZURE_OPENAI_API_VERSION" `
        NODE_ENV="production"

# Get the application URL
$APP_URL = az containerapp show `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --query properties.configuration.ingress.fqdn -o tsv

# Update CORS configuration
Write-Step "Updating CORS configuration..."
az containerapp update `
    --name $APP_NAME `
    --resource-group $RESOURCE_GROUP `
    --set-env-vars FRONTEND_URL="https://$APP_URL" `
    --output none

Write-Host ""
Write-Host "✅ Deployment completed successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 Application URL: https://$APP_URL" -ForegroundColor Cyan
Write-Host "📦 Resource Group: $RESOURCE_GROUP" -ForegroundColor Cyan
Write-Host "🐳 Container Registry: $ACR_LOGIN_SERVER" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔍 To view logs, run:" -ForegroundColor Yellow
Write-Host "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
Write-Host ""
Write-Host "🔄 To update the app, run:" -ForegroundColor Yellow
Write-Host "   .\update-container-app.ps1"
Write-Host ""
