# Local Build and Push Script
# Use this if ACR build is taking too long

$ErrorActionPreference = "Stop"

$REGISTRY_NAME = "hornbachregistry"
$IMAGE_NAME = "hornbach-sales"
$IMAGE_TAG = "latest"

Write-Host "Building Docker image locally..." -ForegroundColor Cyan

# Prompt for build-time Vite args (required for frontend build)
$VITE_FABRIC_ENDPOINT = Read-Host "Fabric Endpoint (e.g., https://xxx.kusto.fabric.microsoft.com)"
$VITE_FABRIC_DATABASE = Read-Host "Fabric Database (e.g., HornbachPOS)"
$VITE_APP_NAME = "Hornbach Real-Time Sales Dashboard"
$VITE_APP_VERSION = "1.0.0"

# Build locally with build args
docker build `
  -t "${REGISTRY_NAME}.azurecr.io/${IMAGE_NAME}:${IMAGE_TAG}" `
  -f deployment/docker/Dockerfile `
  --build-arg VITE_FABRIC_ENDPOINT="$VITE_FABRIC_ENDPOINT" `
  --build-arg VITE_FABRIC_DATABASE="$VITE_FABRIC_DATABASE" `
  --build-arg VITE_APP_NAME="$VITE_APP_NAME" `
  --build-arg VITE_APP_VERSION="$VITE_APP_VERSION" `
  .

Write-Host "Logging in to Azure Container Registry..." -ForegroundColor Cyan
az acr login --name $REGISTRY_NAME

Write-Host "Pushing image to registry..." -ForegroundColor Cyan
docker push "${REGISTRY_NAME}.azurecr.io/${IMAGE_NAME}:${IMAGE_TAG}"

Write-Host "Updating Container App..." -ForegroundColor Cyan
az containerapp update `
    --name hornbach-sales-dashboard `
    --resource-group hornbach-realtime-rg `
    --image "${REGISTRY_NAME}.azurecr.io/${IMAGE_NAME}:${IMAGE_TAG}"

Write-Host "Local build and deployment complete!" -ForegroundColor Green

# Get the app URL
$APP_URL = az containerapp show `
    --name hornbach-sales-dashboard `
    --resource-group hornbach-realtime-rg `
    --query properties.configuration.ingress.fqdn -o tsv

Write-Host "Application URL: https://$APP_URL" -ForegroundColor Cyan