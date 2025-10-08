#!/bin/bash

# Azure Container Apps Update Script
# Use this script to update the application after the initial deployment

set -e

echo "🔄 Updating Azure Container App..."

# Configuration - Should match your initial deployment
RESOURCE_GROUP="hornbach-realtime-rg"
APP_NAME="hornbach-sales-dashboard"
REGISTRY_NAME="hornbachregistry"
IMAGE_NAME="hornbach-sales"
IMAGE_TAG="latest"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_step() {
    echo -e "${BLUE}==>${NC} ${GREEN}$1${NC}"
}

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed."
    exit 1
fi

# Get project root (two levels up from this script)
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$( cd "$SCRIPT_DIR/../.." && pwd )"

# Build and push new Docker image
print_step "Building and pushing new Docker image..."
az acr build \
    --registry $REGISTRY_NAME \
    --image $IMAGE_NAME:$IMAGE_TAG \
    --file "$PROJECT_ROOT/deployment/docker/Dockerfile" \
    "$PROJECT_ROOT"

# Get the image URL
ACR_LOGIN_SERVER=$(az acr show --name $REGISTRY_NAME --query loginServer -o tsv)
NEW_IMAGE="$ACR_LOGIN_SERVER/$IMAGE_NAME:$IMAGE_TAG"

# Update the container app
print_step "Updating Container App with new image..."
az containerapp update \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --image $NEW_IMAGE

# Get the application URL
APP_URL=$(az containerapp show \
    --name $APP_NAME \
    --resource-group $RESOURCE_GROUP \
    --query properties.configuration.ingress.fqdn -o tsv)

echo ""
echo "✅ Update completed successfully!"
echo "📍 Application URL: https://$APP_URL"
echo ""
echo "🔍 To view logs, run:"
echo "   az containerapp logs show --name $APP_NAME --resource-group $RESOURCE_GROUP --follow"
echo ""
